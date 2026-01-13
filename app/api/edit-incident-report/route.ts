// app/api/edit-incident-report/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, DocumentData, getDoc, UpdateData, updateDoc } from "firebase/firestore";
import { encryptFormData, decryptFormData } from "@/lib/encryption";
import { FormData, EditLog } from "@/types/form-data";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { unitId, reportId, updatedData, editedBy } = body;

    if (!unitId || !reportId || !updatedData) {
      return NextResponse.json(
        { error: "unitId, reportId, and updatedData are required" },
        { status: 400 }
      );
    }

    // Reference to the specific document
    const reportRef = doc(db, "incident_reports", unitId, "reports", reportId);

    // Get current document
    const docSnap = await getDoc(reportRef);

    if (!docSnap.exists()) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }

    // Decrypt current data
    const currentData = decryptFormData(docSnap.data() as FormData);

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
          editedBy: editedBy || "Unknown",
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
      editHistory: updatedEditHistory,
      lastEditedAt: timestamp,
      lastEditedBy: editedBy || "Unknown",
    };

    console.log("Edit logs being saved:", newEditLogs);
    console.log("Total edit history:", updatedEditHistory.length);

    // Encrypt and save
    console.log(updatedReport)
    const encryptedReport = encryptFormData(updatedReport);
    await updateDoc(
        reportRef,
        encryptedReport as unknown as UpdateData<DocumentData>
      )

    return NextResponse.json({
      success: true,
      editCount: newEditLogs.length,
      totalEdits: updatedEditHistory.length,
    });
  } catch (error) {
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
    const { searchParams } = new URL(request.url);
    const unitId = searchParams.get("unitId");
    const reportId = searchParams.get("reportId");

    if (!unitId || !reportId) {
      return NextResponse.json(
        { error: "unitId and reportId are required" },
        { status: 400 }
      );
    }

    const reportRef = doc(db, "incident_reports", unitId, "reports", reportId);
    const docSnap = await getDoc(reportRef);

    if (!docSnap.exists()) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }

    const decryptedData = decryptFormData(docSnap.data() as FormData);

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
        id: docSnap.id,
        ...decryptedData,
      },
    });
  } catch (error) {
    console.error("Error fetching incident report:", error);
    return NextResponse.json(
      { error: "Failed to fetch report" },
      { status: 500 }
    );
  }
}