import { NextResponse } from "next/server";
import { getOverviewGraph } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ graph: await getOverviewGraph() });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Could not build the graph.",
        hint: "Is CognoDB reachable and seeded? Run `npm run seed`.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 503 }
    );
  }
}
