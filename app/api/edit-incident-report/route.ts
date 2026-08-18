// app/api/edit-incident-report/route.ts
import { NextResponse } from "next/server";
import { encryptFormData, decryptFormData } from "@/lib/encryption";
import { FormData, EditLog } from "@/types/form-data";
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth";
import { fetchUsersFromGoogleSheet } from "@/lib/google-sheets-users";
import { getFirestoreDocument, updateFirestoreDocument } from "@/lib/firestore-rest";

const ITI_UNIT = "ITI";

export async function POST(request: Request) {
  try {
    const session = await requireItiSession(request);
    const body = await request.json();
    const { reportId, updatedData } = body;

    if (!reportId || !updatedData) {
      return NextResponse.json(
        { error: "reportId and updatedData are required" },
        { status: 400 }
      );
    }
    const personnel = await fetchUsersFromGoogleSheet();
    const selectedUser = personnel.find((person) => person.id === updatedData.serviceman);
    if (!selectedUser) {
      return NextResponse.json({ error: "Selected serviceman is not in the ITI personnel sheet" }, { status: 400 });
    }
    updatedData.servicemanObject = selectedUser;

    const storedReport = await getFirestoreDocument(
      `incident_reports/${ITI_UNIT}/reports/${reportId}`,
      session.token,
    );
    if (!storedReport) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }

    // Decrypt current data
    const { id: storedId, ...storedData } = storedReport;
    const currentData = decryptFormData(storedData as unknown as FormData);

    // Get existing edit history or initialize empty array
    const existingEditHistory: EditLog[] = currentData.editHistory || [];
    const newEditLogs: EditLog[] = [];
    const timestamp = new Date();

    // Fields to exclude from comparison
    const excludedFields = [
      "editHistory",
      "lastEditedAt",
      "lastEditedBy",
      "id",
      "createdAt",
      "preview",
      "servicemanObject", // This might change even if serviceman ID doesn't
    ];

    // Compare and log changes
    Object.keys(updatedData).forEach((key) => {
      if (excludedFields.includes(key)) {
        return; // Skip meta fields
      }

      const oldValue = currentData[key as keyof FormData];
      const newValue = updatedData[key as keyof FormData];

      // Special handling for dates
      let oldValueForComparison = oldValue;
      let newValueForComparison = newValue;

      if (oldValue instanceof Date) {
        oldValueForComparison = oldValue.toISOString();
      }
      if (newValue instanceof Date) {
        newValueForComparison = newValue.toISOString();
      }

      // Check if value actually changed
      if (JSON.stringify(oldValueForComparison) !== JSON.stringify(newValueForComparison)) {
        newEditLogs.push({
          timestamp,
          editedBy: session.email,
          field: key,
          oldValue: oldValueForComparison,
          newValue: newValueForComparison,
        });
      }
    });

    // Only proceed if there are actual changes
    if (newEditLogs.length === 0) {
      return NextResponse.json({
        success: true,
        editCount: 0,
        message: "No changes detected",
      });
    }

    // Combine existing history with new logs
    const updatedEditHistory = [...existingEditHistory, ...newEditLogs];

    // Merge updated data with edit tracking
    const updatedReport = {
      ...currentData,
      ...updatedData,
      irCreatedByUnit: ITI_UNIT,
      editHistory: updatedEditHistory,
      lastEditedAt: timestamp,
      lastEditedBy: session.email,
    };

    console.log("Edit logs being saved:", newEditLogs);
    console.log("Total edit history:", updatedEditHistory.length);

    // Encrypt and save
    console.log(updatedReport)
    const encryptedReport = encryptFormData(updatedReport);
    await updateFirestoreDocument(
      `incident_reports/${ITI_UNIT}/reports/${storedId}`,
      encryptedReport as unknown as Record<string, unknown>,
      session.token,
    );

    return NextResponse.json({
      success: true,
      editCount: newEditLogs.length,
      totalEdits: updatedEditHistory.length,
    });
  } catch (error) {
    const authResponse = authorizationErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Error updating incident report:", error);
    return NextResponse.json(
      {
        error: "Failed to update report",
        details: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 }
    );
  }
}

// GET single report for editing
export async function GET(request: Request) {
  try {
    const session = await requireItiSession(request);
    const { searchParams } = new URL(request.url);
    const reportId = searchParams.get("reportId");

    if (!reportId) {
      return NextResponse.json(
        { error: "reportId is required" },
        { status: 400 }
      );
    }

    const storedReport = await getFirestoreDocument(
      `incident_reports/${ITI_UNIT}/reports/${reportId}`,
      session.token,
    );
    if (!storedReport) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }

    const { id: storedId, ...storedData } = storedReport;
    const decryptedData = decryptFormData(storedData as unknown as FormData);

    // Convert Firestore Timestamps to Date objects for editHistory
    if (decryptedData.editHistory && Array.isArray(decryptedData.editHistory)) {
      decryptedData.editHistory = decryptedData.editHistory.map((log: EditLog) => ({
        ...log,
        timestamp: log.timestamp instanceof Date ? log.timestamp : new Date(log.timestamp),
      }));
    }

    return NextResponse.json({
      success: true,
      data: {
        id: storedId,
        ...decryptedData,
      },
    });
  } catch (error) {
    const authResponse = authorizationErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Error fetching incident report:", error);
    return NextResponse.json(
      { error: "Failed to fetch report" },
      { status: 500 }
    );
  }
}
