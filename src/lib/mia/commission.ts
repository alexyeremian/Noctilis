/** Commission plateforme, configurable. Non ajoutée au prix client. */
export function commissionRate(): number {
  const raw = Number(process.env.MIA_COMMISSION_RATE ?? "0.08");
  if (!Number.isFinite(raw)) return 0.08;
  return Math.min(0.3, Math.max(0, raw));
}

export function commissionEur(amountHt: number | null, rate = commissionRate()): number | null {
  if (amountHt === null || amountHt < 0) return null;
  return Math.round(amountHt * rate);
}
