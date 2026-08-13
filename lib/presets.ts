export interface ImportData {
  accounts: { id: string; accountNumber: string; ifsc: string }[];
  addresses: { id: string; line: string; city: string; pincode: string }[];
  phones: { id: string; number: string }[];
  employees: { id: string; name: string; department: string; role: string; accountId: string; addressId: string; phoneId: string }[];
  vendors: { id: string; name: string; gstin: string; registeredDate: string; accountId: string; addressId: string; phoneId: string }[];
  invoices: { id: string; number: string; amount: number; date: string; status: string; vendorId: string; approverId: string }[];
}

export interface Preset {
  id: string;
  name: string;
  description: string;
  /** Short label shown on the card badge */
  badge: string;
  alertKind: "danger" | "safe";
  data: ImportData;
}

// ---------------------------------------------------------------------------
// Preset 1 — Two collusion rings (shared bank account + shared address)
// emp-p1-1 ↔ ven-p1-1 share acc-p1-a (bank)
// emp-p1-2 ↔ ven-p1-2 share addr-p1-b (address)
// ---------------------------------------------------------------------------
const PRESET_COLLUSION: Preset = {
  id: "collusion-ring",
  name: "Collusion Ring Sample",
  description: "Two employees approving invoices for vendors they share a bank account and address with.",
  badge: "2 rings",
  alertKind: "danger",
  data: {
    accounts: [
      { id: "acc-p1-a", accountNumber: "11223344556", ifsc: "HDFC0001111" }, // shared: emp-p1-1 + ven-p1-1
      { id: "acc-p1-b", accountNumber: "99887766554", ifsc: "ICIC0002222" },
      { id: "acc-p1-c", accountNumber: "55443322110", ifsc: "SBIN0003333" },
      { id: "acc-p1-d", accountNumber: "33221100998", ifsc: "AXIS0004444" },
      { id: "acc-p1-e", accountNumber: "77665544332", ifsc: "YESB0005555" },
    ],
    addresses: [
      { id: "addr-p1-a", line: "12, MG Road", city: "Mumbai", pincode: "400001" },
      { id: "addr-p1-b", line: "77, Park Street", city: "Kolkata", pincode: "700016" }, // shared: emp-p1-2 + ven-p1-2
      { id: "addr-p1-c", line: "45, Nehru Nagar", city: "Delhi", pincode: "110001" },
      { id: "addr-p1-d", line: "88, Salt Lake", city: "Kolkata", pincode: "700091" },
      { id: "addr-p1-e", line: "22, Andheri East", city: "Mumbai", pincode: "400069" },
    ],
    phones: [
      { id: "phone-p1-1", number: "+91 91111 11111" },
      { id: "phone-p1-2", number: "+91 92222 22222" },
      { id: "phone-p1-3", number: "+91 93333 33333" },
      { id: "phone-p1-4", number: "+91 94444 44444" },
      { id: "phone-p1-5", number: "+91 95555 55555" },
      { id: "phone-p1-6", number: "+91 96666 66666" },
    ],
    employees: [
      { id: "emp-p1-1", name: "Aryan Mehta", department: "Procurement", role: "Approver", accountId: "acc-p1-a", addressId: "addr-p1-a", phoneId: "phone-p1-1" },
      { id: "emp-p1-2", name: "Sonia Das", department: "Finance", role: "Manager", accountId: "acc-p1-b", addressId: "addr-p1-b", phoneId: "phone-p1-2" },
      { id: "emp-p1-3", name: "Ramesh Pillai", department: "Operations", role: "Lead", accountId: "acc-p1-c", addressId: "addr-p1-c", phoneId: "phone-p1-3" },
    ],
    vendors: [
      { id: "ven-p1-1", name: "Apex Traders", gstin: "19ABCDE1234F1Z5", registeredDate: "2023-04-01", accountId: "acc-p1-a", addressId: "addr-p1-d", phoneId: "phone-p1-4" },
      { id: "ven-p1-2", name: "Metro Supplies", gstin: "27FGHIJ5678K2Z6", registeredDate: "2023-07-15", accountId: "acc-p1-d", addressId: "addr-p1-b", phoneId: "phone-p1-5" },
      { id: "ven-p1-3", name: "Nova Logistics", gstin: "07KLMNO9012L3Z7", registeredDate: "2024-01-10", accountId: "acc-p1-e", addressId: "addr-p1-e", phoneId: "phone-p1-6" },
    ],
    invoices: [
      { id: "inv-p1-1", number: "INV-P1-0001", amount: 450000, date: "2024-03-01", status: "paid", vendorId: "ven-p1-1", approverId: "emp-p1-1" },
      { id: "inv-p1-2", number: "INV-P1-0002", amount: 320000, date: "2024-04-12", status: "paid", vendorId: "ven-p1-1", approverId: "emp-p1-1" },
      { id: "inv-p1-3", number: "INV-P1-0003", amount: 510000, date: "2024-05-03", status: "approved", vendorId: "ven-p1-1", approverId: "emp-p1-1" },
      { id: "inv-p1-4", number: "INV-P1-0004", amount: 290000, date: "2024-06-20", status: "paid", vendorId: "ven-p1-1", approverId: "emp-p1-1" },
      { id: "inv-p1-5", number: "INV-P1-0005", amount: 680000, date: "2024-07-05", status: "paid", vendorId: "ven-p1-1", approverId: "emp-p1-1" },
      { id: "inv-p1-6", number: "INV-P1-0006", amount: 375000, date: "2024-03-15", status: "paid", vendorId: "ven-p1-2", approverId: "emp-p1-2" },
      { id: "inv-p1-7", number: "INV-P1-0007", amount: 420000, date: "2024-04-28", status: "paid", vendorId: "ven-p1-2", approverId: "emp-p1-2" },
      { id: "inv-p1-8", number: "INV-P1-0008", amount: 550000, date: "2024-05-19", status: "approved", vendorId: "ven-p1-2", approverId: "emp-p1-2" },
      { id: "inv-p1-9", number: "INV-P1-0009", amount: 315000, date: "2024-06-08", status: "paid", vendorId: "ven-p1-2", approverId: "emp-p1-2" },
      { id: "inv-p1-10", number: "INV-P1-0010", amount: 120000, date: "2024-04-01", status: "paid", vendorId: "ven-p1-3", approverId: "emp-p1-3" },
      { id: "inv-p1-11", number: "INV-P1-0011", amount: 95000, date: "2024-05-10", status: "approved", vendorId: "ven-p1-3", approverId: "emp-p1-3" },
      { id: "inv-p1-12", number: "INV-P1-0012", amount: 210000, date: "2024-06-25", status: "pending", vendorId: "ven-p1-3", approverId: "emp-p1-1" },
    ],
  },
};

// ---------------------------------------------------------------------------
// Preset 2 — Shell cluster (4 vendors → 1 shared bank account)
// ---------------------------------------------------------------------------
const PRESET_SHELL: Preset = {
  id: "shell-cluster",
  name: "Shell Cluster Sample",
  description: "Four vendors funneling payments into a single shared bank account — classic shell scheme.",
  badge: "1 cluster",
  alertKind: "danger",
  data: {
    accounts: [
      { id: "acc-p2-shell", accountNumber: "77665544332", ifsc: "AXIS0009999" }, // shared by 4 vendors
      { id: "acc-p2-a", accountNumber: "11223300445", ifsc: "HDFC0008888" },
      { id: "acc-p2-b", accountNumber: "99887711223", ifsc: "ICIC0007777" },
      { id: "acc-p2-c", accountNumber: "33445566778", ifsc: "SBIN0006666" },
    ],
    addresses: [
      { id: "addr-p2-a", line: "10, Anna Salai", city: "Chennai", pincode: "600002" },
      { id: "addr-p2-b", line: "55, Whitefield", city: "Bengaluru", pincode: "560066" },
      { id: "addr-p2-c", line: "1, Gandhi Marg", city: "Delhi", pincode: "110002" },
      { id: "addr-p2-d", line: "2, Gandhi Marg", city: "Delhi", pincode: "110002" },
      { id: "addr-p2-e", line: "3, Park Lane", city: "Mumbai", pincode: "400001" },
      { id: "addr-p2-f", line: "4, MG Road", city: "Bengaluru", pincode: "560001" },
      { id: "addr-p2-g", line: "22, Andheri East", city: "Mumbai", pincode: "400069" },
    ],
    phones: [
      { id: "phone-p2-1", number: "+91 81111 11111" },
      { id: "phone-p2-2", number: "+91 82222 22222" },
      { id: "phone-p2-3", number: "+91 83333 33333" },
      { id: "phone-p2-4", number: "+91 84444 44444" },
      { id: "phone-p2-5", number: "+91 85555 55555" },
      { id: "phone-p2-6", number: "+91 86666 66666" },
      { id: "phone-p2-7", number: "+91 87777 77777" },
    ],
    employees: [
      { id: "emp-p2-1", name: "Kiran Joshi", department: "Procurement", role: "Approver", accountId: "acc-p2-a", addressId: "addr-p2-a", phoneId: "phone-p2-1" },
      { id: "emp-p2-2", name: "Lakshmi Rao", department: "Finance", role: "Manager", accountId: "acc-p2-b", addressId: "addr-p2-b", phoneId: "phone-p2-2" },
    ],
    vendors: [
      { id: "ven-p2-1", name: "Delta Corp", gstin: "07PQRST1111A1Z1", registeredDate: "2022-06-01", accountId: "acc-p2-shell", addressId: "addr-p2-c", phoneId: "phone-p2-3" },
      { id: "ven-p2-2", name: "Orbit Industries", gstin: "07UVWXY2222B2Z2", registeredDate: "2022-09-15", accountId: "acc-p2-shell", addressId: "addr-p2-d", phoneId: "phone-p2-4" },
      { id: "ven-p2-3", name: "Zenith Materials", gstin: "07ABCDE3333C3Z3", registeredDate: "2023-01-20", accountId: "acc-p2-shell", addressId: "addr-p2-e", phoneId: "phone-p2-5" },
      { id: "ven-p2-4", name: "Crimson Distributors", gstin: "07FGHIJ4444D4Z4", registeredDate: "2023-05-10", accountId: "acc-p2-shell", addressId: "addr-p2-f", phoneId: "phone-p2-6" },
      { id: "ven-p2-5", name: "Pioneer Solutions", gstin: "27KLMNO5555E5Z5", registeredDate: "2023-11-01", accountId: "acc-p2-c", addressId: "addr-p2-g", phoneId: "phone-p2-7" },
    ],
    invoices: [
      { id: "inv-p2-1", number: "INV-P2-0001", amount: 850000, date: "2024-01-15", status: "paid", vendorId: "ven-p2-1", approverId: "emp-p2-1" },
      { id: "inv-p2-2", number: "INV-P2-0002", amount: 620000, date: "2024-02-10", status: "paid", vendorId: "ven-p2-1", approverId: "emp-p2-2" },
      { id: "inv-p2-3", number: "INV-P2-0003", amount: 490000, date: "2024-03-05", status: "paid", vendorId: "ven-p2-2", approverId: "emp-p2-1" },
      { id: "inv-p2-4", number: "INV-P2-0004", amount: 730000, date: "2024-03-28", status: "paid", vendorId: "ven-p2-2", approverId: "emp-p2-2" },
      { id: "inv-p2-5", number: "INV-P2-0005", amount: 580000, date: "2024-04-15", status: "approved", vendorId: "ven-p2-3", approverId: "emp-p2-1" },
      { id: "inv-p2-6", number: "INV-P2-0006", amount: 410000, date: "2024-05-02", status: "paid", vendorId: "ven-p2-3", approverId: "emp-p2-2" },
      { id: "inv-p2-7", number: "INV-P2-0007", amount: 660000, date: "2024-05-20", status: "paid", vendorId: "ven-p2-4", approverId: "emp-p2-1" },
      { id: "inv-p2-8", number: "INV-P2-0008", amount: 890000, date: "2024-06-10", status: "paid", vendorId: "ven-p2-4", approverId: "emp-p2-2" },
      { id: "inv-p2-9", number: "INV-P2-0009", amount: 150000, date: "2024-04-01", status: "paid", vendorId: "ven-p2-5", approverId: "emp-p2-1" },
      { id: "inv-p2-10", number: "INV-P2-0010", amount: 200000, date: "2024-06-15", status: "approved", vendorId: "ven-p2-5", approverId: "emp-p2-2" },
    ],
  },
};

// ---------------------------------------------------------------------------
// Preset 3 — Mixed: 1 collusion ring (shared phone) + 1 shell cluster
// emp-p3-1 ↔ ven-p3-1 share phone-p3-shared
// ven-p3-2, ven-p3-3, ven-p3-4 share acc-p3-shell
// ---------------------------------------------------------------------------
const PRESET_MIXED: Preset = {
  id: "mixed-fraud",
  name: "Mixed Fraud Dataset",
  description: "One collusion ring (shared phone) plus a shell cluster — multiple fraud patterns in one import.",
  badge: "2 alerts",
  alertKind: "danger",
  data: {
    accounts: [
      { id: "acc-p3-shell", accountNumber: "44556677889", ifsc: "YESB0005555" }, // shared: 3 vendors
      { id: "acc-p3-a", accountNumber: "22334455667", ifsc: "HDFC0004444" },
      { id: "acc-p3-b", accountNumber: "66778899001", ifsc: "ICIC0003333" },
      { id: "acc-p3-c", accountNumber: "88990011223", ifsc: "SBIN0002222" },
      { id: "acc-p3-d", accountNumber: "11223344557", ifsc: "AXIS0001111" },
      { id: "acc-p3-e", accountNumber: "99001122334", ifsc: "HDFC0000000" },
      { id: "acc-p3-f", accountNumber: "55667788990", ifsc: "ICIC0000001" },
    ],
    addresses: [
      { id: "addr-p3-a", line: "5, Nehru Nagar", city: "Hyderabad", pincode: "500001" },
      { id: "addr-p3-b", line: "15, MG Road", city: "Bengaluru", pincode: "560001" },
      { id: "addr-p3-c", line: "25, Park Street", city: "Kolkata", pincode: "700001" },
      { id: "addr-p3-d", line: "35, Salt Lake", city: "Kolkata", pincode: "700091" },
      { id: "addr-p3-e", line: "45, Andheri", city: "Mumbai", pincode: "400053" },
      { id: "addr-p3-f", line: "55, Anna Salai", city: "Chennai", pincode: "600002" },
      { id: "addr-p3-g", line: "65, Whitefield", city: "Bengaluru", pincode: "560066" },
    ],
    phones: [
      { id: "phone-p3-shared", number: "+91 70000 00001" }, // shared: emp-p3-1 + ven-p3-1
      { id: "phone-p3-2", number: "+91 70000 00002" },
      { id: "phone-p3-3", number: "+91 70000 00003" },
      { id: "phone-p3-4", number: "+91 70000 00004" },
      { id: "phone-p3-5", number: "+91 70000 00005" },
      { id: "phone-p3-6", number: "+91 70000 00006" },
      { id: "phone-p3-7", number: "+91 70000 00007" },
    ],
    employees: [
      { id: "emp-p3-1", name: "Vijay Nair", department: "Procurement", role: "Approver", accountId: "acc-p3-a", addressId: "addr-p3-a", phoneId: "phone-p3-shared" },
      { id: "emp-p3-2", name: "Preethi Bose", department: "Finance", role: "Lead", accountId: "acc-p3-b", addressId: "addr-p3-b", phoneId: "phone-p3-2" },
      { id: "emp-p3-3", name: "Suresh Verma", department: "Operations", role: "Manager", accountId: "acc-p3-c", addressId: "addr-p3-c", phoneId: "phone-p3-3" },
    ],
    vendors: [
      { id: "ven-p3-1", name: "Ironwood Corp", gstin: "36ABCDE6666F1Z1", registeredDate: "2023-02-14", accountId: "acc-p3-d", addressId: "addr-p3-d", phoneId: "phone-p3-shared" },
      { id: "ven-p3-2", name: "Blue Ridge Traders", gstin: "29FGHIJ7777G2Z2", registeredDate: "2023-05-20", accountId: "acc-p3-shell", addressId: "addr-p3-e", phoneId: "phone-p3-5" },
      { id: "ven-p3-3", name: "Everest Logistics", gstin: "33KLMNO8888H3Z3", registeredDate: "2023-08-01", accountId: "acc-p3-shell", addressId: "addr-p3-f", phoneId: "phone-p3-6" },
      { id: "ven-p3-4", name: "Vertex Enterprises", gstin: "29PQRST9999I4Z4", registeredDate: "2024-01-05", accountId: "acc-p3-shell", addressId: "addr-p3-g", phoneId: "phone-p3-7" },
    ],
    invoices: [
      { id: "inv-p3-1", number: "INV-P3-0001", amount: 560000, date: "2024-02-01", status: "paid", vendorId: "ven-p3-1", approverId: "emp-p3-1" },
      { id: "inv-p3-2", number: "INV-P3-0002", amount: 430000, date: "2024-03-10", status: "paid", vendorId: "ven-p3-1", approverId: "emp-p3-1" },
      { id: "inv-p3-3", number: "INV-P3-0003", amount: 710000, date: "2024-04-22", status: "approved", vendorId: "ven-p3-1", approverId: "emp-p3-1" },
      { id: "inv-p3-4", number: "INV-P3-0004", amount: 390000, date: "2024-05-15", status: "paid", vendorId: "ven-p3-1", approverId: "emp-p3-1" },
      { id: "inv-p3-5", number: "INV-P3-0005", amount: 480000, date: "2024-02-15", status: "paid", vendorId: "ven-p3-2", approverId: "emp-p3-2" },
      { id: "inv-p3-6", number: "INV-P3-0006", amount: 620000, date: "2024-03-25", status: "paid", vendorId: "ven-p3-2", approverId: "emp-p3-3" },
      { id: "inv-p3-7", number: "INV-P3-0007", amount: 350000, date: "2024-04-08", status: "approved", vendorId: "ven-p3-3", approverId: "emp-p3-2" },
      { id: "inv-p3-8", number: "INV-P3-0008", amount: 790000, date: "2024-04-30", status: "paid", vendorId: "ven-p3-3", approverId: "emp-p3-3" },
      { id: "inv-p3-9", number: "INV-P3-0009", amount: 540000, date: "2024-05-18", status: "paid", vendorId: "ven-p3-4", approverId: "emp-p3-2" },
      { id: "inv-p3-10", number: "INV-P3-0010", amount: 680000, date: "2024-06-05", status: "paid", vendorId: "ven-p3-4", approverId: "emp-p3-3" },
    ],
  },
};

// ---------------------------------------------------------------------------
// Preset 4 — Clean vendor batch (no fraud patterns, just expands the graph)
// ---------------------------------------------------------------------------
const PRESET_CLEAN: Preset = {
  id: "clean-batch",
  name: "Clean Vendor Batch",
  description: "Routine procurement data with no fraud signals — use to expand the baseline graph.",
  badge: "0 alerts",
  alertKind: "safe",
  data: {
    accounts: [
      { id: "acc-p4-a", accountNumber: "12121212121", ifsc: "HDFC0010001" },
      { id: "acc-p4-b", accountNumber: "23232323232", ifsc: "ICIC0010002" },
      { id: "acc-p4-c", accountNumber: "34343434343", ifsc: "SBIN0010003" },
      { id: "acc-p4-d", accountNumber: "45454545454", ifsc: "AXIS0010004" },
      { id: "acc-p4-e", accountNumber: "56565656565", ifsc: "YESB0010005" },
    ],
    addresses: [
      { id: "addr-p4-a", line: "100, MG Road", city: "Mumbai", pincode: "400002" },
      { id: "addr-p4-b", line: "200, Park Street", city: "Kolkata", pincode: "700017" },
      { id: "addr-p4-c", line: "300, Nehru Nagar", city: "Delhi", pincode: "110003" },
      { id: "addr-p4-d", line: "400, Anna Salai", city: "Chennai", pincode: "600003" },
      { id: "addr-p4-e", line: "500, Whitefield", city: "Bengaluru", pincode: "560067" },
    ],
    phones: [
      { id: "phone-p4-1", number: "+91 60000 00001" },
      { id: "phone-p4-2", number: "+91 60000 00002" },
      { id: "phone-p4-3", number: "+91 60000 00003" },
      { id: "phone-p4-4", number: "+91 60000 00004" },
      { id: "phone-p4-5", number: "+91 60000 00005" },
    ],
    employees: [
      { id: "emp-p4-1", name: "Amit Sharma", department: "Procurement", role: "Approver", accountId: "acc-p4-a", addressId: "addr-p4-a", phoneId: "phone-p4-1" },
      { id: "emp-p4-2", name: "Deepa Menon", department: "Finance", role: "Manager", accountId: "acc-p4-b", addressId: "addr-p4-b", phoneId: "phone-p4-2" },
    ],
    vendors: [
      { id: "ven-p4-1", name: "Sunrise Traders", gstin: "27ABCDE1111A1Z9", registeredDate: "2023-01-15", accountId: "acc-p4-c", addressId: "addr-p4-c", phoneId: "phone-p4-3" },
      { id: "ven-p4-2", name: "Coastal Logistics", gstin: "33FGHIJ2222B2Z8", registeredDate: "2023-04-20", accountId: "acc-p4-d", addressId: "addr-p4-d", phoneId: "phone-p4-4" },
      { id: "ven-p4-3", name: "Kaveri Industries", gstin: "29KLMNO3333C3Z7", registeredDate: "2023-09-05", accountId: "acc-p4-e", addressId: "addr-p4-e", phoneId: "phone-p4-5" },
    ],
    invoices: [
      { id: "inv-p4-1", number: "INV-P4-0001", amount: 180000, date: "2024-01-10", status: "paid", vendorId: "ven-p4-1", approverId: "emp-p4-1" },
      { id: "inv-p4-2", number: "INV-P4-0002", amount: 240000, date: "2024-02-05", status: "paid", vendorId: "ven-p4-1", approverId: "emp-p4-2" },
      { id: "inv-p4-3", number: "INV-P4-0003", amount: 155000, date: "2024-03-12", status: "approved", vendorId: "ven-p4-2", approverId: "emp-p4-1" },
      { id: "inv-p4-4", number: "INV-P4-0004", amount: 310000, date: "2024-04-08", status: "paid", vendorId: "ven-p4-2", approverId: "emp-p4-2" },
      { id: "inv-p4-5", number: "INV-P4-0005", amount: 195000, date: "2024-05-20", status: "paid", vendorId: "ven-p4-3", approverId: "emp-p4-1" },
      { id: "inv-p4-6", number: "INV-P4-0006", amount: 270000, date: "2024-06-18", status: "approved", vendorId: "ven-p4-3", approverId: "emp-p4-2" },
    ],
  },
};

export const PRESETS: Preset[] = [PRESET_COLLUSION, PRESET_SHELL, PRESET_MIXED, PRESET_CLEAN];

/** Blank template the user downloads and fills in. */
export const IMPORT_TEMPLATE: ImportData = {
  accounts: [
    { id: "acc-1", accountNumber: "12345678901", ifsc: "BANK0001234" },
    { id: "acc-2", accountNumber: "98765432109", ifsc: "BANK0005678" },
  ],
  addresses: [
    { id: "addr-1", line: "42, Street Name", city: "Mumbai", pincode: "400001" },
    { id: "addr-2", line: "88, Another Road", city: "Delhi", pincode: "110001" },
  ],
  phones: [
    { id: "phone-1", number: "+91 98765 43210" },
    { id: "phone-2", number: "+91 87654 32109" },
  ],
  employees: [
    { id: "emp-1", name: "Employee Name", department: "Procurement", role: "Approver", accountId: "acc-1", addressId: "addr-1", phoneId: "phone-1" },
  ],
  vendors: [
    { id: "ven-1", name: "Vendor Name", gstin: "27ABCDE1234F1Z5", registeredDate: "2024-01-01", accountId: "acc-2", addressId: "addr-2", phoneId: "phone-2" },
  ],
  invoices: [
    { id: "inv-1", number: "INV-2024-0001", amount: 100000, date: "2024-06-01", status: "paid", vendorId: "ven-1", approverId: "emp-1" },
  ],
};
