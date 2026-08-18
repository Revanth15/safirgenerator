// components/ClientLayout.tsx
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Navbar from "@/components/Navbar"
import { Toaster } from "sonner";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

const publicRoutes = ["/login", "/register", "/request-access", "/unauthorized"];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, comds, loading } = useAuth();

  const isPublicRoute = publicRoutes.includes(pathname);
  const hasItiAccess = Boolean(
    user && comds?.status === "approved" && comds.units.includes("ITI"),
  );
  const showNavbar = !isPublicRoute && hasItiAccess && !loading;

  useEffect(() => {
    if (loading || isPublicRoute) return;
    if (!user) router.replace("/login");
    else if (!hasItiAccess) router.replace("/unauthorized");
  }, [hasItiAccess, isPublicRoute, loading, router, user]);

  if (!isPublicRoute && (loading || !hasItiAccess)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <Toaster />
      </div>
    );
  }

  return (
    <>
      {showNavbar && <Navbar />}
      <main
        className={
          showNavbar
            ? "container mx-auto max-w-7xl p-4 pt-8"
            : "min-h-screen"
        }
      >
        {children}
      </main>
      <Toaster />
    </>
  );
}
