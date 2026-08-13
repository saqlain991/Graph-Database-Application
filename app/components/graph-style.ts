import { NodeType } from "@/lib/types";

export const NODE_META: Record<NodeType, { color: string; radius: number; label: string }> = {
  Vendor: { color: "#5B8DEF", radius: 7, label: "Vendor" },
  Employee: { color: "#4FB0A5", radius: 7, label: "Employee" },
  Invoice: { color: "#8B94A3", radius: 4, label: "Invoice" },
  BankAccount: { color: "#E0A34E", radius: 5.5, label: "Bank account" },
  Address: { color: "#B084E0", radius: 5.5, label: "Address" },
  Phone: { color: "#69C07A", radius: 5.5, label: "Phone" },
};

export const NODE_ORDER: NodeType[] = [
  "Vendor",
  "Employee",
  "Invoice",
  "BankAccount",
  "Address",
  "Phone",
];
