// components/ui/navbar.tsx
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/AuthContext";
import { Menu } from "lucide-react";

export function Navbar() {
  const { user, signOut, loading } = useAuth();

  return (
    <header className="border-b bg-background">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center font-bold text-xl">
          SAFIRGENERATOR
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-6">
          <Button variant="ghost" asChild>
            <Link href="/ingest-users">Ingest Users</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/create-ir">Create IR</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/manage-users">Manage Users</Link>
          </Button>
        </nav>

        {/* Auth / Mobile Menu */}
        <div className="flex items-center gap-2">
          {!loading && user ? (
            <>
              {/* Desktop Sign Out */}
              <Button
                variant="destructive"
                size="sm"
                onClick={signOut}
                className="hidden md:inline-flex"
              >
                Sign Out
              </Button>

              {/* Mobile Hamburger */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild className="md:hidden">
                  <Button variant="ghost" size="icon">
                    <Menu className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link href="/ingest-users">Ingest Users</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/create-ir">Create IR</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/manage-users">Manage Users</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive"
                    onSelect={(e) => {
                      e.preventDefault();
                      signOut();
                    }}
                  >
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}