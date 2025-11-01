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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { IRPreview } from "@/components/ir-preview";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { User, FormData } from "@/lib/interfaces";
import { useAuth } from "@/lib/AuthContext";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Checkbox } from "@/components/ui/checkbox";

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
    incidentNo: 2,
    unitName: "OPFOR",
    type: "",
    serviceman: "",
    date: undefined,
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

      const report = {
        incidentNo: `${formData.incidentNo} from ${formData.unitName} on ${
          formData.date ? format(formData.date, "yyyyMMdd") : ""
        }`,
        type: formData.type,
        serviceman: selectedUser,
        datetime: {
          date: formData.date,
          time: formData.time,
        },
        location: formData.location,
        description: formData.description,
        updates: formData.updates,
        followUpAction:
          formData.followUpAction === "Other"
            ? formData.followUpActionOther
            : formData.followUpAction,
        nokInformed: formData.nokInformed,
        hhqGsoc: {
          itiDoo: formData.itiDoo,
          whatsapp9Doo: formData.whatsapp9Doo,
          call9DivDoo: formData.call9DivDoo,
          gsocVerbal: formData.gsocVerbal,
          asisReport: formData.asisReport,
        },
        reportedBy: formData.reportedBy,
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
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>IR Details</CardTitle>
              <CardDescription>Complete all required fields</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Incident No</Label>
                <Input
                  value={formData.incidentNo}
                  type="number"
                  min={1}
                  onChange={(e) =>
                    updateField("incidentNo", parseInt(e.target.value))
                  }
                />
              </div>

              {/* Unit Name */}
              <div className="space-y-2">
                <Label>Unit Name</Label>
                <Input
                  value={formData.unitName}
                  onChange={(e) => updateField("unitName", e.target.value)}
                />
              </div>

              {/* Type of Incident */}
              <div className="space-y-2">
                <Label>Type of Incident</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => updateField("type", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {dropdownOptions.typeOfIncident.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Serviceman Combobox */}
              <div className="space-y-2">
                <Label>Serviceman Involved</Label>
                <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                <Command>
                  <CommandInput
                    placeholder="Search by rank, NRIC, name or PES..."
                    value={servicemanQuery}
                    onValueChange={setServicemanQuery}
                  />
                  <CommandEmpty>No serviceman found.</CommandEmpty>
                  <CommandGroup>
                    {users
                      .filter(
                        (u) =>
                          u.name
                            .toLowerCase()
                            .includes(servicemanQuery.toLowerCase()) ||
                          u.rank
                            .toLowerCase()
                            .includes(servicemanQuery.toLowerCase()) ||
                          u.nric
                            .toLowerCase()
                            .includes(servicemanQuery.toLowerCase()) ||
                          u.pes
                            .toLowerCase()
                            .includes(servicemanQuery.toLowerCase())
                      )
                      .map((user) => (
                        <CommandItem
                          key={user.id}
                          onSelect={() => {
                            updateField("serviceman", user.id);
                            setServicemanQuery(`${user.rank} ${user.name}`);
                          }}
                        >
                          {user.nric}, {user.rank} {user.name}, {user.pes}
                        </CommandItem>
                      ))}
                  </CommandGroup>
                </Command>
              </div>

              {/* Date Picker */}
              <div className="space-y-2">
                <Label>Date of Incident</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full text-left">
                      {formData.date
                        ? format(formData.date, "yyyy-MM-dd")
                        : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={formData.date}
                      onSelect={(date) =>
                        updateField("date", date ?? undefined)
                      }
                      className="rounded-md"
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
                />
              </div>
              {/* Date Picker */}
              <div className="space-y-2">
                <Label>Date of Report</Label>
                <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full text-left">
                      {formData.date ? format(formData.date, "yyyy-MM-dd") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={formData.date}
                      onSelect={(date) =>
                        updateField("date", date ?? undefined)
                      }
                      className="rounded-md"
                    />
                  </PopoverContent>
                </Popover>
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
                <Select value={formData.followUpAction} onValueChange={(v) => updateField("followUpAction", v)}>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  "hhqGsoc",
                  "nokInformed",
                  "itiDoo",
                  "whatsapp9Doo",
                  "call9DivDoo",
                  "gsocVerbal",
                  "asisReport",
                ].map((field) => {
                  const value = formData[field as keyof FormData] ?? "";

                  return (
                    <div
                      key={field}
                      className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm"
                    >
                      <Label className="font-medium">
                        {field.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase())}
                      <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                      </Label>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`${field}-yes`}
                            checked={value === "yes"}
                            onCheckedChange={(c: boolean) => updateField(field as keyof FormData, c ? "yes" : "")}
                          />
                          <Label htmlFor={`${field}-yes`} className="cursor-pointer">Yes</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`${field}-no`}
                            checked={value === "no"}
                            onCheckedChange={(c: boolean) => updateField(field as keyof FormData, c ? "no" : "")}
                          />
                          <Label htmlFor={`${field}-no`} className="cursor-pointer">No</Label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reported By */}
              <div className="space-y-2">
                <Label>Reported By</Label>
                <Label className="... after:ml-0.5 after:text-red-500 after:content-['*']"></Label>
                <Textarea
                  value={formData.reportedBy}
                  onChange={(e) => updateField("reportedBy", e.target.value)}
                  rows={3}
                  placeholder="2LT REVANTH RAVI&#10;PC, OPFOR.&#10;HP NO: 94577317"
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
                  date: formData.date
                    ? format(formData.date, "yyyy-MM-dd")
                    : "",
                } as IRPreviewFormData
              }
              incidentNo={formData.incidentNo}
              users={users}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
