import { calculateBlack76Price, calculateTimeToMaturity } from "@/services/PricingService";

export function yearsToExpiration(expiration: string, valuationDate: string) {
  return calculateTimeToMaturity(expiration, valuationDate);
}

/** Black-76 implied vol, returned in percent. Null when the price cannot be inverted. */
export function black76ImpliedVolPercent(
  right: "C" | "P",
  forward: number,
  strike: number,
  rateDecimal: number,
  years: number,
  marketPrice: number,
): number | null {
  if (!(forward > 0) || !(strike > 0) || !(years > 0) || !(marketPrice > 0)) return null;
  const type = right === "C" ? "call" : "put";
  const discountedIntrinsic = Math.max(0, right === "C" ? forward - strike : strike - forward) * Math.exp(-rateDecimal * years);
  if (marketPrice + 1e-8 < discountedIntrinsic * 0.5) return null;

  let low = 1e-4;
  let high = 3;
  const priceAt = (sigma: number) => calculateBlack76Price(type, forward, strike, rateDecimal, 0, years, sigma);
  if (marketPrice > priceAt(high)) return null;
  if (marketPrice < priceAt(low)) return low * 100;

  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (priceAt(mid) > marketPrice) high = mid;
    else low = mid;
  }
  return ((low + high) / 2) * 100;
}

export function rateOnDate(
  contracts: { expiration: string; rate: number }[],
  dateIso: string,
): number | null {
  const points = [...contracts].filter((c) => c.expiration).sort((a, b) => a.expiration.localeCompare(b.expiration));
  if (!points.length) return null;
  if (dateIso <= points[0].expiration) return points[0].rate;
  if (dateIso >= points[points.length - 1].expiration) return points[points.length - 1].rate;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (dateIso >= a.expiration && dateIso <= b.expiration) {
      const span = Date.parse(b.expiration) - Date.parse(a.expiration);
      const w = span === 0 ? 0 : (Date.parse(dateIso) - Date.parse(a.expiration)) / span;
      return a.rate + (b.rate - a.rate) * w;
    }
  }
  return points[0].rate;
}
