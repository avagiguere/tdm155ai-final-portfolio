import { config } from "./config.js";
import { logger } from "./logger.js";

// The one Airtable seam. Plain fetch against the REST API (no SDK), the same
// shape as ll-utilities' client. Null-safe: when AIRTABLE_API_TOKEN or
// AIRTABLE_BASE_ID is unset `airtable` is null and every ledger write is a
// logged no-op, so the app still runs Slack-only.

const API_URL = "https://api.airtable.com/v0";
const { token, baseId } = config.airtable;

export const airtable = token && baseId ? { token, baseId } : null;

export class AirtableError extends Error {
  constructor(message, { status, data } = {}) {
    super(message);
    this.name = "AirtableError";
    this.status = status;
    this.data = data;
  }
}

async function request(table, { method = "GET", body, params } = {}) {
  const url = new URL(`${API_URL}/${airtable.baseId}/${encodeURIComponent(table)}`);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) url.searchParams.append(key, String(value));
  }
  const headers = { Authorization: `Bearer ${airtable.token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    data = undefined;
  }
  if (!response.ok) {
    const detail = data?.error?.message || data?.error?.type || response.statusText;
    throw new AirtableError(`Airtable ${method} ${table} failed (${response.status}): ${detail}`, {
      status: response.status,
      data,
    });
  }
  return data;
}

// Every write goes through here: logs what we send (→) and the record ids
// Airtable answers with (←). Throws on failure; callers decide whether that
// blocks anything (the ledgers never let it block Slack).
async function write(label, table, method, body) {
  logger.info("airtable.write.request", { operation: label, table, payload: body });
  const data = await request(table, { method, body });
  logger.info("airtable.write.response", {
    operation: label,
    table,
    records: data?.records?.map((r) => r.id),
  });
  return data;
}

// Upsert one record keyed on `mergeOn` (a field that must exist in the
// table, e.g. FileId). Returns the Airtable record id.
export async function upsertRecord(label, table, fields, mergeOn = "FileId") {
  const data = await write(label, table, "PATCH", {
    performUpsert: { fieldsToMergeOn: [mergeOn] },
    records: [{ fields }],
    typecast: true,
  });
  return data?.records?.[0]?.id ?? null;
}

export async function createRecord(label, table, fields) {
  const data = await write(label, table, "POST", { records: [{ fields }], typecast: true });
  return data?.records?.[0]?.id ?? null;
}

export async function updateRecord(label, table, recordId, fields) {
  const data = await write(label, table, "PATCH", {
    records: [{ id: recordId, fields }],
    typecast: true,
  });
  return data?.records?.[0]?.id ?? null;
}

// Airtable long-text fields cap at 100,000 characters.
export const LONG_TEXT_MAX = 100_000;
export function clampText(text, max = LONG_TEXT_MAX) {
  if (typeof text !== "string" || text.length <= max) return text ?? null;
  const marker = "\n\n[truncated for Airtable]";
  return `${text.slice(0, max - marker.length)}${marker}`;
}
