import { doc, getDoc, setDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"

export interface Signature {
  id: string
  name: string
  content: string
}

const SIGNATURES_STORAGE_KEY = "safirgenerator-signatures"

function isSignature(signature: unknown): signature is Signature {
  if (!signature || typeof signature !== "object") return false
  const value = signature as Record<string, unknown>
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.content === "string"
  )
}

function loadLegacyLocalSignatures(): Signature[] {
  if (typeof window === "undefined") return []

  try {
    const storedValue = window.localStorage.getItem(SIGNATURES_STORAGE_KEY)
    if (!storedValue) return []

    const signatures = JSON.parse(storedValue)
    if (!Array.isArray(signatures)) return []

    return signatures.filter(isSignature)
  } catch {
    return []
  }
}

export async function loadSignatures(userId: string): Promise<Signature[]> {
  const accountSnapshot = await getDoc(doc(db, "comds", userId))
  const storedSignatures = accountSnapshot.data()?.signatures
  const signatures = Array.isArray(storedSignatures)
    ? storedSignatures.filter(isSignature)
    : []

  if (signatures.length > 0) return signatures

  const legacySignatures = loadLegacyLocalSignatures()
  if (legacySignatures.length > 0) {
    await saveSignatures(userId, legacySignatures)
    window.localStorage.removeItem(SIGNATURES_STORAGE_KEY)
  }

  return legacySignatures
}

export async function saveSignatures(userId: string, signatures: Signature[]) {
  await setDoc(doc(db, "comds", userId), { signatures }, { merge: true })
}
