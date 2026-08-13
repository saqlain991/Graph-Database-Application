import { NextRequest, NextResponse } from "next/server";
import { getVendorNeighbourhood } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    return NextResponse.json({ graph: await getVendorNeighbourhood(params.id) });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Could not expand this vendor.",
        hint: "Is CognoDB reachable?",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 503 }
    );
  }
}
