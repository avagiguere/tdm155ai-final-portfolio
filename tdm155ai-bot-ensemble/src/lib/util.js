// Walks `error.cause` so wrapped errors (notably undici's bare "fetch failed")
// report the underlying reason, e.g. "fetch failed: HeadersTimeoutError: …".
export function errorMessage(error) {
  if (!(error instanceof Error)) return String(error);
  const parts = [error.message];
  let cause = error.cause;
  let depth = 0;
  while (cause && depth < 5) {
    const code = cause.code ? ` [${cause.code}]` : "";
    parts.push(cause instanceof Error ? `${cause.name}${code}: ${cause.message}` : String(cause));
    cause = cause.cause;
    depth += 1;
  }
  return parts.join(" ← ");
}
