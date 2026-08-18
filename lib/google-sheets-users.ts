import { hashValue } from "@/lib/encryption";
import { User } from "@/lib/interfaces";

const CACHE_TTL_MS = 60_000;
let cache: { expiresAt: number; users: User[] } | null = null;

interface SheetsBatchResponse {
  valueRanges?: Array<{ values?: unknown[][] }>;
}

export async function fetchUsersFromGoogleSheet(): Promise<User[]> {
  if (cache && cache.expiresAt > Date.now()) return cache.users;

  const apiKey = process.env.GOOGLE_SHEETS_API_KEY;
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const rankNameRange = process.env.GOOGLE_SHEETS_RANK_NAME_RANGE ?? "Personnel!A:B";
  const nricPesRange = process.env.GOOGLE_SHEETS_NRIC_PES_RANGE ?? "Personnel!G:H";
  if (!apiKey || !spreadsheetId) {
    throw new Error("Google Sheets API key or spreadsheet ID is not configured");
  }

  const params = new URLSearchParams({ key: apiKey, majorDimension: "ROWS" });
  params.append("ranges", rankNameRange);
  params.append("ranges", nricPesRange);
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${params}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(`Google Sheets request failed (${response.status})`);
  }

  const data = await response.json() as SheetsBatchResponse;
  const rankNameRows = data.valueRanges?.[0]?.values ?? [];
  const nricPesRows = data.valueRanges?.[1]?.values ?? [];
  const headers = [
    String(rankNameRows[0]?.[0] ?? "").trim(),
    String(rankNameRows[0]?.[1] ?? "").trim(),
    String(nricPesRows[0]?.[0] ?? "").trim(),
    String(nricPesRows[0]?.[1] ?? "").trim(),
  ];
  const expected = ["Rank", "Name", "NRIC", "PES"];
  if (headers.some((header, index) => header !== expected[index])) {
    throw new Error("Personnel headers must be Rank, Name, NRIC and PES in A, B, G and H");
  }

  const rowCount = Math.max(rankNameRows.length, nricPesRows.length);
  const users: User[] = [];
  for (let index = 1; index < rowCount; index += 1) {
    const [rank = "", name = ""] = rankNameRows[index] ?? [];
    const [nric = "", pes = ""] = nricPesRows[index] ?? [];
    const values = [rank, name, nric, pes].map((value) => String(value ?? "").trim());
    if (values.every((value) => !value)) continue;
    const missing = expected.filter((_, valueIndex) => !values[valueIndex]);
    if (missing.length) {
      throw new Error(`Personnel row ${index + 1} is missing: ${missing.join(", ")}`);
    }
    users.push({
      id: hashValue(values[2]),
      rank: values[0],
      name: values[1],
      nric: values[2],
      pes: values[3],
      unit: "ITI",
    });
  }

  cache = { expiresAt: Date.now() + CACHE_TTL_MS, users };
  return users;
}
