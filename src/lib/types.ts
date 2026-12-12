export type Role = "admin" | "kasir";
export type StockStatus = "aman" | "menipis" | "habis";

export interface SessionUser {
  id: number;
  name: string;
  username: string;
  email: string;
  role: Role;
  shift: string;
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  currency: string;
  defaultCustomerName: string;
  address: string;
  receiptFooter: string;
  isActive: boolean;
}

export interface UserRow {
  id: number;
  name: string;
  username: string;
  email: string;
  role: Role;
  shift: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CategoryRow {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  productCount: number;
}

export interface ProductRow {
  id: number;
  sku: string;
  barcode: string;
  name: string;
  categoryId: number;
  categoryName: string;
  price: number;
  stock: number;
  minStock: number;
  unit: string;
  isActive: boolean;
  status: StockStatus;
}

export interface StockLogRow {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  type: "masuk" | "keluar";
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  note: string;
  userName: string;
  createdAt: string;
}

export interface CustomerRow {
  id: number;
  name: string;
  phone: string;
  address: string;
  isDefault: boolean;
  isActive: boolean;
  transactionCount: number;
  totalSpent: number;
}

export interface TransactionRow {
  id: number;
  invoiceNo: string;
  createdAt: string;
  cashierName: string;
  customerName: string;
  subtotal: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  changeAmount: number;
  itemCount: number;
  status: string;
}

export interface TransactionItemRow {
  id: number;
  sku: string;
  name: string;
  categoryName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface TransactionDetail extends TransactionRow {
  discountType: "nominal" | "percent";
  discountValue: number;
  paymentMethod: string;
  items: TransactionItemRow[];
}

export interface CheckoutInput {
  customerId: number | null;
  items: { productId: number; quantity: number }[];
  discountType: "nominal" | "percent";
  discountValue: number;
  amountPaid: number;
}

export interface ReportData {
  from: string;
  to: string;
  summary: { revenue: number; count: number; average: number; itemsSold: number };
  daily: { date: string; count: number; items: number; average: number; revenue: number }[];
  perItem: { sku: string; name: string; category: string; qty: number; revenue: number; txCount: number }[];
}

export interface AdminDashboard {
  role: "admin";
  todayRevenue: number;
  yesterdayRevenue: number;
  todayCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  activeProducts: number;
  chart: { date: string; revenue: number; count: number }[];
  critical: ProductRow[];
}

export interface KasirDashboard {
  role: "kasir";
  shift: string;
  todayRevenue: number;
  todayCount: number;
  cashPercent: number;
  popular: ProductRow[];
  recent: TransactionRow[];
}
