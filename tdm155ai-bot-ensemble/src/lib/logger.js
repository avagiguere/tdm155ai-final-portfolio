const MAX_STRING_LENGTH = 1000;
const MAX_ARRAY_ITEMS = 25;

function truncateForLog(value, seen = new WeakSet()) {
  if (typeof value === "string") {
    if (value.length <= MAX_STRING_LENGTH) return value;
    const omitted = value.length - MAX_STRING_LENGTH;
    return `${value.slice(0, MAX_STRING_LENGTH)}… [truncated ${omitted} chars]`;
  }

  if (value === null || typeof value !== "object") return value;
  if (seen.has(value)) return "[Circular]";
  seen.add(value);

  let truncated;
  if (Array.isArray(value)) {
    truncated = value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => truncateForLog(item, seen));
    if (value.length > MAX_ARRAY_ITEMS) {
      truncated.push(`[truncated ${value.length - MAX_ARRAY_ITEMS} items]`);
    }
  } else {
    truncated = Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        truncateForLog(item, seen),
      ]),
    );
  }

  seen.delete(value);
  return truncated;
}

function write(level, message, fields = {}) {
  const environment = process.env.NODE_ENV?.toLowerCase();
  const pretty = environment === "dev" || environment === "development";
  const entry = JSON.stringify(
    truncateForLog({ level, message, ...fields }),
    null,
    pretty ? 2 : undefined,
  );

  if (level === "error") {
    console.error(entry);
  } else if (level === "warn") {
    console.warn(entry);
  } else {
    console.log(entry);
  }
}

export const logger = {
  info(message, fields) {
    write("info", message, fields);
  },
  warn(message, fields) {
    write("warn", message, fields);
  },
  error(message, fields) {
    write("error", message, fields);
  },
};
