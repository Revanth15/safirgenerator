"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { User } from "@/lib/interfaces";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function PersonnelPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authenticatedFetch("/api/users")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to load personnel");
        setUsers(data.users || []);
      })
      .catch((error) => toast.error(error.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>ITI Personnel</CardTitle>
        <p className="text-sm text-muted-foreground">
          Read-only data from Google Sheets. Make personnel changes in the source sheet.
        </p>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
        ) : (
          <Table>
            <TableHeader><TableRow>
              <TableHead>NRIC</TableHead><TableHead>Rank</TableHead>
              <TableHead>Name</TableHead><TableHead>PES</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {users.map((person) => (
                <TableRow key={person.id}>
                  <TableCell>{person.nric}</TableCell><TableCell>{person.rank}</TableCell>
                  <TableCell>{person.name}</TableCell><TableCell>{person.pes}</TableCell>
                </TableRow>
              ))}
              {!users.length && <TableRow><TableCell colSpan={4} className="text-center">No personnel found.</TableCell></TableRow>}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
