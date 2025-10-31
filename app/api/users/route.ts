import { NextResponse } from "next/server"
import { db } from "@/lib/firebase"
import { collection, getDocs, setDoc, doc } from "firebase/firestore"
import { encrypt, decrypt, hashValue } from "@/lib/encryption"

const ALL_UNITS = "ALL"

export async function POST(request: Request) {
  try {
    console.log("[v1] POST /api/users")
    const { users } = await request.json()

    if (!Array.isArray(users) || users.length === 0) {
      return NextResponse.json({ error: "Invalid users data" }, { status: 400 })
    }

    let successCount = 0

    for (const user of users) {
      const { rank, nric, name, pes, unit } = user

      if (!rank || !nric || !name || !pes || !unit) {
        console.warn("[v1] Skipping invalid user:", user)
        continue
      }

      try {
        const encrypted = {
          rank: encrypt(rank),
          nric: encrypt(nric),
          name: encrypt(name),
          pes: encrypt(pes),
          unit: encrypt(unit),
          createdAt: new Date(),
        }

        const nricHash = hashValue(nric)
        const unitPath = unit.trim()

        // ✅ Save under /users/{unit}/members/{nricHash}
        await setDoc(doc(db, "users", unitPath, "members", nricHash), encrypted)
        successCount++
        console.log(`[v1] Added ${name} to ${unitPath}`)
      } catch (error) {
        console.error(`[v1] Failed to add ${name}:`, error)
      }
    }

    return NextResponse.json({ success: true, count: successCount })
  } catch (error) {
    console.error("[v1] POST error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to add users" },
      { status: 500 }
    )
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const unit = searchParams.get("unit")

  try {
    let users: any[] = []

    if (!unit || unit === ALL_UNITS) {
      const unitNames = ["ITI", "BMTC SCH 2", "BMTC SCH 3"]
      for (const unitName of unitNames) {
        const unitUsers = await fetchUsersInUnit(unitName)
        users.push(...unitUsers)
      }
    } else {
      users = await fetchUsersInUnit(unit.trim())
    }

    return NextResponse.json({ users })
  } catch (error) {
    console.error("GET users error:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

async function fetchUsersInUnit(unitName: string) {
  try {
    // ✅ Consistent with POST: /users/{unit}/members
    const unitCollection = collection(db, "users", unitName, "members")
    const snapshot = await getDocs(unitCollection)

    return snapshot.docs.map((doc) => {
      const d = doc.data()
      return {
        id: doc.id,
        rank: decrypt(d.rank),
        nric: decrypt(d.nric),
        name: decrypt(d.name),
        pes: decrypt(d.pes),
        unit: decrypt(d.unit),
      }
    })
  } catch (error) {
    console.warn(`Failed to fetch from unit ${unitName}:`, error)
    return []
  }
}
