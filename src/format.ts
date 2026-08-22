const IST = "Asia/Kolkata";

export function todayKey(now = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(now));
}

export function rupees(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export function roundHalfUnits(qty: number): number {
  return Math.round(qty * 2) / 2;
}

export function formatFullEquivalent(qty: number): string {
  const halves = Math.round(Math.max(0, qty) * 2);
  if (halves <= 0) return "Sold Out";
  const full = Math.floor(halves / 2);
  const oddHalf = halves % 2;
  if (full > 0 && oddHalf) return `${full} Full + 1 Half`;
  if (full > 0) return `${full} Full`;
  return "1 Half";
}

export function formatPortionCounts(fullQty: number, halfQty: number): string {
  const parts: string[] = [];
  if (fullQty > 0) parts.push(`${fullQty} Full`);
  if (halfQty > 0) parts.push(`${halfQty} Half`);
  return parts.join(" + ") || "0";
}

export function lineDisplayName(name: string, portionName: string): string {
  return portionName ? `${name} — ${portionName}` : name;
}

export function orderLabel(orderNumber: number): string {
  return `#${String(orderNumber).padStart(3, "0")}`;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function displayDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: IST,
  }).format(new Date(Date.UTC(year, month - 1, day, 6, 0, 0)));
}

export function displayDateShort(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: IST,
  })
    .format(new Date(Date.UTC(year, month - 1, day, 6, 0, 0)))
    .toUpperCase();
}
