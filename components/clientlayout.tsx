// components/ClientLayout.tsx
"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { Navbar } from "@/components/ui/navbar";
import { Toaster } from "sonner";

const publicRoutes = ["/login", "/register", "/unauthorized"];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  const isPublicRoute = publicRoutes.includes(pathname);
  const showNavbar = !isPublicRoute && user && !loading;

  return (
    <>
      {showNavbar && <Navbar />}
      <main
        className={
          showNavbar
            ? "container mx-auto max-w-5xl p-4 pt-8"
            : "min-h-screen"
        }
      >
        {children}
      </main>
      <Toaster />
    </>
  );
}