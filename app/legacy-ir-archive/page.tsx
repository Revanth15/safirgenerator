"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { FormData } from "@/types/form-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ArchivedReport = FormData & { id: string; originalUnit: string };

export default function LegacyIrArchivePage() {
  const { loading: authLoading } = useRequireAdmin();
  const [reports, setReports] = useState<ArchivedReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    authenticatedFetch("/api/legacy-ir-archive")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to load archive");
        setReports(data.reports || []);
      })
      .catch((error) => toast.error(error.message))
      .finally(() => setLoading(false));
  }, [authLoading]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Legacy Non-ITI IR Archive</CardTitle>
        <p className="text-sm text-muted-foreground">Read-only historical records. These reports cannot be edited or duplicated.</p>
      </CardHeader>
      <CardContent>
        {loading || authLoading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div> : (
          <Table>
            <TableHeader><TableRow>
              <TableHead>Original unit</TableHead><TableHead>Incident no.</TableHead>
              <TableHead>Serviceman</TableHead><TableHead>Date</TableHead><TableHead>Type</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={`${report.originalUnit}-${report.id}`}>
                  <TableCell>{report.originalUnit}</TableCell>
                  <TableCell>{report.incidentNo}</TableCell>
                  <TableCell>{report.servicemanObject ? `${report.servicemanObject.rank} ${report.servicemanObject.name}` : "—"}</TableCell>
                  <TableCell>{report.dateOfIncident ? format(new Date(report.dateOfIncident), "dd-MM-yyyy") : "—"}</TableCell>
                  <TableCell>{report.type || "—"}</TableCell>
                </TableRow>
              ))}
              {!reports.length && <TableRow><TableCell colSpan={5} className="text-center">No legacy reports found.</TableCell></TableRow>}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
