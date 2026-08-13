/**
 * Seeds CognoDB with a realistic GST procurement dataset.
 *
 * The data is mostly clean, with a few fraud patterns deliberately planted so
 * the app has something to find:
 *   - 3 shared-identity rings (employee approves a vendor they share a bank
 *     account / address / phone with)
 *   - 1 shell cluster (several vendors paying into one bank account)
 *
 * Run with:  npm run seed
 * All writes are parameterised via UNWIND — no string-concatenated Cypher.
 */
import "dotenv/config";
import neo4j from "neo4j-driver";

/* ------------------------------- tiny RNG --------------------------------- */
let s = 1337;
const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = <T>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

/* ------------------------------ vocab pools ------------------------------- */
const FIRST = ["Aarav", "Priya", "Rohan", "Sneha", "Vikram", "Ananya", "Karan", "Meera", "Arjun", "Divya", "Nikhil", "Pooja", "Rahul", "Isha", "Sameer", "Tara", "Farhan", "Neha"];
const LAST = ["Sharma", "Iyer", "Nair", "Gupta", "Reddy", "Bose", "Khan", "Menon", "Das", "Verma", "Rao", "Sultan"];
const VENDOR_HEAD = ["Apex", "Sunrise", "Metro", "Prime", "Delta", "Orbit", "Everest", "Zenith", "Kaveri", "Ganga", "Sahara", "Coastal", "Nova", "Pioneer", "Vertex", "Crimson", "Ironwood", "Blue Ridge"];
const VENDOR_TAIL = ["Supplies", "Traders", "Logistics", "Enterprises", "Industries", "Solutions", "Materials", "Distributors", "& Co.", "Corp"];
const DEPTS = ["Procurement", "Finance", "Operations", "Facilities"];
const ROLES = ["Approver", "Manager", "Analyst", "Lead"];
const CITIES: [string, string, string][] = [["Kolkata", "WB", "19"], ["Mumbai", "MH", "27"], ["Bengaluru", "KA", "29"], ["Chennai", "TN", "33"], ["Delhi", "DL", "07"], ["Hyderabad", "TS", "36"]];
const STREETS = ["MG Road", "Park Street", "Nehru Nagar", "Gandhi Marg", "Salt Lake Sec V", "Andheri East", "Whitefield", "Anna Salai"];

/* ---------------------------- id + format helpers ------------------------- */
const digits = (n: number) => Array.from({ length: n }, () => int(0, 9)).join("");
const letters = (n: number) => Array.from({ length: n }, () => String.fromCharCode(65 + int(0, 25))).join("");
const ifsc = () => `${letters(4)}0${digits(6)}`;
const gstin = (stateCode: string) => `${stateCode}${letters(5)}${digits(4)}${letters(1)}${int(1, 9)}Z${letters(1)}`;
const isoDate = () => `2024-${String(int(1, 12)).padStart(2, "0")}-${String(int(1, 28)).padStart(2, "0")}`;

/* ------------------------------ containers -------------------------------- */
const accounts = new Map<string, { id: string; accountNumber: string; ifsc: string }>();
const addresses = new Map<string, { id: string; line: string; city: string; pincode: string }>();
const phones = new Map<string, { id: string; number: string }>();

let accSeq = 0, addrSeq = 0, phoneSeq = 0;
const newAccount = () => { const id = `acc-${++accSeq}`; accounts.set(id, { id, accountNumber: digits(11), ifsc: ifsc() }); return id; };
const newAddress = () => { const [city, , ] = pick(CITIES); const id = `addr-${++addrSeq}`; addresses.set(id, { id, line: `${int(1, 400)}, ${pick(STREETS)}`, city, pincode: digits(6) }); return id; };
const newPhone = () => { const id = `phone-${++phoneSeq}`; phones.set(id, { id, number: `+91 ${digits(5)} ${digits(5)}` }); return id; };

/* ------------------------------ entities ---------------------------------- */
const EMP_COUNT = 18;
const VEN_COUNT = 45;

const employees = Array.from({ length: EMP_COUNT }, (_, i) => ({
  id: `emp-${i + 1}`,
  name: `${pick(FIRST)} ${pick(LAST)}`,
  department: pick(DEPTS),
  role: pick(ROLES),
  accountId: newAccount(),
  addressId: newAddress(),
  phoneId: newPhone(),
}));

const vendors = Array.from({ length: VEN_COUNT }, (_, i) => {
  const [, , stateCode] = pick(CITIES);
  return {
    id: `ven-${i + 1}`,
    name: `${pick(VENDOR_HEAD)} ${pick(VENDOR_TAIL)}`,
    gstin: gstin(stateCode),
    registeredDate: isoDate(),
    accountId: newAccount(),
    addressId: newAddress(),
    phoneId: newPhone(),
  };
});

/* --------------------------- plant the fraud ------------------------------ */
// Ring 1 — shared BANK ACCOUNT between emp-1 and ven-1.
employees[0].accountId = vendors[0].accountId;
// Ring 2 — shared ADDRESS between emp-2 and ven-2.
employees[1].addressId = vendors[1].addressId;
// Ring 3 — shared PHONE between emp-3 and ven-3.
employees[2].phoneId = vendors[2].phoneId;
// Shell cluster — ven-4, ven-5, ven-6 all pay into one bank account.
const shellAccount = newAccount();
vendors[3].accountId = shellAccount;
vendors[4].accountId = shellAccount;
vendors[5].accountId = shellAccount;

/* ------------------------------- invoices --------------------------------- */
const invoices: {
  id: string; number: string; amount: number; date: string; status: string;
  vendorId: string; approverId: string;
}[] = [];
let invSeq = 0;
const STATUS = ["paid", "approved", "pending"];

function addInvoice(vendorId: string, approverId: string) {
  invSeq += 1;
  invoices.push({
    id: `inv-${invSeq}`,
    number: `INV-2024-${String(invSeq).padStart(4, "0")}`,
    amount: int(15, 900) * 1000,
    date: isoDate(),
    status: pick(STATUS),
    vendorId,
    approverId,
  });
}

// Normal activity: every vendor submits a few invoices, approved by a random employee.
for (const v of vendors) {
  const count = int(2, 7);
  for (let k = 0; k < count; k++) addInvoice(v.id, pick(employees).id);
}
// Reinforce the rings: the colluding employee approves several of the vendor's invoices.
for (let k = 0; k < 5; k++) addInvoice(vendors[0].id, employees[0].id);
for (let k = 0; k < 4; k++) addInvoice(vendors[1].id, employees[1].id);
for (let k = 0; k < 4; k++) addInvoice(vendors[2].id, employees[2].id);
[3, 4, 5].forEach((vi) => { for (let k = 0; k < 3; k++) addInvoice(vendors[vi].id, pick(employees).id); });

/* ------------------------------- loading ---------------------------------- */
async function main() {
  const uri = process.env.NEO4J_URI;
  const user = process.env.NEO4J_USERNAME;
  const password = process.env.NEO4J_PASSWORD;
  if (!uri || !user || !password) {
    console.error("\n✗ Missing NEO4J_URI / NEO4J_USERNAME / NEO4J_PASSWORD.");
    console.error("  Copy .env.example to .env.local and fill in your CognoDB details.\n");
    process.exit(1);
  }

  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password), {
    disableLosslessIntegers: true,
  });

  try {
    await driver.verifyConnectivity();
    console.log("✓ Connected to CognoDB");
  } catch (err) {
    console.error("\n✗ Could not reach CognoDB:", err instanceof Error ? err.message : err);
    console.error("  Check the URI/password and that the instance is running.\n");
    await driver.close();
    process.exit(1);
  }

  const session = driver.session();
  try {
    // Uniqueness constraints (best effort — ignore if the tier rejects them).
    for (const label of ["Vendor", "Employee", "Invoice", "BankAccount", "Address", "Phone"]) {
      try {
        await session.run(
          `CREATE CONSTRAINT ${label.toLowerCase()}_id IF NOT EXISTS FOR (n:${label}) REQUIRE n.id IS UNIQUE`
        );
      } catch {
        /* constraint syntax unsupported — MERGE still works */
      }
    }

    console.log("· Clearing existing data…");
    await session.run("MATCH (n) DETACH DELETE n");

    console.log("· Loading identity nodes…");
    await session.run(
      `UNWIND $rows AS a MERGE (n:BankAccount {id: a.id}) SET n.accountNumber = a.accountNumber, n.ifsc = a.ifsc`,
      { rows: [...accounts.values()] }
    );
    await session.run(
      `UNWIND $rows AS a MERGE (n:Address {id: a.id}) SET n.line = a.line, n.city = a.city, n.pincode = a.pincode`,
      { rows: [...addresses.values()] }
    );
    await session.run(
      `UNWIND $rows AS p MERGE (n:Phone {id: p.id}) SET n.number = p.number`,
      { rows: [...phones.values()] }
    );

    console.log("· Loading employees…");
    await session.run(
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

    console.log("· Loading vendors…");
    await session.run(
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

    console.log("· Loading invoices…");
    await session.run(
      `UNWIND $rows AS inv
       MERGE (i:Invoice {id: inv.id})
         SET i.number = inv.number, i.amount = inv.amount, i.date = inv.date, i.status = inv.status
       WITH i, inv
       MATCH (v:Vendor {id: inv.vendorId}) MERGE (v)-[:SUBMITTED]->(i)
       WITH i, inv
       MATCH (e:Employee {id: inv.approverId}) MERGE (e)-[:APPROVED]->(i)`,
      { rows: invoices }
    );

    console.log(
      `\n✓ Seed complete: ${employees.length} employees, ${vendors.length} vendors, ` +
        `${invoices.length} invoices, ${accounts.size} accounts.`
    );
    console.log("  Planted: 3 shared-identity rings + 1 shell cluster.\n");
  } finally {
    await session.close();
    await driver.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
