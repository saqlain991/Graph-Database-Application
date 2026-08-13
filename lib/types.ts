export type NodeType =
  | "Vendor"
  | "Employee"
  | "Invoice"
  | "BankAccount"
  | "Address"
  | "Phone";

export interface GraphNode {
  id: string;
  type: NodeType;
  label: string;
  /** Extra display fields, e.g. gstin, amount, riskScore. */
  props: Record<string, string | number | boolean | null>;
}

export interface GraphLink {
  source: string;
  target: string;
  type: string; // relationship type, e.g. APPROVED, SUBMITTED, HAS_ACCOUNT
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

/** A detected collusion signal, summarised for the review panel. */
export interface Ring {
  id: string;
  kind: "SHARED_IDENTITY" | "SHELL_CLUSTER";
  /** Plain-English explanation a non-technical reviewer can read. */
  summary: string;
  severity: "high" | "medium";
  exposure: number; // total invoice value at risk, INR
  invoiceCount: number;
  /** Node ids to highlight when this ring is selected. */
  nodeIds: string[];
  /** The subgraph for this ring, ready to render. */
  graph: GraphData;
}

export interface VendorRow {
  id: string;
  name: string;
  gstin: string;
  riskScore: number;
  totalBilled: number;
  invoiceCount: number;
  flags: string[];
}

export interface ApiError {
  error: string;
  hint?: string;
}
