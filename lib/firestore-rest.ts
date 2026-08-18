type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const baseUrl = projectId
  ? `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`
  : "";

export class FirestoreRestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function assertConfigured() {
  if (!projectId) throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not configured");
}

export function encodeFirestoreValue(value: unknown): FirestoreValue {
  if (value === null) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeFirestoreValue) } };
  }
  if (typeof value === "object") {
    return { mapValue: { fields: encodeFirestoreFields(value as Record<string, unknown>) } };
  }
  throw new Error(`Unsupported Firestore value type: ${typeof value}`);
}

export function encodeFirestoreFields(value: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, fieldValue]) => fieldValue !== undefined)
      .map(([key, fieldValue]) => [key, encodeFirestoreValue(fieldValue)]),
  );
}

function decodeFirestoreValue(value: FirestoreValue): unknown {
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return new Date(value.timestampValue);
  if ("stringValue" in value) return value.stringValue;
  if ("arrayValue" in value) {
    return (value.arrayValue.values ?? []).map(decodeFirestoreValue);
  }
  if ("mapValue" in value) return decodeFirestoreFields(value.mapValue.fields ?? {});
  return undefined;
}

export function decodeFirestoreFields(fields: Record<string, FirestoreValue>) {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, decodeFirestoreValue(value)]),
  );
}

function decodeDocument(document: FirestoreDocument): Record<string, unknown> & { id: string } {
  return {
    id: document.name.split("/").pop() ?? "",
    ...decodeFirestoreFields(document.fields ?? {}),
  };
}

async function firestoreFetch(path: string, token: string, init: RequestInit = {}) {
  assertConfigured();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Content-Type", "application/json");
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers, cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new FirestoreRestError(
      response.status,
      body?.error?.message ?? `Firestore request failed (${response.status})`,
    );
  }
  return response.status === 204 ? null : response.json();
}

export async function getFirestoreDocument(path: string, token: string) {
  try {
    return decodeDocument(await firestoreFetch(`/${path}`, token));
  } catch (error) {
    if (error instanceof FirestoreRestError && error.status === 404) return null;
    throw error;
  }
}

export async function createFirestoreDocument(
  collectionPath: string,
  data: Record<string, unknown>,
  token: string,
) {
  const document = await firestoreFetch(`/${collectionPath}`, token, {
    method: "POST",
    body: JSON.stringify({ fields: encodeFirestoreFields(data) }),
  });
  return decodeDocument(document);
}

export async function updateFirestoreDocument(
  path: string,
  data: Record<string, unknown>,
  token: string,
) {
  const fields = encodeFirestoreFields(data);
  const mask = new URLSearchParams();
  Object.keys(fields).forEach((field) => mask.append("updateMask.fieldPaths", field));
  const document = await firestoreFetch(`/${path}?${mask}`, token, {
    method: "PATCH",
    body: JSON.stringify({ fields }),
  });
  return decodeDocument(document);
}

export async function deleteFirestoreDocument(path: string, token: string) {
  await firestoreFetch(`/${path}`, token, { method: "DELETE" });
}

export interface FirestoreQueryOptions {
  orderBy?: { field: string; direction: "ASCENDING" | "DESCENDING" };
  limit?: number;
  filters?: Array<{ field: string; value: unknown }>;
}

export async function queryFirestoreCollection(
  collectionPath: string,
  token: string,
  options: FirestoreQueryOptions = {},
) {
  const segments = collectionPath.split("/");
  const collectionId = segments.pop();
  const parentPath = segments.length ? `/${segments.join("/")}` : "";
  if (!collectionId) throw new Error("Invalid Firestore collection path");

  const fieldFilters = (options.filters ?? []).map((filter) => ({
    fieldFilter: {
      field: { fieldPath: filter.field },
      op: "EQUAL",
      value: encodeFirestoreValue(filter.value),
    },
  }));
  const where = fieldFilters.length === 0
    ? undefined
    : fieldFilters.length === 1
      ? fieldFilters[0]
      : { compositeFilter: { op: "AND", filters: fieldFilters } };

  const response = await firestoreFetch(`${parentPath}:runQuery`, token, {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where,
        orderBy: options.orderBy
          ? [{
              field: { fieldPath: options.orderBy.field },
              direction: options.orderBy.direction,
            }]
          : undefined,
        limit: options.limit,
      },
    }),
  }) as Array<{ document?: FirestoreDocument }>;

  return response.flatMap((result) => result.document ? [decodeDocument(result.document)] : []);
}

export async function getCurrentIncidentNumber(token: string) {
  const counter = await getFirestoreDocument("incident_report_counters/ITI", token);
  if (counter) return Number(counter.current) || 0;
  const reports = await queryFirestoreCollection("incident_reports/ITI/reports", token, {
    orderBy: { field: "incidentNo", direction: "DESCENDING" },
    limit: 1,
  });
  return reports.length ? Number(reports[0].incidentNo) || 0 : 0;
}

export async function createIncidentReportWithNextNumber(
  report: Record<string, unknown>,
  token: string,
) {
  const initialNumber = await getCurrentIncidentNumber(token);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const transactionResponse = await firestoreFetch(":beginTransaction", token, {
      method: "POST",
      body: JSON.stringify({ options: { readWrite: {} } }),
    }) as { transaction: string };
    const transaction = transactionResponse.transaction;
    let counterDocument: FirestoreDocument | null = null;
    try {
      counterDocument = await firestoreFetch(
        `/incident_report_counters/ITI?transaction=${encodeURIComponent(transaction)}`,
        token,
      ) as FirestoreDocument;
    } catch (error) {
      if (!(error instanceof FirestoreRestError && error.status === 404)) throw error;
    }

    const current = counterDocument
      ? Number(decodeFirestoreFields(counterDocument.fields ?? {}).current) || 0
      : initialNumber;
    const next = current + 1;
    const reportId = crypto.randomUUID();
    const writes = [
      {
        update: {
          name: `${baseUrl}/incident_report_counters/ITI`,
          fields: encodeFirestoreFields({ current: next }),
        },
        currentDocument: counterDocument?.updateTime
          ? { updateTime: counterDocument.updateTime }
          : { exists: false },
      },
      {
        update: {
          name: `${baseUrl}/incident_reports/ITI/reports/${reportId}`,
          fields: encodeFirestoreFields({ ...report, incidentNo: next }),
        },
        currentDocument: { exists: false },
      },
    ];

    try {
      await firestoreFetch(":commit", token, {
        method: "POST",
        body: JSON.stringify({ writes, transaction }),
      });
      return { id: reportId, incidentNo: next };
    } catch (error) {
      if (error instanceof FirestoreRestError && [409, 412].includes(error.status)) continue;
      throw error;
    }
  }

  throw new Error("Could not allocate a unique incident number; please retry");
}
