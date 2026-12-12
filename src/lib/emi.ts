export function calculateEmi(
  price: number,
  downPayment: number,
  annualRate: number,
  months: number,
  fee = 0,
) {
  if (
    ![price, downPayment, annualRate, months, fee].every(Number.isFinite) ||
    price <= 0 ||
    downPayment < 0 ||
    downPayment >= price ||
    annualRate < 0 ||
    annualRate > 100 ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 120 ||
    fee < 0
  )
    throw new Error("Enter a valid price, deposit, rate and tenure.");
  const principal = price - downPayment;
  const rate = annualRate / 1200;
  const monthly =
    rate === 0
      ? principal / months
      : (principal * rate) / (1 - Math.pow(1 + rate, -months));
  const interest = monthly * months - principal;
  return {
    principal,
    monthly,
    interest,
    fee,
    total: downPayment + monthly * months + fee,
    upfront: downPayment + fee,
  };
}
