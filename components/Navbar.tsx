// components/Navbar.tsx
"use client"

import * as React from "react"
import Link from "next/link"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import { useAuth } from "@/lib/AuthContext"
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Comds } from "@/lib/interfaces"

export default function Navbar() {
  const { user, signOut, loading, comds} = useAuth()
  const getStatusBadge = (status?: string | null) => {
  if (!status) return null

  const lower = status.toLowerCase()
  const colour =
    lower === "approved"
      ? "text-green-600 bg-green-100"
      : lower === "pending"
      ? "text-amber-600 bg-amber-100"
      : lower === "denied"
      ? "text-red-600 bg-red-100"
      : "text-muted-foreground"

  const label =
    lower === "approved"
      ? "Approved"
      : lower === "pending"
      ? "Pending"
      : lower === "denied"
      ? "Denied"
      : status

  return (
    <span
      className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${colour}`}
    >
      {label}
    </span>
  )
}

  return (
    <header className="border-b bg-background">
      <div className="flex h-16 items-center justify between w-full px-4 md:px-6">
        <Link href="/" className="flex items-center font-bold text-xl">
          SAFIRGENERATOR
        </Link>

        <nav className="hidden md:flex flex-1 justify-center">
  <NavigationMenu>
    <NavigationMenuList>
      {/* Users Dropdown */}
      <NavigationMenuItem>
        <NavigationMenuTrigger>Users</NavigationMenuTrigger>
        <NavigationMenuContent>
          <ul className="grid w-[180px] gap-3 p-4">
            <ListItem href="/ingest-users" title="Ingest Users">
              Upload servicemen data in bulk
            </ListItem>
            <ListItem href="/manage-users" title="Manage Users">
              View, edit, and delete users
            </ListItem>
          </ul>
        </NavigationMenuContent>
      </NavigationMenuItem>

      {/* Reports Dropdown */}
      <NavigationMenuItem>
        <NavigationMenuTrigger>Reports</NavigationMenuTrigger>
        <NavigationMenuContent>
          <ul className="grid w-[220px] gap-3 p-4">
            <ListItem href="/incident-report" title="Create IR">
              Generate a new incident report
            </ListItem>
            <ListItem href="/manage-ir" title="Manage IR">
              View, edit, and delete existing IRs
            </ListItem>
          </ul>
        </NavigationMenuContent>
      </NavigationMenuItem>

      {/* Signatures Dropdown */}
      <NavigationMenuItem>
        <NavigationMenuTrigger>Signatures</NavigationMenuTrigger>
        <NavigationMenuContent>
          <ul className="grid w-[220px] gap-3 p-4">
            <ListItem href="/manage-signatures" title="Manage Signatures">
              Create, edit, and delete report signatures
            </ListItem>
          </ul>
        </NavigationMenuContent>
      </NavigationMenuItem>
    </NavigationMenuList>
  </NavigationMenu>
</nav>

             <div className="ml-auto">
         {!loading && user ? (
           <DropdownMenu>
             <DropdownMenuTrigger asChild>
               <Button variant="ghost" size="sm" className="hidden md:flex items-center gap-2">
  <span className="font-medium">
    Welcome, {user?.displayName || user?.email?.split("@")[0] || "User"}
  </span>

  {/* SHOW STATUS */}
  {comds?.status && (comds.status as string) !== "none" && (
    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
      comds.status === "approved" ? "text-green-600 bg-green-100" :
      comds.status === "pending" ? "text-amber-600 bg-amber-100" :
      comds.status === "rejected" ? "text-red-600 bg-red-100" :
      comds.status === "new" ? "text-blue-600 bg-blue-100" :
      "text-muted-foreground"
    }`}>
      {comds.status.charAt(0).toUpperCase() + comds.status.slice(1)}
    </span>
  )}

  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-4 w-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
</Button>
             </DropdownMenuTrigger>
             <DropdownMenuContent align="end" className="w-48">
               <DropdownMenuItem asChild>
                 <Link href="/view-my-account" className="flex items-center gap-2">
                   <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                   </svg>
                   View My Account
                 </Link>
               </DropdownMenuItem>
               <DropdownMenuItem asChild>
  <Link href="/status" className="flex items-center gap-2">
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
    View Status
  </Link>
</DropdownMenuItem>
            
               <DropdownMenuItem
                 className="text-destructive"
                 onSelect={(e) => {
                   e.preventDefault()
                   signOut()
                 }}
               >
                 <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                 </svg>
                 Sign Out
               </DropdownMenuItem>
             </DropdownMenuContent>
           </DropdownMenu>
         ) : (
           <Button asChild size="sm">
             <Link href="/login">Sign In</Link>
           </Button>
         )}

         {/* Mobile Menu */}
         {user && !loading && (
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
                 <Link href="/incident-report">Create IR</Link>
               </DropdownMenuItem>
               <DropdownMenuItem asChild>
                 <Link href="/manage-ir">Manage IR</Link>
               </DropdownMenuItem>
               <DropdownMenuItem asChild>
                 <Link href="/manage-users">Manage Users</Link>
               </DropdownMenuItem>
               <DropdownMenuItem asChild>
                 <Link href="/manage-signatures">Manage Signatures</Link>
               </DropdownMenuItem>
               <DropdownMenuItem
                 className="text-destructive"
                 onSelect={(e) => {
                   e.preventDefault()
                   signOut()
                 }}
               >
                 Sign Out
               </DropdownMenuItem>
             </DropdownMenuContent>
           </DropdownMenu>
         )}
       </div>  {/* ←←←← THIS IS THE MISSING CLOSING TAG */}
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
                  <Link href="/incident-report">Create IR</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/manage-ir">Manage IR</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/manage-users">Manage Users</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/manage-signatures">Manage Signatures</Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive"
                  onSelect={(e) => {
                    e.preventDefault()
                    signOut()
                  }}
                >
                  Sign Out
            

                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu> 
           
      
        </div>
    </header>
  )
}

const ListItem = React.forwardRef<
  React.ElementRef<"a">,
  React.ComponentPropsWithoutRef<"a"> & { title: string }
>(({ className, title, children, ...props }, ref) => (
  <li>
    <NavigationMenuLink asChild>
      <a
        ref={ref}
        className={`block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground ${className}`}
        {...props}
      >
        <div className="text-sm font-medium leading-none">{title}</div>
        <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
          {children}
        </p>
      </a>
    </NavigationMenuLink>
  </li>
))
ListItem.displayName = "ListItem"

// ——— PUT THIS AT THE VERY BOTTOM OF Navbar.tsx (after ListItem) ———
function StatusBadge({ user }: { user: Comds }) {
  // PRINT EVERYTHING
  console.log("USER OBJECT (full):", user)

  // Try common places
  const raw =
    (user as Comds).status ??
    user?.status 
    null

  console.log("[StatusBadge] raw →", raw)

  if (!raw) {
    return <span className="ml-2 text-xs text-red-600 font-bold">NO STATUS</span>
  }

  const status = String(raw).toLowerCase().trim()
  const config = {
    approved: { label: "Approved", color: "text-green-600 bg-green-100" },
    pending:  { label: "Pending",  color: "text-amber-600 bg-amber-100" },
    denied:   { label: "Denied",   color: "text-red-600 bg-red-100" },
  } as const

  const { label, color } = config[status as keyof typeof config] ?? {
    label: raw,
    color: "text-muted-foreground",
  }

  return (
    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>
      {label}
    </span>
  )
}
