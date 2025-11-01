"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { doc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { AVAILABLE_UNITS } from "@/lib/units";
import { MultiSelect } from "@/components/multi-select";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function RequestAccessPage() {
  const router = useRouter();
  const { user, comds, refreshComds } = useAuth();

  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Redirect if approved
    if (comds?.status === "approved") {
      router.push("/");
    }

    if (comds?.status === "rejected") {
      setSelectedUnits(comds.units || []);
    }
  }, [comds, router]);

  if (!user) return null;

  const handleSubmit = async () => {
    if (selectedUnits.length === 0) {
      return toast.error("Please select at least one unit");
    }

    setLoading(true);
    try {
      const ref = doc(db, "comds", user.uid);
      const payload = {
        units: selectedUnits,
        status: "pending",
        requestedAt: new Date(),
      };

      // If document exists, update; else create
      if (comds) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          name: user.displayName,
          email: user.email,
        });
      }

      toast.success("Access request submitted");
      await refreshComds();
    } catch (err) {
      console.error(err)
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
          ? err
          : "Failed to submit request!"
      toast.error(message)
    } finally {
      setLoading(false);
    }
  };

  const unitOptions = AVAILABLE_UNITS.map((unit) => ({
    label: unit,
    value: unit,
  }));

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">
            {comds?.status === "pending"
              ? "Request Pending"
              : comds?.status === "rejected"
              ? "Request Rejected"
              : "Request Access"}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {comds?.status === "pending" && (
            <p className="text-muted-foreground">
              Your access request has been submitted and is pending approval.
            </p>
          )}

          {comds?.status === "rejected" && (
            <div className="space-y-2">
              <p className="text-destructive font-medium">
                Your previous request was rejected.
              </p>
              <p className="text-muted-foreground text-sm">
                You can modify your selected units and resubmit.
              </p>
            </div>
          )}

          {comds?.status !== "pending" && (
            <>
              <MultiSelect
                options={unitOptions}
                onValueChange={setSelectedUnits}
                className="mt-2 w-full"
                defaultValue={selectedUnits}
                placeholder="Select Unit(s)"
                variant="inverted"
                animation={2}
                maxCount={99}
              />

              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full mt-4"
              >
                {loading
                  ? "Submitting..."
                  : comds?.status === "rejected"
                  ? "Resubmit Request"
                  : "Submit Request"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
