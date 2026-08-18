import { NextResponse } from "next/server"
import { encryptFormData } from "@/lib/encryption"
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth"
import { fetchUsersFromGoogleSheet } from "@/lib/google-sheets-users"
import { createFirestoreDocument, queryFirestoreCollection } from "@/lib/firestore-rest"

const ITI_UNIT = "ITI"

export async function POST(request: Request) {
  try {
    const session = await requireItiSession(request)
    const report = await request.json();
    const personnel = await fetchUsersFromGoogleSheet();
    const selectedUser = personnel.find((person) => person.id === report.serviceman);
    if (!selectedUser) {
      return NextResponse.json({ error: "Selected serviceman is not in the ITI personnel sheet" }, { status: 400 });
    }
    const encryptedReport = encryptFormData({
      ...report,
      servicemanObject: selectedUser,
      irCreatedByUnit: ITI_UNIT,
    });

    await createFirestoreDocument("incident_reports/ITI/reports", {
      ...encryptedReport,
      createdAt: new Date(),
    }, session.token);

    return NextResponse.json({ success: true });
  } catch (error) {
    const authResponse = authorizationErrorResponse(error)
    if (authResponse) return authResponse
    console.error("Error creating incident report:", error);
    return NextResponse.json(
      { error: "Personnel data is unavailable; the report was not created" },
      { status: 503 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const session = await requireItiSession(request)
    const reports = await queryFirestoreCollection("incident_reports/ITI/reports", session.token, {
      orderBy: { field: "createdAt", direction: "DESCENDING" },
      limit: 1,
    });
    const lastIncidentNo = reports.length ? Number(reports[0].incidentNo) || 0 : 0

    return NextResponse.json({ lastIncidentNo })
  } catch (error) {
    const authResponse = authorizationErrorResponse(error)
    if (authResponse) return authResponse
    console.error("Error fetching incident reports:", error)
    return NextResponse.json({ lastIncidentNo: 0 })
  }
}
