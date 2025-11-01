import { NextRequest, NextResponse } from "next/server"
import { doc, deleteDoc, setDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { encrypt, hashValue } from "@/lib/encryption"

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const body = await request.json()
  const { rank, nric, name, pes, unit } = body

  if (!rank || !nric || !name || !pes || !unit) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  try {
    const unitPath = unit.trim()
    const newNricHash = hashValue(nric)

    const encrypted = {
      rank: encrypt(rank),
      nric: encrypt(nric),
      name: encrypt(name),
      pes: encrypt(pes),
      unit: encrypt(unit),
      updatedAt: new Date(),
    }

    const newDocRef = doc(db, "users", unitPath, "members", newNricHash)
    const oldDocRef = doc(db, "users", unitPath, "members", id)

    if (id !== newNricHash) {
      console.log(`[v1] NRIC changed — moving from ${id} → ${newNricHash}`)
      await setDoc(newDocRef, encrypted)
      await deleteDoc(oldDocRef)
    } else {
      await setDoc(newDocRef, encrypted, { merge: true })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("PUT error:", error)
    return NextResponse.json({ error: "Update failed" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const { searchParams } = new URL(request.url)
  const unit = searchParams.get("unit")

  if (!unit) {
    return NextResponse.json({ error: "Unit required for delete" }, { status: 400 })
  }

  try {
    await deleteDoc(doc(db, "users", unit.trim(), "members", id))
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}