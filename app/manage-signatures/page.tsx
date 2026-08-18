"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Edit, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { loadSignatures, saveSignatures, Signature } from "@/lib/signatures"
import { useAuth } from "@/lib/AuthContext"

const EMPTY_FORM = { name: "", content: "" }

export default function ManageSignaturesPage() {
  const { user, loading: authLoading } = useAuth()
  const [signatures, setSignatures] = useState<Signature[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSignature, setEditingSignature] = useState<Signature | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setLoading(false)
      return
    }

    let cancelled = false
    loadSignatures(user.uid)
      .then((savedSignatures) => {
        if (!cancelled) setSignatures(savedSignatures)
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load signatures from Firebase")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [authLoading, user])

  const openCreate = () => {
    setEditingSignature(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (signature: Signature) => {
    setEditingSignature(signature)
    setForm({ name: signature.name, content: signature.content })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim() || !form.content.trim()) {
      toast.error("Enter a signature name and signature text")
      return
    }
    if (!user) {
      toast.error("Sign in before saving a signature")
      return
    }

    setSaving(true)
    const savedSignature: Signature = {
      id: editingSignature?.id ?? crypto.randomUUID(),
      name: form.name.trim(),
      content: form.content.trim(),
    }
    const updatedSignatures = editingSignature
      ? signatures.map((signature) =>
          signature.id === editingSignature.id ? savedSignature : signature
        )
      : [...signatures, savedSignature]

    try {
      await saveSignatures(user.uid, updatedSignatures)
      setSignatures(updatedSignatures)
      toast.success(editingSignature ? "Signature updated" : "Signature created")
      setDialogOpen(false)
    } catch {
      toast.error("Failed to save signature to Firebase")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (signature: Signature) => {
    if (!confirm(`Delete the signature “${signature.name}”?`)) return
    if (!user) {
      toast.error("Sign in before deleting a signature")
      return
    }

    const updatedSignatures = signatures.filter((item) => item.id !== signature.id)
    try {
      await saveSignatures(user.uid, updatedSignatures)
      setSignatures(updatedSignatures)
      toast.success("Signature deleted")
    } catch {
      toast.error("Failed to delete signature from Firebase")
    }
  }

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Manage Signatures</h1>
              <p className="text-muted-foreground">Create reusable signatures for incident reports</p>
            </div>
          </div>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Add Signature</Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Saved Signatures</CardTitle>
            <CardDescription>{signatures.length} signature{signatures.length === 1 ? "" : "s"}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="py-8 text-center text-muted-foreground">Loading...</p>
            ) : signatures.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No signatures yet. Add your first signature.</p>
            ) : (
              <div className="space-y-3">
                {signatures.map((signature) => (
                  <div key={signature.id} className="flex items-start justify-between gap-4 rounded-lg border p-4">
                    <div className="min-w-0">
                      <h2 className="font-semibold">{signature.name}</h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{signature.content}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(signature)} aria-label={`Edit ${signature.name}`}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(signature)} aria-label={`Delete ${signature.name}`}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingSignature ? "Edit Signature" : "Add Signature"}</DialogTitle>
              <DialogDescription>Give the signature a short name, then enter the exact text to insert into reports.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="signature-name">Signature Name</Label>
                <Input
                  id="signature-name"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Javen Tan"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signature-content">Signature Text</Label>
                <Textarea
                  id="signature-content"
                  value={form.content}
                  onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
                  placeholder={"2LT JAVEN TAN,\nMobile PC, OPFOR.\nHP NO: 12341234"}
                  rows={6}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save Signature"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
