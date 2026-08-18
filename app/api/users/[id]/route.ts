import { NextResponse } from "next/server";
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth";

async function readOnly(request: Request) {
  try {
    await requireItiSession(request, { admin: true });
    return NextResponse.json(
      { error: "Personnel is read-only. Make changes in Google Sheets." },
      { status: 405, headers: { Allow: "GET" } },
    );
  } catch (error) {
    return authorizationErrorResponse(error) ??
      NextResponse.json({ error: "Unable to authorize request" }, { status: 500 });
  }
}

export const PUT = readOnly;
export const PATCH = readOnly;
export const DELETE = readOnly;
