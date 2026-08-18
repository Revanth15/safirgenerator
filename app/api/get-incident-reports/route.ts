import { NextResponse } from "next/server";
import { decryptFormData } from "@/lib/encryption";
import { queryFirestoreCollection } from "@/lib/firestore-rest";
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth";
import { FormData } from "@/types/form-data";

interface ListRequest {
  filters?: Partial<Record<keyof FormData, string>>;
  page?: number;
  pageSize?: number;
  sortBy?: keyof FormData | "createdAt";
  sortOrder?: "asc" | "desc";
}

export async function POST(request: Request) {
  try {
    const session = await requireItiSession(request);
    const body = await request.json() as ListRequest;
    const {
      filters = {},
      page = 1,
      pageSize = 20,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = body;

    const parsedFilters: Array<{ field: string; value: unknown }> = [];
    Object.entries(filters).forEach(([field, rawValue]) => {
      if (rawValue === undefined || rawValue === null || rawValue === "") return;
      if (field === "incidentNo") {
        const number = Number.parseInt(rawValue, 10);
        if (!Number.isNaN(number)) parsedFilters.push({ field, value: number });
        return;
      }
      parsedFilters.push({ field, value: rawValue });
    });

    const encryptedReports = await queryFirestoreCollection(
      "incident_reports/ITI/reports",
      session.token,
      {
        filters: parsedFilters,
        orderBy: {
          field: sortBy,
          direction: sortOrder === "asc" ? "ASCENDING" : "DESCENDING",
        },
        limit: pageSize,
      },
    );
    const reports = encryptedReports.map(({ id, ...report }) => ({
      ...decryptFormData(report as unknown as FormData),
      id,
    }));

    return NextResponse.json({
      success: true,
      data: reports,
      pagination: { page, pageSize, hasMore: reports.length === pageSize },
    });
  } catch (error) {
    const authResponse = authorizationErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Error listing incident reports:", error);
    return NextResponse.json({ success: false, error: "Failed to list reports" }, { status: 500 });
  }
}
