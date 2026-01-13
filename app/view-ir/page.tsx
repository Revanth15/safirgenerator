"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function RedirectHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const unitId = searchParams.get("unitId");
  const reportId = searchParams.get("reportId");

  useEffect(() => {
    if (unitId && reportId) {
      router.push(`/incident-report?edit=true&unitId=${unitId}&reportId=${reportId}`);
    } else {
      router.push("/");
    }
  }, [unitId, reportId, router]);

  return null;
}

export default function ViewIRPage() {
  return (
    <Suspense fallback={null}>
      <RedirectHandler />
    </Suspense>
  );
}