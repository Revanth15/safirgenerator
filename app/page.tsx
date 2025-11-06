// app/page.tsx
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
import Navbar from "@/components/Navbar"

export default function HomePage() {
  useRequireApprovedComd();

  return (
    <div className="flex flex-col items-center py-12">
      <div className="w-full max-w-2xl grid lg:grid-cols-3 gap-6">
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