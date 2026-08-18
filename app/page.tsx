"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Loader2, 
  MapPin, 
  FileText, 
  Copy, 
  Check, 
  ShieldAlert, 
  Calendar,
  Settings,
  CopyPlus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { FormData } from "@/types/form-data";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { authenticatedFetch } from "@/lib/authenticated-fetch";

// --- Types ---
interface IncidentResult extends FormData {
  id: string;
  preview: string;
}

// --- Helper Functions ---
function generatePreview(item: FormData): string {
  const date = item.dateOfIncident ? new Date(item.dateOfIncident) : null;
  const day = date ? String(date.getDate()).padStart(2, "0") : "";
  const month = date ? String(date.getMonth() + 1).padStart(2, "0") : "";
  const year = date ? String(date.getFullYear()).slice(-2) : "";
  const dateStr = date ? `${day}${month}${year}` : "";
  const timeStr = item.time ? item.time.replace(":", "") + "hrs" : "";
  const incidentNo = item.incidentNo
    ? String(item.incidentNo).padStart(2, "0")
    : "N/A";

  const followUp =
    item.followUpAction === "Other" ? item.followUpActionOther : item.followUpAction;

  const display = (val?: string) => (val === "No" ? "" : val || "");

  return `*Incident No. ${incidentNo} from ${item.unitName || "Unknown"} on ${dateStr}*

1. Type of Incident:
${item.type || ""}

2. Serviceman Involved:
${item.servicemanObject?.nric}, ${item.servicemanObject?.rank} ${item.servicemanObject?.name}, PES ${item.servicemanObject?.pes}

3. Date & Time of Incident:
${dateStr}/ ${timeStr}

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
e. ESIS Report: ${display(item.esisReport)}

10. Reported by:
${item.reportedBy || ""}`;
}

async function fetchAllIncidents(): Promise<IncidentResult[]> {
  const searchParams = {
    filters: {},
    page: 1,
    pageSize: 100,
    sortBy: "dateOfIncident",
    sortOrder: "desc",
  };

  try {
    const response = await authenticatedFetch("/api/get-incident-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(searchParams),
    });

    if (!response.ok) throw new Error("API error");
    const { data } = await response.json();

    return (data ?? []).map((item: FormData): IncidentResult => ({
      ...item,
      id: item.id ?? "",
      preview: generatePreview(item),
    }));
  } catch (error) {
    console.error("Fetch error:", error);
    toast.error("Failed to load incident reports");
    return [];
  }
}

// --- Components ---

function PreviewModal({ item }: { item: IncidentResult }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(item.preview);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button 
            variant="outline" 
            className="flex-1 border-primary/20 hover:bg-primary/5"
            onClick={handleCopy}
        >
          <FileText className="h-4 w-4 mr-2 text-primary" />
          Preview
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-start justify-between mr-8">
            <div>
              <DialogTitle className="text-xl">Incident Report Preview</DialogTitle>
              <DialogDescription>
                Formatted text copied to clipboard.
              </DialogDescription>
            </div>
            <Button
              size="sm"
              variant={copied ? "default" : "secondary"}
              onClick={handleCopy}
              className="shrink-0 transition-all"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Text
                </>
              )}
            </Button>
          </div>
        </DialogHeader>
        
        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto bg-muted/50 p-4 rounded-md border mt-2">
          <pre className="font-mono text-sm whitespace-pre-wrap text-foreground/80 leading-relaxed">
            {item.preview}
          </pre>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [allIncidents, setAllIncidents] = useState<IncidentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportToDelete, setReportToDelete] = useState<IncidentResult | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { user, loading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (isAuthLoading || !user) return; 
    
    const loadIncidents = async () => {
      setLoading(true);
      const data = await fetchAllIncidents();
      setAllIncidents(data);
      setLoading(false);
    };
    loadIncidents();
  }, [user, isAuthLoading]);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      toast.error("Please log in to access the dashboard.");
      router.push("/login"); 
    }
  }, [user, isAuthLoading, router]);

  const filteredResults = useMemo(() => {
    if (!query.trim()) return allIncidents;
    const searchTerm = query.toLowerCase();

    return allIncidents.filter((item) => {
      const servicemanName = (item.servicemanObject?.name || item.serviceman || "").toLowerCase();
      const description = (item.description || "").toLowerCase();
      const type = (item.type || "").toLowerCase();
      const location = (item.location || "").toLowerCase();
      const incidentNo = String(item.incidentNo || "").toLowerCase();
      const unitName = (item.unitName || "").toLowerCase();

      return (
        servicemanName.includes(searchTerm) ||
        description.includes(searchTerm) ||
        type.includes(searchTerm) ||
        location.includes(searchTerm) ||
        incidentNo.includes(searchTerm) ||
        unitName.includes(searchTerm)
      );
    });
  }, [allIncidents, query]);

  const handleDeleteReport = async () => {
    if (!reportToDelete) return;
    setDeletingId(reportToDelete.id);
    try {
      const response = await authenticatedFetch(
        `/api/incident-reports?reportId=${encodeURIComponent(reportToDelete.id)}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Failed to delete report");
      setAllIncidents((reports) => reports.filter((report) => report.id !== reportToDelete.id));
      setReportToDelete(null);
      toast.success(`Incident #${reportToDelete.incidentNo} deleted`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete report");
    } finally {
      setDeletingId(null);
    }
  };

  if (isAuthLoading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/10 pb-20">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Verifying access...</h2>
        <p className="text-sm text-muted-foreground mt-2">Redirecting you securely.</p>
      </div>
    );
  }

  return (
    <>
      {/* Search Section */}
      <section className="py-6 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-6">Incident Dashboard</h1>
          <div className="relative max-w-2xl mx-auto shadow-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search by serviceman, type, location, or incident ID..."
              className="pl-12 pr-4 h-14 text-base rounded-xl border-muted-foreground/20 focus-visible:ring-offset-2"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
            />
          </div>
          
          {!loading && (
            <p className="mt-4 text-sm text-muted-foreground font-medium">
              {query 
                ? `Found ${filteredResults.length} matches` 
                : `Viewing all ${allIncidents.length} reports`}
            </p>
          )}
        </div>
      </section>

      {/* Results Section */}
      <section className="py-8 bg-muted/10 min-h-screen">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <p className="text-lg text-muted-foreground">Retrieving records...</p>
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="text-center py-24 border-2 border-dashed rounded-xl">
              <h2 className="text-xl font-semibold text-muted-foreground">No matching reports found</h2>
              <p className="text-sm text-muted-foreground mt-2">Try adjusting your search criteria</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResults.map((item) => (
                <Card key={item.id} className="flex flex-col h-full hover:shadow-md transition-all duration-200 border-muted-foreground/10">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <CardTitle className="text-xl font-bold leading-tight">
                        {item.servicemanObject?.rank} {item.servicemanObject?.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                            <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground/70">
                                #{item.incidentNo || "N/A"}
                            </span>
                            <span>•</span>
                            <span className="uppercase tracking-wide">{item.unitName}</span>
                        </div>
                      </div>
                      
                      <div className="shrink-0 flex items-center gap-2">
                        {/* Date Badge */}
                        <Badge variant="outline" className="flex items-center gap-1.5 py-1.5 pl-2 pr-3 bg-background">
                          <Calendar className="h-3.5 w-3.5 opacity-70" />
                          <span className="text-sm font-medium">
                              {item.dateOfIncident
                              ? format(new Date(item.dateOfIncident), "dd MMM yy")
                              : "No Date"}
                          </span>
                        </Badge>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 shrink-0 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          aria-label={`Delete incident ${item.incidentNo}`}
                          title="Delete report"
                          disabled={deletingId === item.id}
                          onClick={() => setReportToDelete(item)}
                        >
                          {deletingId === item.id
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : <Trash2 className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 pb-3">
                    {/* Metadata Row */}
                    <div className="flex flex-wrap gap-3 mb-4 text-xs font-medium text-muted-foreground">
                        <div className="flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-md">
                            <ShieldAlert className="h-3.5 w-3.5 text-orange-600" />
                            {item.type || "Unspecified"}
                        </div>
                        <div className="flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-md">
                            <MapPin className="h-3.5 w-3.5 text-blue-600" />
                            {item.location || "No Location"}
                        </div>
                    </div>

                    {/* Description */}
                    <div className="relative">
                        <CardDescription className="text-sm leading-relaxed text-foreground/80 line-clamp-4">
                        {item.description || "No description provided."}
                        </CardDescription>
                    </div>
                  </CardContent>

                  <CardFooter className="pt-3 border-t bg-muted/5 grid grid-cols-3 gap-3">
                    {/* Preview Modal (Handles Auto-Copy) */}
                    <PreviewModal item={item} />

                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 shadow-sm px-2 bg-background hover:bg-muted"
                      onClick={() => {
                        const dupId = encodeURIComponent(item.id);
                        router.push(`/incident-report?duplicateId=${dupId}`);
                      }}
                    >
                      <CopyPlus className="h-4 w-4 mr-1.5 text-muted-foreground" />
                      Duplicate
                    </Button>

                    {/* Manage IR Button */}
                    <Button
                      variant="default"
                      className="flex-1 shadow-sm bg-gray-900 hover:bg-gray-800 text-white px-2"
                      onClick={() => {
                        const editUrl = `/view-ir?reportId=${encodeURIComponent(item.id)}&edit=true`;
                        window.location.href = editUrl;
                      }}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Manage
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Dialog
        open={Boolean(reportToDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingId) setReportToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete incident report?</DialogTitle>
            <DialogDescription>
              This will permanently delete incident #{reportToDelete?.incidentNo} for{" "}
              {reportToDelete?.servicemanObject
                ? `${reportToDelete.servicemanObject.rank} ${reportToDelete.servicemanObject.name}`
                : "the selected serviceman"}. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={Boolean(deletingId)}
              onClick={() => setReportToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={Boolean(deletingId)}
              onClick={handleDeleteReport}
            >
              {deletingId && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
