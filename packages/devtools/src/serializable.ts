/** A data URL longer than this is described, not copied. */
const DATA_URL_LIMIT = 256;

/**
 * A store value or an event payload as JSON can carry it. They are arbitrary app objects: functions, bigints
 * and cycles degrade to placeholders instead of killing the batch, and bytes are described rather than
 * copied — a typed array walked as an object is one key per byte, and an app that holds images (as bytes or
 * as data URLs) would send megabytes on every write.
 *
 * Cycle detection tracks the CURRENT PATH only: the same object shared by two branches (a store value
 * appearing in a combined snapshot too) is not a cycle and serializes in full everywhere.
 */
export const toSerializable = (value: unknown, path: WeakSet<object> = new WeakSet()): unknown => {
  if (typeof value === "string" && value.startsWith("data:") && value.length > DATA_URL_LIMIT) {
    return { type: "DataURL", length: value.length, prefix: value.slice(0, 64) };
  }
  if (ArrayBuffer.isView(value)) return { type: value.constructor.name, byteLength: value.byteLength };
  if (value instanceof ArrayBuffer) return { type: "ArrayBuffer", byteLength: value.byteLength };
  if (typeof value === "function") return "[function]";
  if (typeof value === "bigint") return String(value);
  if (typeof value !== "object" || value === null) return value;
  if (path.has(value)) return "[circular]";
  path.add(value);
  const result = Array.isArray(value)
    ? value.map((item) => toSerializable(item, path))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, toSerializable(item, path)]),
      );
  path.delete(value);
  return result;
};
