import { ObjectId } from "mongodb";

function convertValue(value: unknown): unknown {
  if (value instanceof ObjectId) return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(convertValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, convertValue(nested)]));
  }
  return value;
}

export function serializeDoc<T>(doc: T): T {
  return convertValue(doc) as T;
}

export function serializeDocs<T>(docs: T[]): T[] {
  return docs.map((doc) => serializeDoc(doc));
}
