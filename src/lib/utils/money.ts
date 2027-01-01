import type { MoneySource } from "@/lib/types";
import { differenceInDays } from "date-fns";
import { parseLocalDate } from "@/lib/utils/date";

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

/**
 * Calculates Fixed Deposit maturity amount using quarterly compounding.
 */
export function calculateFDMaturity(
  principal: number,
  annualRatePercent?: number,
  startDate?: string,
  endDate?: string
): { maturityAmount: number; interestEarned: number; days: number } | null {
  if (!startDate || !endDate || principal <= 0 || annualRatePercent == null || annualRatePercent < 0) {
    return null;
  }

  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }

  const days = differenceInDays(end, start);
  if (days <= 0) {
    return null;
  }

  const years = days / 365;
  const rate = annualRatePercent / 100;
  const maturityAmount = principal * Math.pow(1 + rate / 4, 4 * years);
  const roundedMaturity = Math.round(maturityAmount * 100) / 100;
  const interestEarned = Math.round((roundedMaturity - principal) * 100) / 100;

  return {
    maturityAmount: roundedMaturity,
    interestEarned,
    days,
  };
}
