import { NextRequest, NextResponse } from "next/server";
import { run } from "@/lib/neo4j";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const accounts: Record<string, unknown>[] = body.accounts ?? [];
    const addresses: Record<string, unknown>[] = body.addresses ?? [];
    const phones: Record<string, unknown>[] = body.phones ?? [];
    const employees: Record<string, unknown>[] = body.employees ?? [];
    const vendors: Record<string, unknown>[] = body.vendors ?? [];
    const invoices: Record<string, unknown>[] = body.invoices ?? [];

    if (accounts.length)
      await run(
        `UNWIND $rows AS a MERGE (n:BankAccount {id: a.id}) SET n.accountNumber = a.accountNumber, n.ifsc = a.ifsc`,
        { rows: accounts }
      );
    if (addresses.length)
      await run(
        `UNWIND $rows AS a MERGE (n:Address {id: a.id}) SET n.line = a.line, n.city = a.city, n.pincode = a.pincode`,
        { rows: addresses }
      );
    if (phones.length)
      await run(
        `UNWIND $rows AS p MERGE (n:Phone {id: p.id}) SET n.number = p.number`,
        { rows: phones }
      );
    if (employees.length)
      await run(
        `UNWIND $rows AS e
         MERGE (n:Employee {id: e.id})
           SET n.name = e.name, n.department = e.department, n.role = e.role
         WITH n, e
         MATCH (a:BankAccount {id: e.accountId}) MERGE (n)-[:HAS_ACCOUNT]->(a)
         WITH n, e
         MATCH (ad:Address {id: e.addressId}) MERGE (n)-[:LIVES_AT]->(ad)
         WITH n, e
         MATCH (p:Phone {id: e.phoneId}) MERGE (n)-[:HAS_PHONE]->(p)`,
        { rows: employees }
      );
    if (vendors.length)
      await run(
        `UNWIND $rows AS v
         MERGE (n:Vendor {id: v.id})
           SET n.name = v.name, n.gstin = v.gstin, n.registeredDate = v.registeredDate
         WITH n, v
         MATCH (a:BankAccount {id: v.accountId}) MERGE (n)-[:HAS_ACCOUNT]->(a)
         WITH n, v
         MATCH (ad:Address {id: v.addressId}) MERGE (n)-[:LOCATED_AT]->(ad)
         WITH n, v
         MATCH (p:Phone {id: v.phoneId}) MERGE (n)-[:HAS_PHONE]->(p)`,
        { rows: vendors }
      );
    if (invoices.length)
      await run(
        `UNWIND $rows AS inv
         MERGE (i:Invoice {id: inv.id})
           SET i.number = inv.number, i.amount = inv.amount, i.date = inv.date, i.status = inv.status
         WITH i, inv
         MATCH (v:Vendor {id: inv.vendorId}) MERGE (v)-[:SUBMITTED]->(i)
         WITH i, inv
         MATCH (e:Employee {id: inv.approverId}) MERGE (e)-[:APPROVED]->(i)`,
        { rows: invoices }
      );

    return NextResponse.json({
      imported: {
        employees: employees.length,
        vendors: vendors.length,
        invoices: invoices.length,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Import failed", hint: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
