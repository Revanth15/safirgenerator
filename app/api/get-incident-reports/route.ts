import { NextResponse } from "next/server"
import { collection, query, orderBy, limit, where, getDocs, Query, DocumentData } from "firebase/firestore"
import { db } from "@/lib/firebase" 
import { decryptFormData } from "@/lib/encryption" 
import { FormData } from "@/types/form-data"

// Example of how to request for information lads
// {
//     "unitId": "ITI",
//     "filters": {},
//     "page": 1,
//     "pageSize": 10,
//     "sortBy": "dateOfIncident",
//     "sortOrder": "desc"
// }


interface ListRequest {
    unitId: string;                   
    filters?: Partial<Record<keyof FormData, string>>; 
    page?: number;
    pageSize?: number;
    sortBy?: keyof FormData | "createdAt";
    sortOrder?: "asc" | "desc";
  }

  type FirestoreFilterValue = string | number | boolean | Date | null | undefined;

  type Filters = Partial<Record<keyof FormData, FirestoreFilterValue>>;
  
  function applyFilters(
    base: Query<FormData>,
    filters: Filters
  ): { q: Query<FormData>; entries: [string, FirestoreFilterValue][] } {
    let q: Query<FormData> = base;
  
    const entries = Object.entries(filters).filter(
      ([_, v]) => v !== undefined && v !== null && v !== ""
    );
  
    for (const [field, value] of entries) {
      let parsed = value;
  
      if (field === "incidentNo") {
        const n = parseInt(value as string, 10);
        if (!isNaN(n)) parsed = n;
        else continue;
      } else if (field === "dateOfIncident" || field === "dateOfReport") {
        const d = new Date(value as string);
        if (!isNaN(d.getTime())) parsed = d;
        else continue;
      }
  
      q = query(q, where(field, "==", parsed));
    }
  
    return { q, entries };
  }

  export async function POST(request: Request) {
    try {
      const body = (await request.json()) as ListRequest;
  
      const { unitId } = body;
      if (!unitId || typeof unitId !== "string") {
        return NextResponse.json(
          { success: false, error: "`unitId` is required and must be a string" },
          { status: 400 }
        );
      }
  
      const {
        filters = {},
        page = 1,
        pageSize = 20,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = body;
  
      const unitReportsCollection = collection(
        db,
        "incident_reports",
        unitId,
        "reports"
      ) as Query<FormData>;
  
      const { q: filteredQ, entries: filterEntries } = applyFilters(
        unitReportsCollection,
        filters
      );
  
      const mainQ = query(
        filteredQ,
        orderBy(sortBy, sortOrder as "asc" | "desc"),
        limit(pageSize)
      );
  
      const snapshot = await getDocs(mainQ);
  
      const reports = snapshot.docs.map((doc) => {
        const encrypted = doc.data();              
        const decrypted = decryptFormData(encrypted); 
        return {
          id: doc.id,
          ...decrypted
        };
      });
  
    //   let totalCount = 0;
    //   if (filterEntries.length === 0) {
    //     const cnt = await getDocs(unitReportsCollection);
    //     totalCount = cnt.size;
    //   } else {
    //     const { q: countQ } = applyFilters(unitReportsCollection, filters);
    //     const cnt = await getDocs(countQ);
    //     totalCount = cnt.size;
    //   }
  
      return NextResponse.json({
        success: true,
        data: reports,
        pagination: {
          page,
          pageSize,
        //   total: totalCount,
        //   totalPages: Math.ceil(totalCount / pageSize),
          hasMore: reports.length === pageSize,
        },
      });
    } catch (error) {
      console.error("Error listing incident reports:", error);
      return NextResponse.json(
        {
          success: false,
          error: "Failed to list reports",
          details: error instanceof Error ? error.message : "unknown",
        },
        { status: 500 }
      );
    }
  }