"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export function useRequireAdmin() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/login");
        return;
      }

      const snap = await getDoc(doc(db, "comds", user.uid));
      const data = snap.data();

      if (
        !snap.exists() ||
        data?.role !== "admin" ||
        data?.status !== "approved" ||
        !data?.units?.includes("ITI")
      ) {
        router.push("/unauthorized");
        return;
      }

      setLoading(false);
    });

    return () => unsub();
  }, [router]);

  return { loading };
}
