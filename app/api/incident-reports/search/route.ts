// app/api/incident-reports/search/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { decryptFormData } from "@/lib/encryption";

export async function GET(request: Request) {
  const start = Date.now();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim()?.toLowerCase();

  console.log("[SEARCH] Query:", q);

  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  const results: any[] = [];

  try {
    const unitsSnapshot = await getDocs(collection(db, "incident_reports"));
    console.log(`[SEARCH] Found ${unitsSnapshot.size} units`);

    for (const unitDoc of unitsSnapshot.docs) {
      const unitId = unitDoc.id;
      const reportsRef = collection(db, "incident_reports", unitId, "reports");

      let snapshot;
      try {
        const q = query(reportsRef, orderBy("createdAt", "desc"), limit(50));
        snapshot = await getDocs(q);
      } catch (e: any) {
        console.warn(`[SEARCH] No createdAt in ${unitId}:`, e.message);
        // Fallback: get all
        snapshot = await getDocs(reportsRef);
      }

      console.log(`[SEARCH] Unit ${unitId}: ${snapshot.size} reports`);

      for (const doc of snapshot.docs) {
        const encrypted = doc.data();
        const keys = Object.keys(encrypted);
        console.log(`[SEARCH] Doc ${doc.id} keys:`, keys.join(", "));

        let decrypted: any;
        try {
          decrypted = decryptFormData(encrypted as any);
          console.log(`[SEARCH] Decrypted:`, {
            serviceman: decrypted.serviceman,
            description: decrypted.description,
            incidentNo: decrypted.incidentNo,
          });
        } catch (e: any) {
          console.warn(`[SEARCH] Decrypt failed for ${doc.id}:`, e.message);
          continue;
        }

        // Build search text
        const searchText = [
          decrypted.serviceman,
          decrypted.description,
          decrypted.incidentNo,
          decrypted.unitName,
          unitId,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        console.log(`[SEARCH] Search text: "${searchText}"`);

        if (searchText.includes(q)) {
          console.log(`MATCH FOUND: ${decrypted.serviceman}`);

          let dateStr = "";
          try {
            const d = new Date(decrypted.dateOfIncident || "");
            if (!isNaN(d.getTime())) {
              const day = String(d.getDate()).padStart(2, "0");
              const month = String(d.getMonth() + 1).padStart(2, "0");
              const year = String(d.getFullYear()).slice(-2);
              dateStr = `${day}${month}${year}`;
            }
          } catch {}

          results.push({
            id: doc.id,
            serviceman: decrypted.serviceman || "Unknown",
            date: decrypted.dateOfIncident
              ? new Date(decrypted.dateOfIncident).toISOString().split("T")[0]
              : "",
            description: decrypted.description || "",
            preview: `*Incident No. ${decrypted.incidentNo || "N/A"} from ${decrypted.unitName || unitId}*

1. Type: ${decrypted.type || ""}
2. Serviceman: ${decrypted.serviceman || ""}
3. Date & Time: ${dateStr}
4. Location: ${decrypted.location || ""}
5. Description: ${decrypted.description || ""}
6. Updates: ${decrypted.updates || ""}
7. Follow-up: ${decrypted.followUpAction || ""}
8. NOK: ${decrypted.nokInformed || ""}
9. HHQ: ${decrypted.hhqGsoc || ""}
10. Reported by: ${decrypted.reportedBy || ""}`,
          });

          if (results.length >= 20) break;
        }
      }

      if (results.length >= 20) break;
    }

    console.log(`[SEARCH] Done in ${Date.now() - start}ms → ${results.length} results`);
    return NextResponse.json(results);
  } catch (error: any) {
    console.error("[SEARCH] FATAL:", error.message);
    return NextResponse.json([], { status: 500 });
  }
}