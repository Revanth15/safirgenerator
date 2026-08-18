import { NextResponse } from "next/server";
import { fetchUsersFromGoogleSheet } from "@/lib/google-sheets-users";
import { authorizationErrorResponse, requireItiSession } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    await requireItiSession(request);
    return NextResponse.json({ users: await fetchUsersFromGoogleSheet() });
  } catch (error) {
    const authResponse = authorizationErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Failed to load personnel from Google Sheets:", error);
    return NextResponse.json(
      { error: "Personnel data is temporarily unavailable" },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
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
