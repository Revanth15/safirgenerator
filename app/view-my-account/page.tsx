// app/view-my-account/page.tsx
"use client"

import { useAuth } from "@/lib/AuthContext"
import { doc, updateDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, Save, User, Edit3 } from "lucide-react"

export default function ViewMyAccount() {
  const { user, comds, loading, refreshComds } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  // Form state
  const [fullName, setFullName] = useState("")
  const [rank, setRank] = useState("")
  const [phone, setPhone] = useState("")
  const [unit, setUnit] = useState("")

  // Load data when comds or user changes
  useEffect(() => {
    if (comds || user) {
      setFullName(comds?.displayName || user?.email?.split("@")[0] || "")
      setRank(comds?.rank || "")
      setPhone(comds?.phone || "")
      setUnit(comds?.unit || "")
    }
  }, [comds, user])

  const handleSave = async () => {
    if (!user) return
    setSaving(true)
    try {
      const ref = doc(db, "comds", user.uid)
      await updateDoc(ref, {
        displayName: fullName,
        rank,
        phone,
        unit,
      })
      await refreshComds()
      setFullName(fullName)
setRank(rank)
setPhone(phone)
setUnit(unit)

      setIsEditing(false)
      toast.success("Profile updated!")
    } catch (err) {
      toast.error("Failed to save profile.")
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Please log in to view your profile.
      </div>
    )
  }

  return (
    <div className="container max-w-2xl mx-auto p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <User className="h-5 w-5" />
            My Account
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* VIEW MODE */}
          {!isEditing ? (
            <>
              <div className="space-y-4">
                <ProfileField label="Full Name" value={fullName || "—"} />
                <ProfileField label="Rank" value={rank || "—"} />
                <ProfileField label="Phone" value={phone || "—"} />
                <ProfileField label="Unit" value={unit || "—"} />
                <ProfileField label="Email" value={user.email || "—"} />
                <ProfileField
                  label="Status"
                  value={comds?.status ? capitalize(comds.status) : "—"}
                />
              </div>

              <Button onClick={() => setIsEditing(true)} className="w-full">
                <Edit3 className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
            </>
          ) : (
            /* EDIT MODE */
            <>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. John Tan"
                  />
                </div>

                <div>
                  <Label htmlFor="rank">Rank</Label>
                  <Input
                    id="rank"
                    value={rank}
                    onChange={(e) => setRank(e.target.value)}
                    placeholder="e.g. CPT"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +65 9123 4567"
                  />
                </div>

                <div>
                  <Label htmlFor="unit">Unit</Label>
                  <Input
                    id="unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="e.g. 1 SIG"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {saving ? "Saving…" : "Save Changes"}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Helper components
function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <p className="text-lg font-medium">{value}</p>
    </div>
  )
}

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}