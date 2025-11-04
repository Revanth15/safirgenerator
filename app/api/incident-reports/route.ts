import { NextResponse } from "next/server"
import { db } from "@/lib/firebase"
import { collection, addDoc, getDocs, query, orderBy, limit } from "firebase/firestore"
import { encrypt, encryptFormData } from "@/lib/encryption"

export async function POST(request: Request) {
  try {
    const report = await request.json();

    const { irCreatedByUnit, ...reportData } = report;

    console.log(irCreatedByUnit)
    console.log(reportData)

    if (!irCreatedByUnit) {
      return NextResponse.json(
        { error: "unitId is required" },
        { status: 400 }
      );
    }

    const encryptedReport = encryptFormData(reportData);

    // Reference: incident_reports/{unit name}/reports
    const unitReportsCollection = collection(
      db,
      "incident_reports",
      irCreatedByUnit,
      "reports"
    );

    await addDoc(unitReportsCollection, {
      ...encryptedReport,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error creating incident report:", error);
    return NextResponse.json(
      { error: "Failed to create report" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const reportsCollection = collection(db, "incident_reports")
    const q = query(reportsCollection, orderBy("createdAt", "desc"), limit(1))
    const snapshot = await getDocs(q)

    const lastIncidentNo = snapshot.empty ? 0 : Number.parseInt(snapshot.docs[0].data().incidentNo.split(" ")[0])

    return NextResponse.json({ lastIncidentNo })
  } catch (error) {
    console.error("Error fetching incident reports:", error)
    return NextResponse.json({ lastIncidentNo: 0 })
  }
}