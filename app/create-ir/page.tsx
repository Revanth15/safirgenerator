"use client";

import { useState, useEffect } from "react";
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
import  IRPreview  from "@/components/ir-preview";
import Link from "next/link";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { User } from "@/lib/interfaces";
import { FormData } from "@/types/form-data";
import { useAuth } from "@/lib/AuthContext";
import { ServicemanCombobox } from "@/components/select-serviceman-combobox";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Clock } from "lucide-react";
import { AVAILABLE_UNITS } from "@/lib/units";

type IRPreviewFormData = Omit<FormData, "date"> & { date: string };

const dropdownOptions = {
  typeOfIncident: ["Training Related", "Non-Training Related"],
  followUpActions: [
    "Unit will continue to monitor and provide timely updates on the situation",
    "This serves as the final report",
    "Other",
  ],
  yesNoNA: [
    { label: "Yes", value: "Yes" },
    { label: "No", value: "No" },
  ],
};

export default function CreateIRPage() {
  const { comds } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    incidentNo: 1,
    unitName: "",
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
    asisReport: "",
    reportedBy: "",
  });

  const [servicemanQuery, setServicemanQuery] = useState("");

  // use effect with empty [] to load data on page load
  useEffect(() => {
    fetchLastIncidentNo();
  }, []);

  useEffect(() => {
    if (comds?.units?.length) {
      fetchUsersForUnits(comds.units);
    }
  }, [comds?.units]);

  async function fetchUsersForUnits(units: string[]) {
    try {
      setLoadingUsers(true);
      let allUsers: User[] = [];

      for (const unit of units) {
        console.log(unit);
        const res = await fetch(`/api/users?unit=${encodeURIComponent(unit)}`);
        if (!res.ok) continue;
        const data = await res.json();
        allUsers = allUsers.concat(data.users || []);
      }

      setUsers(allUsers);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch users for your units");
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
      toast.error("Failed to fetch last incident number");
    }
  };

  const updateField = <K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) => {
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

      const optionalFields = [
        "followUpActionOther",
        "nokInformed",
        "hhqGsoc",
        "itiDoo",
        "whatsapp9Doo",
        "call9DivDoo",
        "gsocVerbal",
        "asisReport",
      ];
  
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

      const response = await fetch("/api/incident-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
      });

      if (response.ok) {
        toast.success("Incident report created successfully");
      } else {
        throw new Error("Failed to create report");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create report"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Create Incident Report
            </h1>
            <p className="text-muted-foreground">
              Fill in the details and preview the formatted report
            </p>
          </div>

          <div className="space-y-2">
            <Label>Creating IR Under?</Label>
            <Select
              value={formData.irCreatedByUnit}
              onValueChange={(v) => updateField("irCreatedByUnit", v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Your Unit" />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_UNITS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>IR Details</CardTitle>
              <CardDescription>Complete all required fields</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Incident No */}
              <div className="space-y-2">
                <Label>Incident No</Label>
                <Input
                  value={formData.incidentNo}
                  type="number"
                  min={1}
                  onChange={(e) => updateField("incidentNo", parseInt(e.target.value))}
                />
              </div>

              {/* Date of Report */}
              <div className="space-y-2">
                <Label>Date of Report</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      {formData.dateOfReport ? (
                        format(formData.dateOfReport, "dd-MM-yyyy")
                      ) : (
                        <span className="text-muted-foreground">Select date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.dateOfReport}
                      onSelect={(d) => updateField("dateOfReport", d)}
                      className="rounded-md border"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Unit Name */}
              <div className="space-y-2">
                <Label>Unit Name</Label>
                <Input
                  value={formData.unitName}
                  onChange={(e) => updateField("unitName", e.target.value)}
                />
              </div>
            </div>

              {/* Type of Incident */}
              <div className="space-y-2">
                <Label>Type of Incident</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <div className="relative">
                      <Input
                        type="text"
                        value={formData.type}
                        onChange={(e) => updateField("type", e.target.value)}
                        placeholder="Select or type incident type"
                        className="pr-10"
                      />
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <div className="max-h-[200px] overflow-auto">
                      {dropdownOptions.typeOfIncident.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateField("type", opt)}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Serviceman Combobox */}
              <ServicemanCombobox
                users={users}
                value={formData.serviceman}
                onChange={(id) => {
                  updateField("serviceman", id);
                }}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Of Incident */}

                <div className="space-y-2">
                  <Label>Date of Incident</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        {formData.dateOfIncident ? (
                          format(formData.dateOfIncident, "dd-MM-yyyy")
                        ) : (
                          <span className="text-muted-foreground">
                            Select date
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.dateOfIncident}
                        onSelect={(d) => updateField("dateOfIncident", d)}
                        className="rounded-md border"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Time Picker */}
                <div className="space-y-2">
                  <Label>Time of Incident</Label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) => updateField("time", e.target.value)}
                    className="w-full"
                  />
                </div>
              </div>
              {/* Location */}
              <div className="space-y-2">
                <Label>Location of Incident</Label>
                <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                <Input
                  value={formData.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="Alexandra Hospital"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label>Brief Description</Label>
                <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  rows={4}
                  placeholder="Describe the incident..."
                />
              </div>

              {/* Updates */}
              <div className="space-y-2">
                <Label>Updates</Label>
                <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                <Textarea
                  value={formData.updates}
                  onChange={(e) => updateField("updates", e.target.value)}
                  rows={6}
                  placeholder="Enter updates..."
                />
              </div>

              {/* Follow-up Actions */}
              <div className="space-y-2">
                <Label>Follow-up Actions</Label>
                <Select
                  value={formData.followUpAction}
                  onValueChange={(v) => updateField("followUpAction", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select action" />
                  </SelectTrigger>
                  <SelectContent>
                    {dropdownOptions.followUpActions.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.followUpAction === "Other" && (
                <div className="space-y-2">
                  <Label>Other Follow-up Action</Label>
                  <Input
                    value={formData.followUpActionOther}
                    onChange={(e) =>
                      updateField("followUpActionOther", e.target.value)
                    }
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {[
                  "nokInformed",
                  "hhqGsoc",
                  "itiDoo",
                  "whatsapp9Doo",
                  "call9DivDoo",
                  "gsocVerbal",
                  "asisReport",
                ].map((field) => {
                  const value = formData[field as keyof FormData] ?? "";
                  const isChecked = value === "yes";

                  return (
                    <div
                      key={field}
                      className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm"
                    >
                      <Label className="font-medium flex items-center gap-2">
                        {field
                          .replace(/([A-Z])/g, " $1")
                          .replace(/^./, (s) => s.toUpperCase())}
                        <span className="text-red-500">*</span>
                      </Label>

                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={(checked: boolean) => {
                          updateField(
                            field as keyof FormData,
                            checked ? "yes" : ""
                          );
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Reported By */}
              <div className="space-y-2">
                  <Label>
                    Reported By
                    <span className="ml-0.5 text-red-500">*</span>
                  </Label>

                  <Textarea
                    value={formData.reportedBy}
                    onChange={(e) => updateField("reportedBy", e.target.value)}
                    rows={3}
                    placeholder="2LT John, PC, 91234567"
                    className="font-mono text-sm leading-relaxed resize-none"
                    style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  />
                </div>

              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full"
              >
                {loading ? "Submitting..." : "Submit Report"}
              </Button>
            </CardContent>
          </Card>

          <div className="lg:sticky lg:top-8 h-fit">
            <IRPreview
              formData={
                {
                  ...formData,
                  date: formData.dateOfReport
                    ? format(formData.dateOfReport, "yyyy-MM-dd")
                    : "",
                } as IRPreviewFormData
              }
              users={users}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
