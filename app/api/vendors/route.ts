import { NextResponse } from "next/server";
import { getVendorRows } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ vendors: await getVendorRows() });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Could not load vendors.",
        hint: "Is CognoDB reachable and seeded? Run `npm run seed`.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 503 }
    );
  }
}
