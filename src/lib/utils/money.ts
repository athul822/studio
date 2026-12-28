import type { MoneySource } from "@/lib/types";

/**
 * Calculates net worth from money sources, subtracting credit limits on credit cards.
 */
export function calculateNetWorth(sources: MoneySource[]): number {
  return sources.reduce((acc, source) => {
    if (source.source_type === "credit_card" && source.metadata?.credit_limit) {
      return acc + (Number(source.current_balance) - Number(source.metadata.credit_limit));
    }
    return acc + Number(source.current_balance);
  }, 0);
}
