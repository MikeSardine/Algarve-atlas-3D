// Crédito à habitação em prestações constantes. Sem DOM. Valores indicativos: sem impostos, seguros nem comissões.
export function simular({ preco, entrada, anos, taxa }) {
  const montante = Math.max(0, preco - entrada), n = Math.round(anos * 12), i = taxa / 1200;
  if (![preco, entrada, anos, taxa].every(Number.isFinite) || n < 1 || taxa < 0) return null;
  const mensal = i ? montante * i / (1 - (1 + i) ** -n) : montante / n, pago = mensal * n;
  return { montante, mensal, juros: pago - montante, total: pago + Math.min(preco, entrada) };
}
