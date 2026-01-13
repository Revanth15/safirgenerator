import crypto from "crypto"
import { User } from "./interfaces"
import { EditLog, FormData } from "../types/form-data"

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

export function encrypt(text: string | undefined | null): string {
  if (text === undefined || text === null) {
    return ""
  }
  
  if (text.trim() === "") {
    return ""
  }
  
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

export function decrypt(text: string | undefined | null): string {
  if (!text || text.trim() === "") {
    return ""
  }
  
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
    // Return empty string instead of throwing to prevent cascade failures
    return ""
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

export function encryptUser(user: User): User {
  const encryptedUser: User = {
    id: encrypt(user.id),
    rank: encrypt(user.rank),
    nric: encrypt(user.nric),
    name: encrypt(user.name),
    pes: encrypt(user.pes),
    unit: encrypt(user.unit)
  }

  return encryptedUser
}

export function decryptUser(user: User): User {
  const decryptedUser: User = {
    id: decrypt(user.id),
    rank: decrypt(user.rank),
    nric: decrypt(user.nric),
    name: decrypt(user.name),
    pes: decrypt(user.pes),
    unit: decrypt(user.unit)
  }

  return decryptedUser
}

export function encryptFormData(formData: FormData): FormData {
  const encrypted: FormData = {
    // ---- identifiers / numbers ----
    id: formData.id,
    incidentNo: formData.incidentNo,

    // ---- encrypted strings ----
    unitName: encrypt(formData.unitName),
    irCreatedByUnit: encrypt(formData.irCreatedByUnit),
    type: encrypt(formData.type),
    serviceman: encrypt(formData.serviceman),
    time: encrypt(formData.time),
    location: encrypt(formData.location),
    description: encrypt(formData.description),
    updates: encrypt(formData.updates),
    followUpAction: encrypt(formData.followUpAction),
    followUpActionOther: encrypt(formData.followUpActionOther),
    nokInformed: encrypt(formData.nokInformed),
    hhqGsoc: encrypt(formData.hhqGsoc),
    itiDoo: encrypt(formData.itiDoo),
    whatsapp9Doo: encrypt(formData.whatsapp9Doo),
    call9DivDoo: encrypt(formData.call9DivDoo),
    gsocVerbal: encrypt(formData.gsocVerbal),
    esisReport: encrypt(formData.esisReport),
    reportedBy: encrypt(formData.reportedBy),

    // ---- optional object ----
    servicemanObject: formData.servicemanObject
      ? encryptUser(formData.servicemanObject)
      : undefined,

    // ---- dates ----
    dateOfIncident: formData.dateOfIncident,
    dateOfReport: formData.dateOfReport,
    lastEditedAt: formData.lastEditedAt,

    // ---- meta ----
    lastEditedBy: formData.lastEditedBy
      ? encrypt(formData.lastEditedBy)
      : undefined,

    // ---- edit history ----
    editHistory: formData.editHistory?.map((log) => ({
      ...log,
      editedBy: encrypt(log.editedBy),
      oldValue:
        typeof log.oldValue === "string"
          ? encrypt(log.oldValue)
          : log.oldValue,
      newValue:
        typeof log.newValue === "string"
          ? encrypt(log.newValue)
          : log.newValue,
      timestamp: log.timestamp,
    })),
  };

  return removeUndefined(encrypted);
}

function removeUndefined<T extends object>(obj: T): T {
  const result = {} as T

  for (const key in obj) {
    if (obj[key as keyof T] !== undefined) {
      result[key as keyof T] = obj[key as keyof T]
    }
  }

  return result
}

export function decryptFormData(formData: FormData): FormData {
  return {
    // ---- identifiers / numbers ----
    incidentNo: formData.incidentNo,

    // ---- decrypted strings ----
    unitName: decrypt(formData.unitName),
    irCreatedByUnit: decrypt(formData.irCreatedByUnit),
    type: decrypt(formData.type),
    serviceman: decrypt(formData.serviceman),
    time: decrypt(formData.time),
    location: decrypt(formData.location),
    description: decrypt(formData.description),
    updates: decrypt(formData.updates),
    followUpAction: decrypt(formData.followUpAction),
    followUpActionOther: decrypt(formData.followUpActionOther),
    nokInformed: decrypt(formData.nokInformed),
    hhqGsoc: decrypt(formData.hhqGsoc),
    itiDoo: decrypt(formData.itiDoo),
    whatsapp9Doo: decrypt(formData.whatsapp9Doo),
    call9DivDoo: decrypt(formData.call9DivDoo),
    gsocVerbal: decrypt(formData.gsocVerbal),
    esisReport: decrypt(formData.esisReport),
    reportedBy: decrypt(formData.reportedBy),

    // ---- nested object ----
    servicemanObject: formData.servicemanObject
      ? decryptUser(formData.servicemanObject)
      : undefined,

    // ---- dates (never encrypted) ----
    dateOfIncident: formData.dateOfIncident,
    dateOfReport: formData.dateOfReport,
    lastEditedAt: formData.lastEditedAt,

    // ---- meta ----
    lastEditedBy: formData.lastEditedBy
      ? decrypt(formData.lastEditedBy)
      : undefined,

    // ---- edit history ----
    editHistory: formData.editHistory?.map((log: EditLog) => ({
      ...log,
      editedBy: decrypt(log.editedBy),
      oldValue:
        typeof log.oldValue === "string"
          ? decrypt(log.oldValue)
          : log.oldValue,
      newValue:
        typeof log.newValue === "string"
          ? decrypt(log.newValue)
          : log.newValue,
      timestamp: log.timestamp,
    })),
  };
}