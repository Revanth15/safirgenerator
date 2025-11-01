"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  updateDoc,
  deleteDoc,
  doc,
  orderBy,
} from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { Comds } from "@/lib/interfaces";

export default function AdminDashboardPage() {
  const { loading } = useRequireAdmin();
  const [users, setUsers] = useState<Comds[]>([]);
  const [loadingAction, setLoadingAction] = useState(false);

  const fetchUsers = async () => {
    try {
      const q = query(collection(db, "comds"), orderBy("requestedAt", "desc"));
      const snap = await getDocs(q);
      const data: Comds[] = snap.docs.map((d) => ({
        id: d.id,
        name: d.data().name,
        email: d.data().email,
        units: d.data().units || [],
        role: d.data().role || "PC",
        status: d.data().status || "none",
        requestedAt: d.data().requestedAt?.toDate?.(),
        approvedAt: d.data().approvedAt?.toDate?.(),
      }));
      setUsers(data);
    } catch (err) {
      console.error(err)
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
          ? err
          : "Failed to fetch users"
      toast.error(message)
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleApprove = async (id: string) => {
    setLoadingAction(true);
    try {
      await updateDoc(doc(db, "comds", id), {
        status: "approved",
        approvedAt: new Date(),
      });
      toast.success("User approved");
      fetchUsers();
    } finally {
      setLoadingAction(false);
    }
  };

  const handleReject = async (id: string) => {
    setLoadingAction(true);
    try {
      await updateDoc(doc(db, "comds", id), { status: "rejected" });
      toast.error("User rejected");
      fetchUsers();
    } finally {
      setLoadingAction(false);
    }
  };

  const handlePromote = async (id: string) => {
    setLoadingAction(true);
    try {
      await updateDoc(doc(db, "comds", id), { role: "admin" });
      toast.success("User promoted to admin");
      fetchUsers();
    } finally {
      setLoadingAction(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    setLoadingAction(true);
    try {
      await deleteDoc(doc(db, "comds", id));
      toast.success("User deleted");
      fetchUsers();
    } finally {
      setLoadingAction(false);
    }
  };

  if (loading) return <p className="p-8 text-center">Loading...</p>;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">User Management Dashboard</h1>
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full table-auto border-collapse">
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-2 text-left">Name</th>
              <th className="px-4 py-2 text-left">Email</th>
              <th className="px-4 py-2 text-left">Units</th>
              <th className="px-4 py-2 text-left">Role</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Requested At</th>
              <th className="px-4 py-2 text-left">Approved At</th>
              <th className="px-4 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center p-4 text-muted-foreground">
                  No users found
                </td>
              </tr>
            )}
            {users.map((user) => (
              <tr key={user.id} className="border-t hover:bg-muted/10">
                <td className="px-4 py-2">{user.name}</td>
                <td className="px-4 py-2">{user.email}</td>
                <td className="px-4 py-2">{user.units.join(", ") || "-"}</td>
                <td className="px-4 py-2">{user.role}</td>
                <td className="px-4 py-2">{user.status}</td>
                <td className="px-4 py-2">
                  {user.requestedAt ? user.requestedAt.toLocaleString() : "-"}
                </td>
                <td className="px-4 py-2">
                  {user.approvedAt ? user.approvedAt.toLocaleString() : "-"}
                </td>
                <td className="px-4 py-2 space-x-1 flex flex-wrap">
                  {user.status !== "approved" && (
                    <Button
                      size="sm"
                      onClick={() => handleApprove(user.id)}
                      disabled={loadingAction}
                    >
                      Approve
                    </Button>
                  )}
                  {user.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleReject(user.id)}
                      disabled={loadingAction}
                    >
                      Reject
                    </Button>
                  )}
                  {user.role !== "admin" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handlePromote(user.id)}
                      disabled={loadingAction}
                    >
                      Promote
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(user.id)}
                    disabled={loadingAction}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
