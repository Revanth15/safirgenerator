// components/ManageIRForm.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ManageIRForm() {
  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Manage Incident Report</h1>
      <form className="space-y-4">
        <div>
          <Label>Incident No</Label>
          <Input placeholder="e.g. IR-2025-001" />
        </div>
        <div>
          <Label>Serviceman</Label>
          <Input placeholder="e.g. CPL JOHN TAN" />
        </div>
        <div>
          <Label>Description</Label>
          <Input placeholder="Brief description..." />
        </div>
        <Button type="submit" className="w-full">
          Save Changes
        </Button>
      </form>
    </div>
  );
}