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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft, Edit, Trash2 } from "lucide-react";
import {
  ALL_UNITS,
  AVAILABLE_UNITS,
  AVAILABLE_UNITS_WITH_ALL,
} from "@/lib/units";

interface User {
  id: string;
  rank: string;
  nric: string;
  name: string;
  pes: string;
  unit: string;
}

export default function ManageUsersPage() {
  const [selectedUnit, setSelectedUnit] = useState<string>("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  const [editUser, setEditUser] = useState<User | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [form, setForm] = useState({
    rank: "",
    nric: "",
    name: "",
    pes: "",
    unit: "",
  });

  const fetchUsers = async (unit: string) => {
    setLoading(true);
    try {
      const url =
        unit === ALL_UNITS
          ? "/api/users"
          : `/api/users?unit=${encodeURIComponent(unit)}`;

      const res = await fetch(url);
      const data = await res.json();

      if (res.ok) {
        setUsers(data.users ?? []);
      } else {
        toast.error(data.error || "Failed to fetch users");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedUnit) {
      fetchUsers(selectedUnit);
    }
  }, [selectedUnit]);

  const openEdit = (user: User) => {
    setEditUser(user);
    setForm({
      rank: user.rank,
      nric: user.nric,
      name: user.name,
      pes: user.pes,
      unit: user.unit,
    });
    setIsEditOpen(true);
  };

  const handleSave = async () => {
    if (!editUser) return;

    try {
      const res = await fetch(`/api/users/${editUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        toast.success("User updated");
        setIsEditOpen(false);
        fetchUsers(selectedUnit);
      } else {
        const data = await res.json();
        toast.error(data.error || "Update failed");
      }
    } catch {
      toast.error("Update failed");
    }
  };

  const handleDelete = async (id: string, unit: string) => {
    if (!confirm("Delete this user?")) return;

    try {
      const res = await fetch(
        `/api/users/${id}?unit=${encodeURIComponent(unit)}`,
        {
          method: "DELETE",
        }
      );
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
                <Link href="/">
                <Button variant="ghost" size="icon">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                </Link>
                <div>
                <h1 className="text-3xl font-bold tracking-tight">Manage Users</h1>
                <p className="text-muted-foreground">View, edit, and delete servicemen</p>
                </div>
            </div>

            <Link
                href={
                selectedUnit
                    ? `/ingest-users?unit=${encodeURIComponent(selectedUnit)}`
                    : "/ingest-users"
                }
            >
                <Button>Ingest Users</Button>
            </Link>
            </div>

        {/* Unit selector */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Filter by Unit</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedUnit} onValueChange={setSelectedUnit}>
              <SelectTrigger className="w-[260px]">
                <SelectValue placeholder="Select Unit" />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_UNITS_WITH_ALL.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u === ALL_UNITS ? "All Units" : u}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Users table */}
        <Card>
          <CardHeader>
            <CardTitle>All Users</CardTitle>
            <CardDescription>
              {users.length} user{users.length !== 1 ? "s" : ""} (
              {selectedUnit === ALL_UNITS ? "all units" : selectedUnit})
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center py-8 text-muted-foreground">
                Loading...
              </p>
            ) : users.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No users found for the selected unit.
              </p>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>NRIC</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>PES</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">
                          {user.rank}
                        </TableCell>
                        <TableCell>{user.nric}</TableCell>
                        <TableCell>{user.name}</TableCell>
                        <TableCell>{user.pes}</TableCell>
                        <TableCell>{user.unit}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEdit(user)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(user.id, user.unit)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>Update the fields below.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {["rank", "nric", "name", "pes"].map((field) => (
                <div key={field} className="space-y-2">
                  <Label className="capitalize">{field}</Label>
                  <Input
                    value={form[field as keyof typeof form] as string}
                    onChange={(e) =>
                      setForm({ ...form, [field]: e.target.value })
                    }
                  />
                </div>
              ))}

              <div className="space-y-2">
                <Label>Unit</Label>
                <Select
                  value={form.unit}
                  onValueChange={(v) => setForm({ ...form, unit: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AVAILABLE_UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
