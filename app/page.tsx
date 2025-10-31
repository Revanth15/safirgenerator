import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">IR Management System</h1>
          <p className="text-muted-foreground">Incident Report Management</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Ingest Users</CardTitle>
              <CardDescription>Upload servicemen data in bulk</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ingest-users">
                <Button className="w-full">Go to User Ingestion</Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Create IR</CardTitle>
              <CardDescription>Create new incident reports</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/create-ir">
                <Button className="w-full">Go to IR Creation</Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Manage Users</CardTitle>
              <CardDescription>View, edit, and delete users</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/manage-users">
                <Button className="w-full">Go to User Management</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}