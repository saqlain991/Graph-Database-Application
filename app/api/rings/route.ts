import { NextResponse } from "next/server";
import { getRings } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ rings: await getRings() });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Could not run fraud detection.",
        hint: "Is CognoDB reachable and seeded? Run `npm run seed`.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 503 }
    );
  }
}
