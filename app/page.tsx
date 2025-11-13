"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Expand, Check } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { format } from "date-fns";
import { FormData } from "@/types/form-data";

// Extend FormData to include preview + id
interface IncidentResult extends FormData {
  id: string;
  preview: string;
}

async function searchIncidents(query: string): Promise<IncidentResult[]> {
  if (query.length < 2) return [];

  const searchParams = {
    unitId: "ITI",
    filters: {},
    page: 1,
    pageSize: 20,
    sortBy: "dateOfIncident",
    sortOrder: "desc",
  };

  try {
    const response = await fetch("/api/get-incident-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(searchParams),
    });

    if (!response.ok) throw new Error("API error");

    const { data } = await response.json();

    return (data ?? []).map((item: any): IncidentResult => {
      const date = item.dateOfIncident ? new Date(item.dateOfIncident) : null;
      const day = date ? String(date.getDate()).padStart(2, "0") : "";
      const month = date ? String(date.getMonth() + 1).padStart(2, "0") : "";
      const year = date ? String(date.getFullYear()).slice(-2) : "";
      const dateStr = date ? `${day}${month}${year}` : "";
      const timeStr = item.time ? item.time.replace(":", "") + "hrs" : "";

      const followUp =
        item.followUpAction === "Other" ? item.followUpActionOther : item.followUpAction;

      const display = (val?: string) => (val === "No" ? "" : val || "");

      return {
        ...item,
        id: item.id || item.irCreatedByUnit || "unknown",
        preview: `*Incident No. ${item.incidentNo || "N/A"} from ${item.unitName || "Unknown"} on ${dateStr}*

1. Type of Incident:
${item.type || ""}

2. Serviceman Involved:
${item.servicemanObject?.name || item.serviceman || "Unknown"}

3. Date & Time of Incident:
${dateStr} / ${timeStr}

4. Location of Incident:
${item.location || ""}

5. Brief Description of the incident:
${item.description || ""}

6. Updates:
${item.updates || ""}

7. Follow up Actions:
${followUp || ""}

8. NOK Informed: ${display(item.nokInformed)}

9. HHQ/GSOC Informed: ${display(item.hhqGsoc)}
a. ITI DOO: ${display(item.itiDoo)}
b. Whatsapp 9 DOO: ${display(item.whatsapp9Doo)}
c. Call 9 DIV DOO: ${display(item.call9DivDoo)}
d. GSOC verbal: ${display(item.gsocVerbal)}
e. ASIS Report: ${display(item.asisReport)}

10. Reported by:
${item.reportedBy || ""}`,
      };
    });
  } catch (error) {
    console.error("Search error:", error);
    toast.error("Failed to search reports");
    return [];
  }
}

export default function Dashboard() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<IncidentResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const data = await searchIncidents(query);
    setResults(data);
    setLoading(false);
  };

  const toggleExpand = (id: string, preview: string) => {
    setExpanded(expanded === id ? null : id);
    if (expanded !== id) {
      navigator.clipboard.writeText(preview);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>

      {/* Search Section*/}
<section className="py-2 bg-muted/0">
  <div className="max-w-5xl mx-auto px-4 text-center">
    <div className="flex gap-4 max-w-2xl mx-auto">
      <div className="relative flex-1">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          placeholder="Search by serviceman or description..."
          className="pl-12 pr-4 py-6 text-base font-medium border-2 rounded-lg focus:ring-2 focus:ring-primary"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
      </div>
      <Button 
        onClick={handleSearch} 
        disabled={loading}
        className="px-8 py-6.5 text-base font-medium rounded-lg shadow-sm hover:shadow transition-shadow"
      >
        <Search className="h-5 w-5 mr-2" />
        {loading ? "Searching..." : "Search"}
      </Button>
    </div>
  </div>
</section>

  {/* Results */}
  <section className="py-9">
   <div className="max-w-7xl mx-auto px-4">
 {results.length === 0 && query ? (
  <div className="text-center py-20">
      <h2 className="text-2xl font-semibold text-muted-foreground mb-2">
         NO RESULT FOUND
   </h2>
    <p className="text-muted-foreground">
     </p>
      </div>
  ) : results.length > 0 ? (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {results.map((item) => (
        <Card key={item.id} className="group hover:shadow-lg transition-shadow">
           <CardHeader>
       <CardTitle className="flex justify-between items-start">
              <span className="text-lg">
                 {item.servicemanObject?.name || item.serviceman || "Unknown"}
             </span>
               <Badge variant="secondary"
               className="px-2 py-6 text-xs flex items-center justify-center min-w-[60px] h-6"
                      >
               {item.dateOfIncident
                  ? format(item.dateOfIncident, "dd MMM yyyy")
                   : "No Date"}
               </Badge>
            </CardTitle>
            <CardDescription className="line-clamp-3">
              {item.description || "No description"}
            </CardDescription>
           </CardHeader>
          <CardContent className="space-y-2">

         {/* Manage IR Button */}
             <Button
               variant="default"
                size="sm"
               className="w-full text-m font-medium flex items-center justify-center gap-1 bg-gray-950 hover:bg-gray-700 text-white"
               onClick={() => {
                console.log("Manage IR:", item.id);
                alert(`Editing IR: ${item.incidentNo || item.id}`);
               }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                 >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
               </svg>
                Manage IR
              </Button>

              {/* Expand Preview Button */}
              <Button
                variant="default"
                size="sm"
                className="w-full bg-gray-950 hover:bg-gray-700 text-white"
                onClick={() => toggleExpand(item.id, item.preview)}
              >
                {expanded === item.id ? (
                  <>
                    <Expand className="h-4 w-4 mr-2 rotate-180" />
                    Collapse
                   </>
                ) : (
                  <>
                    <Expand className="h-4 w-4 mr-2" />
                     Expand Preview
                  </>
                )}
                {copied && expanded === item.id && (
                   <Check className="h-4 w-4 ml-2 text-green-500" />
                 )}
               </Button>

              {/* Expanded Preview */}
              {expanded === item.id && (
                <div className="mt-4 p-4 bg-muted rounded-md border text-sm">
                  <pre className="font-mono whitespace-pre-wrap text-muted-foreground">
                    {item.preview}
                  </pre>
                 </div>
               )}
            </CardContent>
          </Card>
        ))}
       </div>
    ) : null}
   </div>
    </section>
    </>
  );
}