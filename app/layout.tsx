// app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/AuthContext";
import { Toaster } from "sonner";
import { Navbar } from "@/components/ui/navbar";

export const metadata: Metadata = {
  title: "SAF IR Generator",
  description: "Created to help you!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-muted/30">
        <AuthProvider>
          <Navbar />
          <main className="container mx-auto max-w-5xl p-4 pt-8">
            {children}
          </main>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}