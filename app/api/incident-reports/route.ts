import { NextResponse } from "next/server"
import { encryptFormData } from "@/lib/encryption"
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth"
import { fetchUsersFromGoogleSheet } from "@/lib/google-sheets-users"
import {
  createIncidentReportWithNextNumber,
  deleteFirestoreDocument,
  getCurrentIncidentNumber,
  getFirestoreDocument,
} from "@/lib/firestore-rest"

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

    const created = await createIncidentReportWithNextNumber({
      ...encryptedReport,
      createdAt: new Date(),
    }, session.token);

    return NextResponse.json({ success: true, ...created });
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
    const lastIncidentNo = await getCurrentIncidentNumber(session.token)

    return NextResponse.json({ lastIncidentNo })
  } catch (error) {
    const authResponse = authorizationErrorResponse(error)
    if (authResponse) return authResponse
    console.error("Error fetching incident reports:", error)
    return NextResponse.json({ lastIncidentNo: 0 })
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await requireItiSession(request)
    const reportId = new URL(request.url).searchParams.get("reportId")?.trim()
    if (!reportId || !/^[A-Za-z0-9_-]+$/.test(reportId)) {
      return NextResponse.json({ error: "A valid reportId is required" }, { status: 400 })
    }
    const path = `incident_reports/${ITI_UNIT}/reports/${reportId}`
    const report = await getFirestoreDocument(path, session.token)
    if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 })
    await deleteFirestoreDocument(path, session.token)
    return NextResponse.json({ success: true })
  } catch (error) {
    const authResponse = authorizationErrorResponse(error)
    if (authResponse) return authResponse
    console.error("Error deleting incident report:", error)
    return NextResponse.json({ error: "Failed to delete report" }, { status: 500 })
  }
}
