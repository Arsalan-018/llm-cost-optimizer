export function formatCurrency(
  amount: number,
  options?: { maximumFractionDigits?: number },
): string {
  const abs = Math.abs(amount);
  const maxDigits =
    options?.maximumFractionDigits ?? (abs >= 100 ? 0 : abs >= 1 ? 2 : 2);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: maxDigits,
    minimumFractionDigits: abs > 0 && abs < 10 ? 2 : 0,
  }).format(amount);
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "0%";
  return `${Math.round(value)}%`;
}
