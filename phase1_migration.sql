-- Phase 1 Migration: Atomic Money Operations & Check-in RPCs
-- Safe to run multiple times (idempotent).

-- ============================================================================
-- 1. Atomic Money Operations (Transactions + Money Sources + Linked Debts)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_transaction(
  p_type TEXT,
  p_amount NUMERIC,
  p_category TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_source_id UUID DEFAULT NULL,
  p_destination_id UUID DEFAULT NULL,
  p_transaction_date DATE DEFAULT CURRENT_DATE,
  p_tags TEXT[] DEFAULT NULL,
  p_recurring_payment_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_metadata JSONB := COALESCE(p_metadata, '{}'::jsonb);
  v_linked_debt_text TEXT;
  v_linked_debt_id UUID;
  v_debt_balance NUMERIC;
  v_debt_status TEXT;
  v_applied_debt NUMERIC := 0;
  v_new_debt_balance NUMERIC;
  v_created_debt_id UUID;
  v_debt_person_name TEXT;
  v_lock_first UUID;
  v_lock_second UUID;
  v_tx public.transactions;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_type NOT IN ('income', 'expense', 'transfer') THEN
    RAISE EXCEPTION 'Invalid transaction type: %', p_type;
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Transaction amount must be greater than 0';
  END IF;

  IF p_type = 'transfer' THEN
    IF p_source_id IS NULL OR p_destination_id IS NULL THEN
      RAISE EXCEPTION 'Transfer requires both source and destination accounts';
    END IF;
    IF p_source_id = p_destination_id THEN
      RAISE EXCEPTION 'Source and destination accounts must be different';
    END IF;
  END IF;

  -- Lock involved money_sources in deterministic order to prevent deadlocks
  IF p_source_id IS NOT NULL AND p_destination_id IS NOT NULL THEN
    v_lock_first := LEAST(p_source_id, p_destination_id);
    v_lock_second := GREATEST(p_source_id, p_destination_id);

    PERFORM 1 FROM public.money_sources WHERE id = v_lock_first AND user_id = v_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Money source % not found or unauthorized', v_lock_first;
    END IF;

    PERFORM 1 FROM public.money_sources WHERE id = v_lock_second AND user_id = v_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Money source % not found or unauthorized', v_lock_second;
    END IF;
  ELSIF p_source_id IS NOT NULL THEN
    PERFORM 1 FROM public.money_sources WHERE id = p_source_id AND user_id = v_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Money source % not found or unauthorized', p_source_id;
    END IF;
  ELSIF p_destination_id IS NOT NULL THEN
    PERFORM 1 FROM public.money_sources WHERE id = p_destination_id AND user_id = v_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Money source % not found or unauthorized', p_destination_id;
    END IF;
  END IF;

  -- Apply source balance changes atomically
  IF p_type = 'expense' AND p_source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance - p_amount,
        updated_at = NOW()
    WHERE id = p_source_id AND user_id = v_user_id;
  ELSIF p_type = 'income' AND p_source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance + p_amount,
        updated_at = NOW()
    WHERE id = p_source_id AND user_id = v_user_id;
  ELSIF p_type = 'transfer' AND p_source_id IS NOT NULL AND p_destination_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance - p_amount,
        updated_at = NOW()
    WHERE id = p_source_id AND user_id = v_user_id;

    UPDATE public.money_sources
    SET current_balance = current_balance + p_amount,
        updated_at = NOW()
    WHERE id = p_destination_id AND user_id = v_user_id;
  END IF;

  -- Apply linked debt repayment (capping at current_balance and storing applied_debt_amount)
  v_linked_debt_text := NULLIF(BTRIM(COALESCE(v_metadata->>'linked_debt_id', '')), '');
  IF v_linked_debt_text IS NOT NULL AND v_linked_debt_text <> 'none' THEN
    v_linked_debt_id := v_linked_debt_text::UUID;

    SELECT current_balance, status
    INTO v_debt_balance, v_debt_status
    FROM public.debts
    WHERE id = v_linked_debt_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked debt % not found or unauthorized', v_linked_debt_id;
    END IF;

    v_applied_debt := GREATEST(0, LEAST(v_debt_balance, p_amount));
    v_new_debt_balance := GREATEST(0, v_debt_balance - v_applied_debt);

    UPDATE public.debts
    SET current_balance = v_new_debt_balance,
        status = CASE WHEN v_new_debt_balance <= 0 THEN 'settled' ELSE v_debt_status END,
        updated_at = NOW()
    WHERE id = v_linked_debt_id AND user_id = v_user_id;

    v_metadata := jsonb_set(v_metadata, '{applied_debt_amount}', to_jsonb(v_applied_debt));
  ELSE
    v_metadata := v_metadata - 'linked_debt_id' - 'applied_debt_amount';
  END IF;

  -- Create debt once inside the same transaction if is_debt is enabled
  v_debt_person_name := NULLIF(BTRIM(COALESCE(v_metadata->>'debt_person_name', '')), '');
  IF COALESCE((v_metadata->>'is_debt')::BOOLEAN, FALSE)
     AND v_debt_person_name IS NOT NULL
     AND p_type IN ('expense', 'income') THEN
    INSERT INTO public.debts (
      user_id,
      name,
      type,
      description,
      principal_amount,
      current_balance,
      interest_rate,
      interest_type,
      start_date,
      status,
      related_source_id
    ) VALUES (
      v_user_id,
      v_debt_person_name,
      CASE WHEN p_type = 'expense' THEN 'owed_to_me' ELSE 'owed_by_me' END,
      'Created from transaction: ' || COALESCE(NULLIF(BTRIM(COALESCE(p_description, '')), ''), p_category, ''),
      p_amount,
      p_amount,
      0,
      'none',
      COALESCE(p_transaction_date, CURRENT_DATE),
      'active',
      p_source_id
    )
    RETURNING id INTO v_created_debt_id;

    v_metadata := jsonb_set(v_metadata, '{created_debt_id}', to_jsonb(v_created_debt_id::TEXT));
  END IF;

  INSERT INTO public.transactions (
    user_id,
    type,
    category,
    description,
    amount,
    source_id,
    destination_id,
    transaction_date,
    tags,
    recurring_payment_id,
    metadata
  ) VALUES (
    v_user_id,
    p_type,
    p_category,
    p_description,
    p_amount,
    p_source_id,
    p_destination_id,
    COALESCE(p_transaction_date, CURRENT_DATE),
    p_tags,
    p_recurring_payment_id,
    v_metadata
  )
  RETURNING * INTO v_tx;

  RETURN v_tx;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_transaction(
  p_transaction_id UUID,
  p_type TEXT,
  p_amount NUMERIC,
  p_category TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_source_id UUID DEFAULT NULL,
  p_destination_id UUID DEFAULT NULL,
  p_transaction_date DATE DEFAULT NULL,
  p_tags TEXT[] DEFAULT NULL,
  p_recurring_payment_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_old_tx public.transactions;
  v_new_tx public.transactions;
  v_metadata JSONB;
  v_old_linked_debt_text TEXT;
  v_old_linked_debt_id UUID;
  v_new_linked_debt_text TEXT;
  v_new_linked_debt_id UUID;
  v_revert_amount NUMERIC;
  v_debt_balance NUMERIC;
  v_debt_status TEXT;
  v_restored_balance NUMERIC;
  v_old_is_debt BOOLEAN;
  v_new_is_debt BOOLEAN;
  v_applied_debt NUMERIC := 0;
  v_new_debt_balance NUMERIC;
  v_created_debt_text TEXT;
  v_created_debt_id UUID;
  v_old_principal NUMERIC;
  v_repaid_amount NUMERIC;
  v_debt_person_name TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_type NOT IN ('income', 'expense', 'transfer') THEN
    RAISE EXCEPTION 'Invalid transaction type: %', p_type;
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Transaction amount must be greater than 0';
  END IF;

  IF p_type = 'transfer' THEN
    IF p_source_id IS NULL OR p_destination_id IS NULL THEN
      RAISE EXCEPTION 'Transfer requires both source and destination accounts';
    END IF;
    IF p_source_id = p_destination_id THEN
      RAISE EXCEPTION 'Source and destination accounts must be different';
    END IF;
  END IF;

  SELECT *
  INTO v_old_tx
  FROM public.transactions
  WHERE id = p_transaction_id AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaction % not found or unauthorized', p_transaction_id;
  END IF;

  -- Revert old source balance effects
  IF v_old_tx.type = 'expense' AND v_old_tx.source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance + v_old_tx.amount,
        updated_at = NOW()
    WHERE id = v_old_tx.source_id AND user_id = v_user_id;
  ELSIF v_old_tx.type = 'income' AND v_old_tx.source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance - v_old_tx.amount,
        updated_at = NOW()
    WHERE id = v_old_tx.source_id AND user_id = v_user_id;
  ELSIF v_old_tx.type = 'transfer' AND v_old_tx.source_id IS NOT NULL AND v_old_tx.destination_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance + v_old_tx.amount,
        updated_at = NOW()
    WHERE id = v_old_tx.source_id AND user_id = v_user_id;

    UPDATE public.money_sources
    SET current_balance = current_balance - v_old_tx.amount,
        updated_at = NOW()
    WHERE id = v_old_tx.destination_id AND user_id = v_user_id;
  END IF;

  -- Revert old linked debt effect using applied_debt_amount if recorded
  v_old_linked_debt_text := NULLIF(BTRIM(COALESCE(v_old_tx.metadata->>'linked_debt_id', '')), '');
  IF v_old_linked_debt_text IS NOT NULL AND v_old_linked_debt_text <> 'none' THEN
    v_old_linked_debt_id := v_old_linked_debt_text::UUID;

    SELECT current_balance, status
    INTO v_debt_balance, v_debt_status
    FROM public.debts
    WHERE id = v_old_linked_debt_id AND user_id = v_user_id
    FOR UPDATE;

    IF FOUND THEN
      v_revert_amount := COALESCE(
        NULLIF(v_old_tx.metadata->>'applied_debt_amount', '')::NUMERIC,
        v_old_tx.amount
      );
      v_restored_balance := v_debt_balance + v_revert_amount;

      UPDATE public.debts
      SET current_balance = v_restored_balance,
          status = CASE WHEN v_restored_balance > 0 THEN 'active' ELSE 'settled' END,
          updated_at = NOW()
      WHERE id = v_old_linked_debt_id AND user_id = v_user_id;
    END IF;
  END IF;

  -- Verify and lock new money sources
  IF p_source_id IS NOT NULL THEN
    PERFORM 1 FROM public.money_sources WHERE id = p_source_id AND user_id = v_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Money source % not found or unauthorized', p_source_id;
    END IF;
  END IF;

  IF p_destination_id IS NOT NULL THEN
    PERFORM 1 FROM public.money_sources WHERE id = p_destination_id AND user_id = v_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Money source % not found or unauthorized', p_destination_id;
    END IF;
  END IF;

  -- Apply new source balance effects
  IF p_type = 'expense' AND p_source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance - p_amount,
        updated_at = NOW()
    WHERE id = p_source_id AND user_id = v_user_id;
  ELSIF p_type = 'income' AND p_source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance + p_amount,
        updated_at = NOW()
    WHERE id = p_source_id AND user_id = v_user_id;
  ELSIF p_type = 'transfer' AND p_source_id IS NOT NULL AND p_destination_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance - p_amount,
        updated_at = NOW()
    WHERE id = p_source_id AND user_id = v_user_id;

    UPDATE public.money_sources
    SET current_balance = current_balance + p_amount,
        updated_at = NOW()
    WHERE id = p_destination_id AND user_id = v_user_id;
  END IF;

  -- Prepare metadata and apply new linked debt effect
  v_metadata := COALESCE(p_metadata, v_old_tx.metadata, '{}'::jsonb) - 'applied_debt_amount';
  v_new_linked_debt_text := NULLIF(BTRIM(COALESCE(v_metadata->>'linked_debt_id', '')), '');
  IF v_new_linked_debt_text IS NOT NULL AND v_new_linked_debt_text <> 'none' THEN
    v_new_linked_debt_id := v_new_linked_debt_text::UUID;

    SELECT current_balance, status
    INTO v_debt_balance, v_debt_status
    FROM public.debts
    WHERE id = v_new_linked_debt_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked debt % not found or unauthorized', v_new_linked_debt_id;
    END IF;

    v_applied_debt := GREATEST(0, LEAST(v_debt_balance, p_amount));
    v_new_debt_balance := GREATEST(0, v_debt_balance - v_applied_debt);

    UPDATE public.debts
    SET current_balance = v_new_debt_balance,
        status = CASE WHEN v_new_debt_balance <= 0 THEN 'settled' ELSE v_debt_status END,
        updated_at = NOW()
    WHERE id = v_new_linked_debt_id AND user_id = v_user_id;

    v_metadata := jsonb_set(v_metadata, '{applied_debt_amount}', to_jsonb(v_applied_debt));
  ELSE
    v_metadata := v_metadata - 'linked_debt_id';
  END IF;

  -- Handle debt created by this transaction (update, remove, or create on off->on)
  v_old_is_debt := COALESCE((v_old_tx.metadata->>'is_debt')::BOOLEAN, FALSE);
  v_new_is_debt := COALESCE((v_metadata->>'is_debt')::BOOLEAN, FALSE);
  v_created_debt_text := NULLIF(BTRIM(COALESCE(v_old_tx.metadata->>'created_debt_id', '')), '');
  v_debt_person_name := NULLIF(BTRIM(COALESCE(v_metadata->>'debt_person_name', '')), '');

  IF v_created_debt_text IS NOT NULL THEN
    v_created_debt_id := v_created_debt_text::UUID;

    SELECT principal_amount, current_balance
    INTO v_old_principal, v_debt_balance
    FROM public.debts
    WHERE id = v_created_debt_id AND user_id = v_user_id
    FOR UPDATE;

    IF FOUND THEN
      v_repaid_amount := GREATEST(0, v_old_principal - v_debt_balance);

      IF NOT v_new_is_debt OR p_type = 'transfer' THEN
        IF v_repaid_amount > 0 THEN
          RAISE EXCEPTION 'Cannot remove or convert debt-creating transaction because % has already been repaid on this debt', v_repaid_amount;
        END IF;

        DELETE FROM public.debts
        WHERE id = v_created_debt_id AND user_id = v_user_id;

        v_metadata := v_metadata - 'created_debt_id';
      ELSE
        IF p_amount < v_repaid_amount THEN
          RAISE EXCEPTION 'Transaction amount (%) cannot be less than the amount already repaid (%)', p_amount, v_repaid_amount;
        END IF;

        v_new_debt_balance := p_amount - v_repaid_amount;
        v_metadata := jsonb_set(v_metadata, '{created_debt_id}', to_jsonb(v_created_debt_id::TEXT));

        UPDATE public.debts
        SET name = COALESCE(v_debt_person_name, name),
            type = CASE
              WHEN p_type = 'expense' THEN 'owed_to_me'
              WHEN p_type = 'income' THEN 'owed_by_me'
              ELSE type
            END,
            description = 'Created from transaction: ' || COALESCE(NULLIF(BTRIM(COALESCE(p_description, '')), ''), p_category, ''),
            principal_amount = p_amount,
            current_balance = v_new_debt_balance,
            start_date = COALESCE(p_transaction_date, v_old_tx.transaction_date),
            status = CASE WHEN v_new_debt_balance <= 0 THEN 'settled' ELSE 'active' END,
            related_source_id = p_source_id,
            updated_at = NOW()
        WHERE id = v_created_debt_id AND user_id = v_user_id;
      END IF;
    ELSIF NOT v_new_is_debt OR p_type = 'transfer' THEN
      v_metadata := v_metadata - 'created_debt_id';
    END IF;
  ELSIF NOT v_old_is_debt
        AND v_new_is_debt
        AND v_debt_person_name IS NOT NULL
        AND p_type IN ('expense', 'income') THEN
    INSERT INTO public.debts (
      user_id,
      name,
      type,
      description,
      principal_amount,
      current_balance,
      interest_rate,
      interest_type,
      start_date,
      status,
      related_source_id
    ) VALUES (
      v_user_id,
      v_debt_person_name,
      CASE WHEN p_type = 'expense' THEN 'owed_to_me' ELSE 'owed_by_me' END,
      'Created from transaction: ' || COALESCE(NULLIF(BTRIM(COALESCE(p_description, '')), ''), p_category, ''),
      p_amount,
      p_amount,
      0,
      'none',
      COALESCE(p_transaction_date, v_old_tx.transaction_date),
      'active',
      p_source_id
    )
    RETURNING id INTO v_created_debt_id;

    v_metadata := jsonb_set(v_metadata, '{created_debt_id}', to_jsonb(v_created_debt_id::TEXT));
  END IF;

  UPDATE public.transactions
  SET type = p_type,
      category = p_category,
      description = p_description,
      amount = p_amount,
      source_id = p_source_id,
      destination_id = p_destination_id,
      transaction_date = COALESCE(p_transaction_date, v_old_tx.transaction_date),
      tags = p_tags,
      recurring_payment_id = p_recurring_payment_id,
      metadata = v_metadata,
      updated_at = NOW()
  WHERE id = p_transaction_id AND user_id = v_user_id
  RETURNING * INTO v_new_tx;

  RETURN v_new_tx;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_transaction(
  p_transaction_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_tx public.transactions;
  v_linked_debt_text TEXT;
  v_linked_debt_id UUID;
  v_revert_amount NUMERIC;
  v_debt_balance NUMERIC;
  v_restored_balance NUMERIC;
  v_created_debt_text TEXT;
  v_created_debt_id UUID;
  v_old_principal NUMERIC;
  v_repaid_amount NUMERIC;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT *
  INTO v_tx
  FROM public.transactions
  WHERE id = p_transaction_id AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaction % not found or unauthorized', p_transaction_id;
  END IF;

  -- Revert source balance effects
  IF v_tx.type = 'expense' AND v_tx.source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance + v_tx.amount,
        updated_at = NOW()
    WHERE id = v_tx.source_id AND user_id = v_user_id;
  ELSIF v_tx.type = 'income' AND v_tx.source_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance - v_tx.amount,
        updated_at = NOW()
    WHERE id = v_tx.source_id AND user_id = v_user_id;
  ELSIF v_tx.type = 'transfer' AND v_tx.source_id IS NOT NULL AND v_tx.destination_id IS NOT NULL THEN
    UPDATE public.money_sources
    SET current_balance = current_balance + v_tx.amount,
        updated_at = NOW()
    WHERE id = v_tx.source_id AND user_id = v_user_id;

    UPDATE public.money_sources
    SET current_balance = current_balance - v_tx.amount,
        updated_at = NOW()
    WHERE id = v_tx.destination_id AND user_id = v_user_id;
  END IF;

  -- Revert linked debt effect using applied_debt_amount if recorded
  v_linked_debt_text := NULLIF(BTRIM(COALESCE(v_tx.metadata->>'linked_debt_id', '')), '');
  IF v_linked_debt_text IS NOT NULL AND v_linked_debt_text <> 'none' THEN
    v_linked_debt_id := v_linked_debt_text::UUID;

    SELECT current_balance
    INTO v_debt_balance
    FROM public.debts
    WHERE id = v_linked_debt_id AND user_id = v_user_id
    FOR UPDATE;

    IF FOUND THEN
      v_revert_amount := COALESCE(
        NULLIF(v_tx.metadata->>'applied_debt_amount', '')::NUMERIC,
        v_tx.amount
      );
      v_restored_balance := v_debt_balance + v_revert_amount;

      UPDATE public.debts
      SET current_balance = v_restored_balance,
          status = CASE WHEN v_restored_balance > 0 THEN 'active' ELSE 'settled' END,
          updated_at = NOW()
      WHERE id = v_linked_debt_id AND user_id = v_user_id;
    END IF;
  END IF;

  -- Delete created debt if nothing has been repaid; otherwise raise error
  v_created_debt_text := NULLIF(BTRIM(COALESCE(v_tx.metadata->>'created_debt_id', '')), '');
  IF v_created_debt_text IS NOT NULL THEN
    v_created_debt_id := v_created_debt_text::UUID;

    SELECT principal_amount, current_balance
    INTO v_old_principal, v_debt_balance
    FROM public.debts
    WHERE id = v_created_debt_id AND user_id = v_user_id
    FOR UPDATE;

    IF FOUND THEN
      v_repaid_amount := GREATEST(0, v_old_principal - v_debt_balance);
      IF v_repaid_amount > 0 THEN
        RAISE EXCEPTION 'Cannot delete transaction because % has already been repaid on its created debt', v_repaid_amount;
      END IF;

      DELETE FROM public.debts
      WHERE id = v_created_debt_id AND user_id = v_user_id;
    END IF;
  END IF;

  DELETE FROM public.transactions
  WHERE id = p_transaction_id AND user_id = v_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_transaction(TEXT, NUMERIC, TEXT, TEXT, UUID, UUID, DATE, TEXT[], UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_transaction(UUID, TEXT, NUMERIC, TEXT, TEXT, UUID, UUID, DATE, TEXT[], UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_transaction(UUID) TO authenticated;

-- ============================================================================
-- 2. Atomic Check-in Save (Daily Log + Items + Affected Activity IDs)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.save_daily_log(
  p_date DATE,
  p_items JSONB DEFAULT '[]'::jsonb,
  p_reflection TEXT DEFAULT NULL,
  p_mood INTEGER DEFAULT NULL,
  p_energy INTEGER DEFAULT NULL
)
RETURNS UUID[]
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_log_id UUID;
  v_old_activity_ids UUID[];
  v_new_activity_ids UUID[];
  v_affected_activity_ids UUID[];
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_date IS NULL THEN
    RAISE EXCEPTION 'Date is required';
  END IF;

  INSERT INTO public.daily_logs (
    user_id,
    date,
    reflection,
    mood,
    energy,
    updated_at
  ) VALUES (
    v_user_id,
    p_date,
    p_reflection,
    p_mood,
    p_energy,
    NOW()
  )
  ON CONFLICT (user_id, date) DO UPDATE
  SET reflection = COALESCE(p_reflection, daily_logs.reflection),
      mood = COALESCE(p_mood, daily_logs.mood),
      energy = COALESCE(p_energy, daily_logs.energy),
      updated_at = NOW()
  RETURNING id INTO v_log_id;

  SELECT COALESCE(ARRAY_AGG(DISTINCT activity_id), ARRAY[]::UUID[])
  INTO v_old_activity_ids
  FROM public.daily_log_items
  WHERE daily_log_id = v_log_id AND user_id = v_user_id;

  DELETE FROM public.daily_log_items
  WHERE daily_log_id = v_log_id AND user_id = v_user_id;

  IF p_items IS NOT NULL AND jsonb_typeof(p_items) = 'array' AND jsonb_array_length(p_items) > 0 THEN
    INSERT INTO public.daily_log_items (
      user_id,
      daily_log_id,
      activity_id,
      status,
      duration_minutes,
      value,
      note,
      metadata
    )
    SELECT
      v_user_id,
      v_log_id,
      (item->>'activity_id')::UUID,
      item->>'status',
      NULLIF(item->>'duration_minutes', '')::INTEGER,
      NULLIF(item->>'value', '')::NUMERIC,
      item->>'note',
      COALESCE(item->'metadata', '{}'::jsonb)
    FROM jsonb_array_elements(p_items) AS item;

    SELECT COALESCE(ARRAY_AGG(DISTINCT (item->>'activity_id')::UUID), ARRAY[]::UUID[])
    INTO v_new_activity_ids
    FROM jsonb_array_elements(p_items) AS item;
  ELSE
    v_new_activity_ids := ARRAY[]::UUID[];
  END IF;

  SELECT COALESCE(ARRAY_AGG(DISTINCT id), ARRAY[]::UUID[])
  INTO v_affected_activity_ids
  FROM unnest(v_old_activity_ids || v_new_activity_ids) AS id;

  RETURN COALESCE(v_affected_activity_ids, ARRAY[]::UUID[]);
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_daily_log(DATE, JSONB, TEXT, INTEGER, INTEGER) TO authenticated;
