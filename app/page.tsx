"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useRequireApprovedComd } from "@/hooks/useRequireApprovedComd";
import { useAuth } from "@/lib/AuthContext";

export default function HomePage() {
  const { user, signOut, loading } = useAuth();
  useRequireApprovedComd();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4">
      {/* Header */}
      <div className="w-full max-w-2xl space-y-6 text-center">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">
              IR Management System
            </h1>
            <p className="text-muted-foreground">Incident Report Management</p>
          </div>
          {!loading && user && (
            <Button onClick={signOut} variant="destructive">
              Sign Out
            </Button>
          )}
        </div>
      </div>

      {/* Cards */}
      <div className="w-full max-w-2xl mt-8 grid lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Ingest Users</CardTitle>
            <CardDescription>Upload servicemen data in bulk</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/ingest-users">
              <Button className="w-full">Go to User Ingestion</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Create IR</CardTitle>
            <CardDescription>Create new incident reports</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/create-ir">
              <Button className="w-full">Go to IR Creation</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manage Users</CardTitle>
            <CardDescription>View, edit, and delete users</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/manage-users">
              <Button className="w-full">Go to User Management</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
