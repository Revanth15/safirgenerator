import { NextResponse } from "next/server";
import { getFirestoreDocument } from "@/lib/firestore-rest";

export interface ItiSession {
  uid: string;
  email: string;
  role: "comd" | "admin";
  token: string;
}

export class AuthorizationError extends Error {
  constructor(
    public status: 401 | 403,
    message: string,
  ) {
    super(message);
  }
}

export async function requireItiSession(
  request: Request,
  options: { admin?: boolean } = {},
): Promise<ItiSession> {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!token) throw new AuthorizationError(401, "Authentication required");

  const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!firebaseApiKey) throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY is not configured");

  const accountResponse = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
      cache: "no-store",
    },
  );
  if (!accountResponse.ok) {
    throw new AuthorizationError(401, "Invalid or expired session");
  }
  const accountData = await accountResponse.json();
  const account = accountData.users?.[0];
  if (!account?.localId) throw new AuthorizationError(401, "Invalid session");

  const data = await getFirestoreDocument(`comds/${account.localId}`, token);
  const units = Array.isArray(data?.units) ? data.units : [];

  if (!data || data.status !== "approved" || !units.includes("ITI")) {
    throw new AuthorizationError(403, "ITI approval is required");
  }

  if (options.admin && data?.role !== "admin") {
    throw new AuthorizationError(403, "ITI administrator access is required");
  }

  return {
    uid: account.localId,
    email: account.email ?? "unknown",
    role: data.role === "admin" ? "admin" : "comd",
    token,
  };
}

export function authorizationErrorResponse(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return null;
}
