// types/auth.d.ts
import { User } from "firebase/auth" // or wherever your User type comes from

declare module "firebase/auth" {
  interface User {
    customClaims?: {
      status?: string
      [key: string]: unknown
    }
  }
}