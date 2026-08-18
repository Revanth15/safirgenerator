"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function RedirectHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reportId = searchParams.get("reportId");

  useEffect(() => {
    if (reportId) {
      router.push(`/incident-report?edit=true&reportId=${reportId}`);
    } else {
      router.push("/");
    }
  }, [reportId, router]);

  return null;
}

export default function ViewIRPage() {
  return (
    <Suspense fallback={null}>
      <RedirectHandler />
    </Suspense>
  );
}
