import { NextResponse } from "next/server"
import { db } from "@/lib/firebase"
import { collection, addDoc, getDocs } from "firebase/firestore"
import { encrypt, decrypt } from "@/lib/encryption"

export async function POST(request: Request) {
  try {
    console.log("[v0] ========== POST /api/users ==========")
    console.log("[v0] Received POST request to /api/users")

    const { users } = await request.json()
    console.log("[v0] Number of users to add:", users.length)
    console.log("[v0] First user data:", JSON.stringify(users[0]))

    if (!Array.isArray(users) || users.length === 0) {
      return NextResponse.json({ error: "Invalid users data" }, { status: 400 })
    }

    const usersCollection = collection(db, "users")
    let successCount = 0

    for (const user of users) {
      if (!user.rank || !user.nric || !user.name || !user.pes) {
        console.error("[v0] Invalid user data:", user)
        continue
      }

      try {
        console.log("[v0] Encrypting user:", user.name)

        console.log("[v0] Encrypting rank:", user.rank)
        const encryptedRank = encrypt(user.rank)
        console.log("[v0] Rank encrypted successfully")

        console.log("[v0] Encrypting nric:", user.nric)
        const encryptedNric = encrypt(user.nric)
        console.log("[v0] NRIC encrypted successfully")

        console.log("[v0] Encrypting name:", user.name)
        const encryptedName = encrypt(user.name)
        console.log("[v0] Name encrypted successfully")

        console.log("[v0] Encrypting pes:", user.pes)
        const encryptedPes = encrypt(user.pes)
        console.log("[v0] PES encrypted successfully")

        const encryptedUser = {
          rank: encryptedRank,
          nric: encryptedNric,
          name: encryptedName,
          pes: encryptedPes,
          createdAt: new Date(),
        }
        console.log("[v0] All fields encrypted successfully")

        console.log("[v0] Adding to Firestore...")
        await addDoc(usersCollection, encryptedUser)
        successCount++
        console.log("[v0] Successfully added user to Firestore:", user.name)
      } catch (error) {
        console.error("[v0] ❌ Error adding user:", user.name)
        console.error("[v0] Error details:", error)
        console.error("[v0] Error message:", error instanceof Error ? error.message : "Unknown error")
        console.error("[v0] Error stack:", error instanceof Error ? error.stack : "No stack trace")

        return NextResponse.json(
          {
            error: error instanceof Error ? error.message : "Failed to add user",
            details: error instanceof Error ? error.stack : undefined,
          },
          { status: 500 },
        )
      }
    }

    console.log("[v0] ✅ Successfully added", successCount, "users")
    return NextResponse.json({ success: true, count: successCount })
  } catch (error) {
    console.error("[v0] ❌ Error in POST /api/users:", error)
    console.error("[v0] Error message:", error instanceof Error ? error.message : "Unknown error")
    console.error("[v0] Error stack:", error instanceof Error ? error.stack : "No stack trace")

    const errorMessage = error instanceof Error ? error.message : "Failed to add users"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}

export async function GET() {
  try {
    const usersCollection = collection(db, "users")
    const snapshot = await getDocs(usersCollection)

    const users = snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        rank: decrypt(data.rank),
        nric: decrypt(data.nric),
        name: decrypt(data.name),
        pes: decrypt(data.pes),
      }
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}
