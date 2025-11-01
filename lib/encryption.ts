import crypto from "crypto"

const ALGORITHM = "aes-256-cbc"
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || ""

function isValidHex(str: string): boolean {
  return /^[0-9a-fA-F]+$/.test(str)
}

if (!ENCRYPTION_KEY) {
  const errorMsg = `
╔════════════════════════════════════════════════════════════════╗
║  ENCRYPTION_KEY NOT SET                                        ║
╠════════════════════════════════════════════════════════════════╣
║  The ENCRYPTION_KEY environment variable is required.          ║
║                                                                ║
║  To fix this:                                                  ║
║  1. Generate a key by running:                                 ║
║     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
║                                                                ║
║  2. Add it to your environment variables in v0:                ║
║     - Click the Gear icon (⚙️) in the top right               ║
║     - Select "Environment Variables"                           ║
║     - Add: ENCRYPTION_KEY = <your generated key>               ║
╚════════════════════════════════════════════════════════════════╝
  `
  console.error(errorMsg)
  throw new Error("ENCRYPTION_KEY environment variable is not set")
}

if (ENCRYPTION_KEY.length !== 64) {
  throw new Error(
    `ENCRYPTION_KEY must be a 64-character hex string (32 bytes). Current length: ${ENCRYPTION_KEY.length}`,
  )
}

if (!isValidHex(ENCRYPTION_KEY)) {
  throw new Error("ENCRYPTION_KEY must contain only hexadecimal characters (0-9, a-f, A-F)")
}

let encryptionKeyBuffer: Buffer
try {
  encryptionKeyBuffer = Buffer.from(ENCRYPTION_KEY, "hex")
} catch (error) {
  console.error("[v0] Failed to create encryption key buffer:", error)
  throw new Error(`Failed to parse ENCRYPTION_KEY as hex: ${error instanceof Error ? error.message : "Unknown error"}`)
}

export function encrypt(text: string): string {
  try {
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv(ALGORITHM, encryptionKeyBuffer, iv)

    let encrypted = cipher.update(text, "utf8", "hex")
    encrypted += cipher.final("hex")

    return iv.toString("hex") + ":" + encrypted
  } catch (error) {
    console.error("[v0] Encryption error:", error)
    throw new Error(`Failed to encrypt: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export function decrypt(text: string): string {
  try {
    const parts = text.split(":")
    if (parts.length !== 2) {
      throw new Error("Invalid encrypted text format")
    }

    const iv = Buffer.from(parts[0], "hex")
    const encryptedText = parts[1]

    const decipher = crypto.createDecipheriv(ALGORITHM, encryptionKeyBuffer, iv)
    let decrypted = decipher.update(encryptedText, "hex", "utf8")
    decrypted += decipher.final("utf8")

    return decrypted
  } catch (error) {
    console.error("[v0] Decryption error:", error)
    throw new Error(`Failed to decrypt: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export function generateEncryptionKey(): string {
  return crypto.randomBytes(32).toString("hex")
}


const HASH_ALGORITHM = "sha256";
const HASH_KEY = Buffer.from(ENCRYPTION_KEY, "hex");

export function hashValue(nric: string): string {
  const hmac = crypto.createHmac(HASH_ALGORITHM, HASH_KEY);
  hmac.update(nric.trim().toUpperCase());     
  return hmac.digest("hex");               
}