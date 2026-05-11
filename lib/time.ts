export function nowIso() {
  return new Date().toISOString();
}

export function toDate(value?: string | Date) {
  if (!value) return new Date();
  return value instanceof Date ? value : new Date(value);
}
