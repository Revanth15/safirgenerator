import { NextResponse } from "next/server";
import { decryptFormData } from "@/lib/encryption";
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth";
import { FormData } from "@/types/form-data";
import { queryFirestoreCollection } from "@/lib/firestore-rest";

const LEGACY_UNITS = ["BMTC SCH 2", "BMTC SCH 3"];

export async function GET(request: Request) {
  try {
    const session = await requireItiSession(request, { admin: true });
    const results = await Promise.all(
      LEGACY_UNITS.map(async (unit) => {
        const reports = await queryFirestoreCollection(
          `incident_reports/${unit}/reports`,
          session.token,
          { orderBy: { field: "createdAt", direction: "DESCENDING" } },
        );
        return reports.map(({ id, ...report }) => ({
          ...decryptFormData(report as unknown as FormData),
          id,
          originalUnit: unit,
        }));
      }),
    );
    return NextResponse.json({ reports: results.flat() });
  } catch (error) {
    const authResponse = authorizationErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Failed to load legacy IR archive:", error);
    return NextResponse.json({ error: "Failed to load legacy IR archive" }, { status: 500 });
  }
}
