"use client";

import { useState, useEffect, Suspense } from "react"; // Added Suspense
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import IRPreview from "@/components/ir-preview";
import Link from "next/link";
import { ArrowLeft, ChevronDown, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { User } from "@/lib/interfaces";
import { FormData } from "@/types/form-data";
import { useAuth } from "@/lib/AuthContext";
import { ServicemanCombobox } from "@/components/select-serviceman-combobox";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { AVAILABLE_UNITS } from "@/lib/units";

type IRPreviewFormData = Omit<FormData, "date"> & { date: string };

const dropdownOptions = {
  typeOfIncident: ["Training Related", "Non-Training Related"],
  followUpActions: [
    "Unit will continue to monitor and provide timely updates on the situation.",
    "This serves as the final update.",
    "NIL",
    "Other",
  ],
  yesNoNA: [
    { label: "Yes", value: "Yes" },
    { label: "No", value: "No" },
  ],
};

function IncidentReportForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { comds, user } = useAuth();

  const isEditMode = searchParams.get("edit") === "true";
  const editUnitId = searchParams.get("unitId");
  const editReportId = searchParams.get("reportId");

  const duplicateId = searchParams.get("duplicateId");
  const duplicateUnitId = searchParams.get("duplicateUnitId");

  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Set initial loading state to true if we are editing OR duplicating
  const [loadingReport, setLoadingReport] = useState(isEditMode || !!duplicateId);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    incidentNo: 1,
    unitName: "OPFOR",
    irCreatedByUnit: "",
    type: "",
    serviceman: "",
    dateOfReport: new Date(),
    dateOfIncident: new Date(),
    time: "",
    location: "",
    description: "",
    updates: "",
    followUpAction: "",
    followUpActionOther: "",
    hhqGsoc: "",
    nokInformed: "",
    itiDoo: "",
    whatsapp9Doo: "",
    call9DivDoo: "",
    gsocVerbal: "",
    esisReport: "",
    reportedBy: "",
  });

  useEffect(() => {
    if (isEditMode && editUnitId && editReportId) {
      fetchExistingReport();
    } else if (duplicateId && duplicateUnitId) {
      fetchDuplicatedReport();
    } else {
      fetchLastIncidentNo();
    }
  }, [isEditMode, editUnitId, editReportId, duplicateId, duplicateUnitId]);

  useEffect(() => {
    if (comds?.units?.length) {
      fetchUsersForUnits(comds.units);
    }
  }, [comds?.units]);

  const fetchDuplicatedReport = async () => {
    try {
      setLoadingReport(true);
      // 1. Fetch the old report data
      const response = await fetch(
        `/api/edit-incident-report?unitId=${duplicateUnitId}&reportId=${duplicateId}`
      );
      if (!response.ok) throw new Error("Failed to fetch report for duplication");
      const { data } = await response.json();

      // 2. Fetch the latest incident number for the new draft
      const resNo = await fetch("/api/incident-reports");
      const dataNo = await resNo.json();
      const newIncidentNo = dataNo.lastIncidentNo + 1;

      // 3. Merge data: keep old details, but strip ID, set new incidentNo, and reset report date to today
      const duplicatedReport: FormData = {
        ...data,
        id: undefined, // Crucial: Remove the ID so the DB treats it as a new entry
        incidentNo: newIncidentNo, 
        dateOfIncident: data.dateOfIncident ? new Date(data.dateOfIncident) : undefined,
        dateOfReport: new Date(), 
      };

      setFormData(duplicatedReport);
      toast.success("Data copied! Ready for a new report.");
    } catch (error) {
      console.error("Error fetching duplicated report:", error);
      toast.error("Failed to load data for duplication.");
    } finally {
      setLoadingReport(false);
    }
  };

  const fetchExistingReport = async () => {
    try {
      setLoadingReport(true);
      const response = await fetch(
        `/api/edit-incident-report?unitId=${editUnitId}&reportId=${editReportId}`
      );
      if (!response.ok) throw new Error("Failed to fetch report");
      const { data } = await response.json();

      const formattedReport: FormData = {
        ...data,
        dateOfIncident: data.dateOfIncident ? new Date(data.dateOfIncident) : undefined,
        dateOfReport: data.dateOfReport ? new Date(data.dateOfReport) : undefined,
      };

      formattedReport.irCreatedByUnit = editUnitId ?? "";
      setFormData(formattedReport);
      toast.success("Report loaded successfully");
    } catch (error) {
      console.error("Error fetching report:", error);
      toast.error("Failed to load report");
    } finally {
      setLoadingReport(false);
    }
  };

  async function fetchUsersForUnits(units: string[]) {
    try {
      setLoadingUsers(true);
      let allUsers: User[] = [];
      for (const unit of units) {
        const res = await fetch(`/api/users?unit=${encodeURIComponent(unit)}`);
        if (!res.ok) continue;
        const data = await res.json();
        allUsers = allUsers.concat(data.users || []);
      }
      setUsers(allUsers);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  }

  const fetchLastIncidentNo = async () => {
    try {
      const res = await fetch("/api/incident-reports");
      const data = await res.json();
      updateField("incidentNo", data.lastIncidentNo + 1);
    } catch (error) {
      console.error(error);
    }
  };

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const selectedUser = users.find((u) => u.id === formData.serviceman);
      if (!selectedUser) {
        toast.error("Please select a serviceman");
        setLoading(false);
        return;
      }

      const optionalFields = ["id", "followUpActionOther", "nokInformed", "hhqGsoc", "itiDoo", "whatsapp9Doo", "call9DivDoo", "gsocVerbal", "esisReport"];
      for (const key in formData) {
        const value = formData[key as keyof FormData];
        if (!optionalFields.includes(key) && (value === "" || value === undefined || value === null)) {
          toast.error(`Field "${key}" is required`);
          setLoading(false);
          return;
        }
      }

      const report: FormData = {
        ...formData,
        serviceman: selectedUser.id,
        servicemanObject: selectedUser,
        unitName: selectedUser.unit,
      };

      const endpoint = isEditMode ? "/api/edit-incident-report" : "/api/incident-reports";
      const body = isEditMode 
        ? { unitId: editUnitId, reportId: editReportId, updatedData: report, editedBy: user?.email ?? "unknown" }
        : report;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        toast.success(isEditMode ? "Report updated" : "Report created");
        router.push("/");
      } else {
        throw new Error("Failed to save report");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  if (loadingReport) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin mb-4 text-primary" />
        <p className="text-muted-foreground">Loading incident report...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight">
              {isEditMode ? "Edit Incident Report" : "Create Incident Report"}
            </h1>
          </div>

          <div className="w-64 space-y-2">
            <Label>Creating IR Under?</Label>
            <Select
              value={formData.irCreatedByUnit}
              onValueChange={(v) => updateField("irCreatedByUnit", v)}
              disabled={isEditMode}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Your Unit" />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_UNITS.map((opt) => (
                  <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>IR Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Incident No</Label>
                  <Input
                    value={formData.incidentNo}
                    type="number"
                    onChange={(e) => updateField("incidentNo", parseInt(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Date of Report</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        {formData.dateOfReport ? format(formData.dateOfReport, "dd-MM-yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.dateOfReport} onSelect={(d) => updateField("dateOfReport", d)} /></PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>Unit Name</Label>
                  <Input value={formData.unitName} onChange={(e) => updateField("unitName", e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Type of Incident</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <div className="relative">
                      <Input value={formData.type} onChange={(e) => updateField("type", e.target.value)} placeholder="Select or type..." />
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                    {dropdownOptions.typeOfIncident.map((opt) => (
                      <button key={opt} onClick={() => updateField("type", opt)} className="w-full px-3 py-2 text-left text-sm hover:bg-accent">{opt}</button>
                    ))}
                  </PopoverContent>
                </Popover>
              </div>

              <ServicemanCombobox users={users} value={formData.serviceman} onChange={(id) => updateField("serviceman", id)} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date of Incident</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        {formData.dateOfIncident ? format(formData.dateOfIncident, "dd-MM-yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.dateOfIncident} onSelect={(d) => updateField("dateOfIncident", d)} /></PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>Time of Incident</Label>
                  <Input type="time" value={formData.time} onChange={(e) => updateField("time", e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Location of Incident *</Label>
                <Input value={formData.location} onChange={(e) => updateField("location", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Brief Description *</Label>
                <Textarea value={formData.description} onChange={(e) => updateField("description", e.target.value)} rows={4} />
              </div>

              <div className="space-y-2">
                <Label>Updates *</Label>
                <Textarea value={formData.updates} onChange={(e) => updateField("updates", e.target.value)} rows={6} />
              </div>

              <div className="space-y-2">
                <Label>Follow-up Actions</Label>
                <Select value={formData.followUpAction} onValueChange={(v) => updateField("followUpAction", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {dropdownOptions.followUpActions.map((opt) => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {["nokInformed", "hhqGsoc", "itiDoo", "whatsapp9Doo", "call9DivDoo", "gsocVerbal"].map((field) => (
                  <div key={field} className="flex items-center justify-between border p-4 rounded-lg">
                    <Label className="text-xs">{field.replace(/([A-Z])/g, " $1")}</Label>
                    <Checkbox checked={formData[field as keyof FormData] === "yes"} onCheckedChange={(c) => updateField(field as keyof FormData, c ? "yes" : "")} />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label>ESIS Report</Label>
                <Input value={formData.esisReport} onChange={(e) => updateField("esisReport", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Reported By *</Label>
                <Textarea value={formData.reportedBy} onChange={(e) => updateField("reportedBy", e.target.value)} rows={3} />
              </div>

              <Button onClick={handleSubmit} disabled={loading} className="w-full">
                {loading ? "Processing..." : isEditMode ? "Update Report" : "Submit Report"}
              </Button>
            </CardContent>
          </Card>

          <div className="lg:sticky lg:top-8 h-fit">
            <IRPreview
              formData={{
                ...formData,
                date: formData.dateOfReport ? format(formData.dateOfReport, "yyyy-MM-dd") : "",
              } as IRPreviewFormData}
              users={users}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// --- EXPORTED PAGE COMPONENT WITH SUSPENSE ---
export default function IncidentReportPage() {
  return (
    <Suspense 
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Initializing form...</p>
        </div>
      }
    >
      <IncidentReportForm />
    </Suspense>
  );
}