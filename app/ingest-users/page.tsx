"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { AVAILABLE_UNITS } from "@/lib/units";

export default function IngestUsersPage() {
  const searchParams = useSearchParams();
  const injectedUnit = searchParams.get("unit");
  const [input, setInput] = useState("");
  const [unit, setUnit] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (injectedUnit && !unit) {
      setUnit(injectedUnit);
    }
  }, [injectedUnit, unit]);

  const handleSubmit = async () => {
    if (!input.trim()) {
      toast.error("Please enter user data");
      return;
    }

    if (!unit) {
      toast.error("Please select a unit");
      return;
    }

    setLoading(true);

    try {
      const lines = input.trim().split("\n");
      const users = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split(",").map((p) => p.trim());

        if (parts.length === 4) {
          const user = {
            rank: parts[0],
            nric: parts[1],
            name: parts[2],
            pes: parts[3],
            unit,
          };
          users.push(user);
        } else {
          console.warn("Invalid line format:", line);
        }
      }

      if (users.length === 0) {
        toast.error("No valid users found. Format: RANK, NRIC, NAME, PES");
        setLoading(false);
        return;
      }

      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ users }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Successfully added ${data.count} user(s) to ${unit}`);
        setInput("");
        setUnit(""); // Reset unit selection
      } else {
        let errorMessage = data.error || "Failed to add users";
        if (errorMessage.includes("ENCRYPTION_KEY")) {
          errorMessage =
            "Encryption key not configured. Please add the ENCRYPTION_KEY environment variable (64-character hex string).";
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to add users. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Ingest Users</h1>
            <p className="text-muted-foreground">
              Upload servicemen data in bulk (encrypted storage)
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Bulk User Upload</CardTitle>
            <CardDescription>
              Enter user data with one user per line in the format: RANK, NRIC,
              NAME, PES
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Unit</label>
              <Select value={unit} onValueChange={setUnit} disabled={loading}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a unit..." />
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

            <div className="space-y-2">
              <label className="text-sm font-medium">User Data</label>
              <Textarea
                placeholder="CPL, T1234567H, JOHN TAN, PES B1&#10;PTE, T2345678J, ADAM LEE, PES C2"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={12}
                className="font-mono text-sm"
                disabled={loading}
              />
            </div>

            <div className="bg-muted p-4 rounded-lg space-y-2">
              <p className="text-sm font-medium">Format Example:</p>
              <code className="text-xs block">
                CPL, T1234567H, JOHN TAN, PES B1
              </code>
              <code className="text-xs block">
                PTE, T2345678J, ADAM LEE, PES C2
              </code>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={loading || !unit}
              className="w-full"
            >
              {loading ? "Uploading..." : "Upload Users"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
