export function parseUnits(value: string, decimals: number): bigint {
  const trimmed = value.trim().replace(/,/g, "");
  if (!trimmed) throw new Error("Enter an amount.");
  if (!/^\d+(\.\d+)?$/.test(trimmed)) throw new Error("Enter a valid amount.");
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > decimals) {
    throw new Error(`Use at most ${decimals} decimal places.`);
  }
  const padded = fraction.padEnd(decimals, "0");
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(padded || "0");
}

export function formatUnits(amount: bigint, decimals: number, maxFraction = 6): string {
  const negative = amount < 0n;
  const value = negative ? -amount : amount;
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = value % base;
  let frac = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
  if (frac.length > maxFraction) frac = frac.slice(0, maxFraction).replace(/0+$/, "");
  const wholeText = whole.toLocaleString("en-US");
  const text = frac ? `${wholeText}.${frac}` : wholeText;
  return negative ? `-${text}` : text;
}

export function formatToken(amount: bigint, decimals: number, symbol: string): string {
  return `${formatUnits(amount, decimals)} ${symbol}`;
}

export function formatDisplay(amount: bigint, decimals: number, fractionDigits = 2): string {
  const negative = amount < 0n;
  const value = negative ? -amount : amount;
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = value % base;
  const scale = 10n ** BigInt(Math.max(decimals - fractionDigits, 0));
  const rounded = decimals >= fractionDigits ? fraction / scale : fraction * 10n ** BigInt(fractionDigits - decimals);
  const frac = rounded.toString().padStart(fractionDigits, "0");
  const text = `${whole.toLocaleString("en-US")}.${frac}`;
  return negative ? `-${text}` : text;
}

export function formatDisplayToken(amount: bigint, decimals: number, symbol: string): string {
  return `${formatDisplay(amount, decimals)} ${symbol}`;
}

export function shortenAddress(value: string, size = 6): string {
  if (value.length <= size * 2 + 1) return value;
  return `${value.slice(0, size)}…${value.slice(-size)}`;
}

export function uid(prefix = "q"): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}
