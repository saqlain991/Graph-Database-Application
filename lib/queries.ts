import { Node as Neo4jNode, Path } from "neo4j-driver";
import { run } from "./neo4j";
import {
  GraphData,
  GraphLink,
  GraphNode,
  NodeType,
  Ring,
  VendorRow,
} from "./types";

/* ----------------------------- mapping helpers ---------------------------- */

const DISPLAY_FIELD: Record<NodeType, string> = {
  Vendor: "name",
  Employee: "name",
  Invoice: "number",
  BankAccount: "accountNumber",
  Address: "line",
  Phone: "number",
};

function mapNode(n: Neo4jNode): GraphNode {
  const type = (n.labels[0] as NodeType) ?? "Vendor";
  const props = n.properties as Record<string, string | number | boolean | null>;
  const label = String(props[DISPLAY_FIELD[type]] ?? props.id ?? type);
  return { id: String(props.id), type, label, props };
}

/** Collapse a set of paths into a deduplicated node/link graph. */
function pathsToGraph(paths: Path[]): GraphData {
  const nodes = new Map<string, GraphNode>();
  const links = new Map<string, GraphLink>();

  for (const path of paths) {
    for (const seg of path.segments) {
      const s = mapNode(seg.start);
      const e = mapNode(seg.end);
      nodes.set(s.id, s);
      nodes.set(e.id, e);
      const rel = seg.relationship;
      const src = String((rel.startNodeElementId === seg.start.elementId ? s : e).id);
      const tgt = String((rel.startNodeElementId === seg.start.elementId ? e : s).id);
      links.set(`${src}-${rel.type}-${tgt}`, { source: src, target: tgt, type: rel.type });
    }
  }
  return { nodes: [...nodes.values()], links: [...links.values()] };
}

/* ------------------------------ vendor table ------------------------------ */

const VENDOR_ROWS = `
MATCH (v:Vendor)
OPTIONAL MATCH (v)-[:SUBMITTED]->(i:Invoice)
WITH v, count(i) AS invoiceCount, coalesce(sum(i.amount), 0) AS totalBilled
// Does this vendor share a bank account / address / phone with an employee
// who also approved one of its invoices? (the collusion signal)
OPTIONAL MATCH (v)-[:HAS_ACCOUNT|LOCATED_AT|HAS_PHONE]->(s)
              <-[:HAS_ACCOUNT|LIVES_AT|HAS_PHONE]-(e:Employee)-[:APPROVED]->(:Invoice)<-[:SUBMITTED]-(v)
WITH v, invoiceCount, totalBilled, count(DISTINCT e) AS approverLinks
// Does this vendor share a bank account with other vendors? (shell cluster)
OPTIONAL MATCH (v)-[:HAS_ACCOUNT]->(:BankAccount)<-[:HAS_ACCOUNT]-(v2:Vendor)
WHERE v2 <> v
RETURN v.id AS id, v.name AS name, v.gstin AS gstin,
       invoiceCount, totalBilled, approverLinks,
       count(DISTINCT v2) AS sharedVendorLinks
`;

export async function getVendorRows(): Promise<VendorRow[]> {
  const res = await run(VENDOR_ROWS);
  return res.records
    .map((r) => {
      const approverLinks = r.get("approverLinks") as number;
      const sharedVendorLinks = r.get("sharedVendorLinks") as number;
      const invoiceCount = r.get("invoiceCount") as number;

      const flags: string[] = [];
      let score = 0;
      if (approverLinks > 0) {
        score += 55;
        flags.push("Shares identity with an approving employee");
      }
      if (sharedVendorLinks > 0) {
        score += 30;
        flags.push(`Shares a bank account with ${sharedVendorLinks} other vendor(s)`);
      }
      score += Math.min(15, invoiceCount); // volume nudge
      return {
        id: r.get("id") as string,
        name: r.get("name") as string,
        gstin: r.get("gstin") as string,
        riskScore: Math.min(100, Math.round(score)),
        totalBilled: (r.get("totalBilled") as number) ?? 0,
        invoiceCount,
        flags,
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore);
}

/* --------------------------- ring / cluster detection --------------------- */

// KILLER QUERY 1 — shared-identity collusion.
// An employee approves invoices for a vendor with whom they secretly share a
// bank account, address, or phone. The pattern is a cycle that returns to the
// same employee: e -APPROVED-> i <-SUBMITTED- v -HAS_*-> s <-HAS_*- e.
// In a relational schema this is a recursive self-join across five tables.
const SHARED_IDENTITY_RINGS = `
MATCH (e:Employee)-[:APPROVED]->(i:Invoice)<-[:SUBMITTED]-(v:Vendor)
MATCH (v)-[:HAS_ACCOUNT|LOCATED_AT|HAS_PHONE]->(s)
      <-[:HAS_ACCOUNT|LIVES_AT|HAS_PHONE]-(e)
WITH e, v, s, collect(DISTINCT i) AS invs
RETURN e.id AS eid, e.name AS ename,
       v.id AS vid, v.name AS vname,
       labels(s)[0] AS sharedType, s.id AS sid, properties(s) AS sprops,
       [x IN invs | x.id] AS invoiceIds,
       [x IN invs | properties(x)] AS invoiceProps,
       reduce(t = 0.0, x IN invs | t + x.amount) AS exposure,
       size(invs) AS invoiceCount
ORDER BY exposure DESC
`;

// KILLER QUERY 2 — shell-vendor cluster.
// Multiple distinct vendors that all pay into the same bank account: a classic
// single-beneficiary shell pattern.
const SHELL_CLUSTERS = `
MATCH (b:BankAccount)<-[:HAS_ACCOUNT]-(v:Vendor)
WITH b, collect(DISTINCT v) AS vendors
WHERE size(vendors) > 1
UNWIND vendors AS v
OPTIONAL MATCH (v)-[:SUBMITTED]->(i:Invoice)
WITH b, vendors,
     coalesce(sum(i.amount), 0) AS exposure, count(i) AS invoiceCount
RETURN b.id AS bid, properties(b) AS bprops,
       [x IN vendors | x.id] AS vendorIds,
       [x IN vendors | x.name] AS vendorNames,
       exposure, invoiceCount
ORDER BY exposure DESC
`;

export async function getRings(): Promise<Ring[]> {
  const rings: Ring[] = [];

  const identity = await run(SHARED_IDENTITY_RINGS);
  for (const r of identity.records) {
    const eid = r.get("eid") as string;
    const ename = r.get("ename") as string;
    const vid = r.get("vid") as string;
    const vname = r.get("vname") as string;
    const sharedType = r.get("sharedType") as NodeType;
    const sid = r.get("sid") as string;
    const sprops = r.get("sprops") as Record<string, string | number | boolean | null>;
    const invoiceIds = r.get("invoiceIds") as string[];
    const invoiceProps = r.get("invoiceProps") as Record<string, string | number>[];
    const exposure = r.get("exposure") as number;
    const invoiceCount = r.get("invoiceCount") as number;

    const sLabel = String(sprops[DISPLAY_FIELD[sharedType]] ?? sid);
    const sharedWord =
      sharedType === "BankAccount"
        ? "bank account"
        : sharedType === "Address"
          ? "registered address"
          : "phone number";

    const nodes: GraphNode[] = [
      { id: eid, type: "Employee", label: ename, props: {} },
      { id: vid, type: "Vendor", label: vname, props: {} },
      { id: sid, type: sharedType, label: sLabel, props: sprops },
      ...invoiceIds.map((iid, k) => ({
        id: iid,
        type: "Invoice" as NodeType,
        label: String(invoiceProps[k]?.number ?? iid),
        props: invoiceProps[k] ?? {},
      })),
    ];
    const links: GraphLink[] = [
      { source: vid, target: sid, type: `SHARES_${sharedType.toUpperCase()}` },
      { source: eid, target: sid, type: `SHARES_${sharedType.toUpperCase()}` },
      ...invoiceIds.flatMap((iid) => [
        { source: eid, target: iid, type: "APPROVED" },
        { source: vid, target: iid, type: "SUBMITTED" },
      ]),
    ];

    rings.push({
      id: `identity:${eid}:${vid}`,
      kind: "SHARED_IDENTITY",
      severity: "high",
      summary:
        `${ename} approved ${invoiceCount} invoice(s) worth ${formatINR(exposure)} for ${vname}, ` +
        `who shares a ${sharedWord} (${sLabel}) with them.`,
      exposure,
      invoiceCount,
      nodeIds: nodes.map((n) => n.id),
      graph: { nodes, links },
    });
  }

  const shells = await run(SHELL_CLUSTERS);
  for (const r of shells.records) {
    const bid = r.get("bid") as string;
    const bprops = r.get("bprops") as Record<string, string | number | boolean | null>;
    const vendorIds = r.get("vendorIds") as string[];
    const vendorNames = r.get("vendorNames") as string[];
    const exposure = r.get("exposure") as number;
    const invoiceCount = r.get("invoiceCount") as number;
    const account = String(bprops.accountNumber ?? bid);

    const nodes: GraphNode[] = [
      { id: bid, type: "BankAccount", label: account, props: bprops },
      ...vendorIds.map((vid, k) => ({
        id: vid,
        type: "Vendor" as NodeType,
        label: vendorNames[k],
        props: {},
      })),
    ];
    const links: GraphLink[] = vendorIds.map((vid) => ({
      source: vid,
      target: bid,
      type: "HAS_ACCOUNT",
    }));

    rings.push({
      id: `shell:${bid}`,
      kind: "SHELL_CLUSTER",
      severity: "medium",
      summary:
        `${vendorIds.length} vendors (${vendorNames.join(", ")}) all pay into one bank account (${account}), ` +
        `carrying ${formatINR(exposure)} across ${invoiceCount} invoice(s).`,
      exposure,
      invoiceCount,
      nodeIds: nodes.map((n) => n.id),
      graph: { nodes, links },
    });
  }

  return rings.sort((a, b) => b.exposure - a.exposure);
}

/** Overview graph = the union of every detected ring's subgraph. */
export async function getOverviewGraph(): Promise<GraphData> {
  const rings = await getRings();
  const nodes = new Map<string, GraphNode>();
  const links = new Map<string, GraphLink>();
  for (const ring of rings) {
    for (const n of ring.graph.nodes) nodes.set(n.id, n);
    for (const l of ring.graph.links) links.set(`${l.source}-${l.type}-${l.target}`, l);
  }
  return { nodes: [...nodes.values()], links: [...links.values()] };
}

/* ---------------------------- vendor drill-down --------------------------- */

// Variable-length traversal: a vendor's 2-hop neighbourhood, for expanding the
// graph when a reviewer clicks a specific vendor.
const VENDOR_NEIGHBOURHOOD = `
MATCH p = (v:Vendor {id: $id})-[*1..2]-(m)
RETURN p LIMIT 300
`;

export async function getVendorNeighbourhood(id: string): Promise<GraphData> {
  const res = await run(VENDOR_NEIGHBOURHOOD, { id });
  const paths = res.records.map((r) => r.get("p") as Path);
  return pathsToGraph(paths);
}

/* -------------------------------- utilities ------------------------------- */

export function formatINR(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}
