"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  Lock,
  User,
  Users,
  LogOut,
  Package,
  Layers,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Search,
  Filter,
  ArrowUpDown,
  RefreshCw,
  Calculator,
  Download,
  Info,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Edit2,
  Trash2,
  Check,
  Clock,
  Inbox,
  ArrowUpRight,
  ArrowDownRight,
  Tag,
  Eye,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

interface AdminUser {
  id: number;
  username: string;
  name: string;
  role: string;
}

interface OverviewData {
  financial: {
    beginningValue: number;
    inflowValue: number;
    outflowValue: number;
    endingValue: number;
    netValueChange: number;
    turnoverRatePercentage: number;
  };
  inventory: {
    totalItems: number;
    beginningQty: number;
    inflowQty: number;
    outflowQty: number;
    endingQty: number;
    inStockCount: number;
    outOfStockCount: number;
    lowStockCount: number;
    discrepancyCount: number;
    priceChangeCount: number;
    activeUsageCount: number;
    activeInflowCount: number;
    pendingRequests: number;
  };
}

interface CategoryData {
  code: string;
  name: string;
  itemCount: number;
  initialQty: number;
  initialValue: number;
  inflowQty: number;
  inflowValue: number;
  outflowQty: number;
  outflowValue: number;
  endingQty: number;
  endingValue: number;
  activeItems: number;
  zeroItems: number;
  percentageOfTotalValue: number;
}

interface InventoryItem {
  id: number;
  category_code: string;
  category_name: string;
  item_no: number;
  name: string;
  unit: string;
  initial_qty: number;
  initial_price: number;
  initial_total: number;
  in_qty: number;
  in_price: number;
  in_total: number;
  out_qty: number;
  out_price: number;
  out_total: number;
  ending_qty: number;
  ending_price: number;
  ending_total: number;
  calculated_ending_qty: number;
  qty_discrepancy: number;
  has_discrepancy: number;
  has_price_change: number;
  status: "in_stock" | "out_of_stock" | "low_stock";
  period: string;
}

interface SubmittedRequest {
  id: number;
  request_no: string;
  employee_name: string;
  department: string;
  request_date: string;
  purpose: string;
  status: "pending" | "approved" | "rejected" | "completed";
  approved_by?: string;
  notes?: string;
  created_at: string;
  total_items: number;
  total_quantity: number;
}

export default function AdminPortal() {
  // Authentication State
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Login Form State
  const [loginUsername, setLoginUsername] = useState("admin");
  const [loginPassword, setLoginPassword] = useState("admin123");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Admin Dashboard State
  const [activeTab, setActiveTab] = useState<"overview" | "items" | "requests" | "audit">("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [discrepancies, setDiscrepancies] = useState<InventoryItem[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // Inventory Management State
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortBy, setSortBy] = useState("id");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [itemsLoading, setItemsLoading] = useState(false);

  // Item Modals
  const [editModalItem, setEditModalItem] = useState<InventoryItem | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newItemData, setNewItemData] = useState({
    name: "",
    category_name: "Alat Tulis Kantor (ATK)",
    category_code: "01",
    unit: "Buah",
    initial_qty: 0,
    initial_price: 0,
    ending_qty: 0,
    ending_price: 0,
  });

  // Requests Management State
  const [requests, setRequests] = useState<SubmittedRequest[]>([]);
  const [requestFilterStatus, setRequestFilterStatus] = useState("all");
  const [activeRequestDetail, setActiveRequestDetail] = useState<any | null>(null);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [deductStockCheck, setDeductStockCheck] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Sheet 2 Tax Modal State
  const [showTaxModal, setShowTaxModal] = useState(false);
  const [taxInputPrice, setTaxInputPrice] = useState<number>(16036);

  // Check login on mount
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem("bpjs_admin_token");
      const savedUser = localStorage.getItem("bpjs_admin_user");
      if (savedToken && savedUser) {
        setToken(savedToken);
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  // Formatters
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatNumber = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 1,
    }).format(val || 0);
  };

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Gagal masuk. Periksa username dan password.");
        return;
      }

      setToken(json.token);
      setCurrentUser(json.user);
      localStorage.setItem("bpjs_admin_token", json.token);
      localStorage.setItem("bpjs_admin_user", JSON.stringify(json.user));
    } catch (err) {
      console.error(err);
      setLoginError("Terjadi gangguan koneksi ke server.");
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem("bpjs_admin_token");
    localStorage.removeItem("bpjs_admin_user");
  };

  // Fetch Dashboard & Overview
  const fetchDashboardData = async () => {
    try {
      setDashboardLoading(true);
      const [overviewRes, catRes, discRes] = await Promise.all([
        fetch("/api/overview"),
        fetch("/api/categories"),
        fetch("/api/discrepancies"),
      ]);

      if (overviewRes.ok) {
        const json = await overviewRes.json();
        setOverview(json.data);
      }
      if (catRes.ok) {
        const json = await catRes.json();
        setCategories(json.data);
      }
      if (discRes.ok) {
        const json = await discRes.json();
        setDiscrepancies(json.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDashboardLoading(false);
    }
  };

  // Fetch Items
  const fetchItems = async () => {
    try {
      setItemsLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        sortBy,
        sortOrder,
      });

      if (search.trim()) params.append("search", search.trim());
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (selectedStatus === "in_stock" || selectedStatus === "out_of_stock") {
        params.append("status", selectedStatus);
      } else if (selectedStatus === "discrepancy") {
        params.append("discrepancyOnly", "true");
      } else if (selectedStatus === "price_change") {
        params.append("priceChangeOnly", "true");
      }

      const res = await fetch(`/api/items?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setItems(json.data);
        setTotalItems(json.meta.total);
        setTotalPages(json.meta.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setItemsLoading(false);
    }
  };

  // Fetch Employee Requests
  const fetchRequests = async () => {
    try {
      const url =
        requestFilterStatus === "all"
          ? "/api/requests"
          : `/api/requests?status=${requestFilterStatus}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setRequests(json.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboardData();
      fetchItems();
      fetchRequests();
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchItems();
    }
  }, [page, limit, search, selectedCategory, selectedStatus, sortBy, sortOrder]);

  useEffect(() => {
    if (token) {
      fetchRequests();
    }
  }, [requestFilterStatus]);

  // Handle Sort Change
  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  // Admin: Save Item Edits
  const handleSaveItemEdit = async () => {
    if (!editModalItem) return;
    try {
      const res = await fetch(`/api/items/${editModalItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editModalItem.name,
          unit: editModalItem.unit,
          ending_qty: editModalItem.ending_qty,
          ending_price: editModalItem.ending_price,
        }),
      });

      if (res.ok) {
        setEditModalItem(null);
        fetchItems();
        fetchDashboardData();
      } else {
        const errJson = await res.json();
        alert(errJson.error || "Gagal memperbarui barang");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Admin: Create New Item
  const handleCreateNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newItemData),
      });

      if (res.ok) {
        setCreateModalOpen(false);
        setNewItemData({
          name: "",
          category_name: "Alat Tulis Kantor (ATK)",
          category_code: "01",
          unit: "Buah",
          initial_qty: 0,
          initial_price: 0,
          ending_qty: 0,
          ending_price: 0,
        });
        fetchItems();
        fetchDashboardData();
      } else {
        const errJson = await res.json();
        alert(errJson.error || "Gagal menambahkan barang");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Admin: Delete Item
  const handleDeleteItem = async (id: number, name: string) => {
    if (!confirm(`Hapus barang "${name}" dari inventaris?`)) return;
    try {
      const res = await fetch(`/api/items/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        fetchItems();
        fetchDashboardData();
      } else {
        alert("Gagal menghapus barang");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Open Request Detail modal
  const handleOpenRequestDetail = async (requestId: number) => {
    try {
      const res = await fetch(`/api/requests/${requestId}`);
      if (res.ok) {
        const json = await res.json();
        setActiveRequestDetail(json.data);
        setApprovalNotes(json.data.notes || "");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Admin: Update Request Status
  const handleUpdateRequestStatus = async (
    status: "approved" | "rejected" | "completed"
  ) => {
    if (!activeRequestDetail) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/requests/${activeRequestDetail.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          notes: approvalNotes,
          deductInventory: deductStockCheck,
        }),
      });

      if (res.ok) {
        setActiveRequestDetail(null);
        fetchRequests();
        fetchDashboardData();
        fetchItems();
      } else {
        const errJson = await res.json();
        alert(errJson.error || "Gagal mengubah status permintaan");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Export CSV (Full Master Data)
  const handleExportCSV = async () => {
    try {
      const res = await fetch("/api/items?limit=1000&sortBy=item_no&sortOrder=asc");
      const json = await res.json();
      const exportList: InventoryItem[] = json.data && json.data.length > 0 ? json.data : items;

      if (exportList.length === 0) {
        alert("Tidak ada data persediaan untuk diexport.");
        return;
      }

      const headers = [
        "No",
        "Kategori",
        "Nama Barang",
        "Satuan",
        "Saldo Awal",
        "Harga Awal",
        "Total Awal",
        "Penambahan",
        "Harga Masuk",
        "Total Masuk",
        "Pemakaian",
        "Harga Keluar",
        "Total Keluar",
        "Saldo Akhir",
        "Harga Akhir",
        "Total Akhir",
      ];

      const csvRows = [headers.join(",")];
      exportList.forEach((item) => {
        csvRows.push(
          [
            item.item_no,
            `"${item.category_name}"`,
            `"${item.name.replace(/"/g, '""')}"`,
            `"${item.unit}"`,
            item.initial_qty,
            item.initial_price,
            item.initial_total,
            item.in_qty,
            item.in_price,
            item.in_total,
            item.out_qty,
            item.out_price,
            item.out_total,
            item.ending_qty,
            item.ending_price,
            item.ending_total,
          ].join(",")
        );
      });

      const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Stock_Opname_BPJS_KC_Surabaya_September_2026.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Gagal export CSV:", err);
      alert("Terjadi kesalahan saat mengexport data persediaan.");
    }
  };

  // Tax calculations (Sheet 2)
  const taxResults = useMemo(() => {
    const raw = Number(taxInputPrice) || 0;
    const dpp = raw * (11 / 12);
    const ppn = dpp * 0.12;
    const totalPrice = raw + ppn;
    return { dpp, ppn, totalPrice };
  }, [taxInputPrice]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-800 dark:text-white transition-colors">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600 dark:text-teal-400" />
      </div>
    );
  }

  // 1. IF NOT LOGGED IN: RENDER LOGIN SCREEN
  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/40 to-slate-100 dark:from-slate-950 dark:via-teal-950 dark:to-slate-900 flex flex-col justify-between text-slate-900 dark:text-white transition-colors duration-150">
        {/* Top Navbar */}
        <header className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between border-b border-slate-200 dark:border-white/10 bg-white/70 dark:bg-transparent backdrop-blur-md">
          <Link
            href="/"
            className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors truncate"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span className="truncate">Kembali ke Beranda</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate max-w-xs">
              Sistem Informasi Logistik BPJS KC Surabaya
            </div>
            <ThemeToggle size="sm" />
          </div>
        </header>

        {/* Login Card */}
        <main className="flex-1 flex items-center justify-center p-3.5 sm:p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900/90 dark:backdrop-blur-md rounded-2xl p-5 sm:p-8 border border-slate-200 dark:border-white/15 shadow-xl shadow-slate-200/50 dark:shadow-2xl dark:shadow-teal-950/40 space-y-5 sm:space-y-6 transition-all">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-400 mx-auto flex items-center justify-center border border-teal-200 dark:border-teal-500/30 shadow-xs">
                <Lock className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Portal Admin</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Silakan login untuk mengelola data persediaan dan menyetujui pengajuan barang.
              </p>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs text-center font-medium">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} action="#" className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Username Admin
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Username"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                <div className="font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Kredensial Default Sistem:</span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Username:</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 bg-slate-200/60 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">admin</span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Password:</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 bg-slate-200/60 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">admin123</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-bold text-xs shadow-md shadow-teal-700/25 dark:shadow-teal-600/30 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <span>Login ke Dashboard Pengelola</span>
                )}
              </button>
            </form>
          </div>
        </main>

        <footer className="text-center text-xs text-slate-500 dark:text-slate-500 py-4">
          BPJS Stock Opname &copy; 2026
        </footer>
      </div>
    );
  }

  // 2. IF AUTHENTICATED: RENDER ADMIN MANAGEMENT DASHBOARD
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-150">
      {/* Admin Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-[3.75rem] py-2 sm:h-18 sm:py-0 gap-2">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                href="/"
                className="p-1.5 sm:p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                title="Ke Halaman Utama"
              >
                <ChevronLeft className="w-5 h-5" />
              </Link>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-teal-700 to-emerald-800 dark:from-teal-600 dark:to-emerald-700 flex items-center justify-center text-white shadow-md shadow-teal-700/20 shrink-0">
                <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap">
                  <span className="font-extrabold text-xs sm:text-sm tracking-tight text-teal-800 dark:text-teal-300 uppercase shrink-0">
                    BPJS Admin
                  </span>
                  <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60 truncate">
                    Pengelola Logistik
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hidden sm:inline-flex">
                    {currentUser?.name || "Administrator"}
                  </span>
                </div>
                <h1 className="text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 truncate hidden xs:block sm:block">
                  Manajemen Data Persediaan & Approval Pengajuan
                </h1>
              </div>
            </div>

            {/* Quick Actions & Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ThemeToggle size="sm" />

              <Link
                href="/karyawan"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/60 transition-colors cursor-pointer"
                title="Buka Formulir Pengajuan Karyawan"
              >
                <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span className="hidden md:inline">Portal Karyawan</span>
              </Link>

              <button
                onClick={() => setShowTaxModal(true)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800/60 transition-colors cursor-pointer"
                title="Kalkulator DPP & PPN 12% (Sheet 2)"
              >
                <Calculator className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span className="hidden md:inline">Kalkulator DPP/PPN 12%</span>
              </button>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60 transition-colors cursor-pointer"
                title="Keluar dari sesi admin"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0 flex gap-1.5 sm:gap-2 border-t border-slate-100 dark:border-slate-800 py-1.5 text-xs font-medium overflow-x-auto no-scrollbar scroll-smooth">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                activeTab === "overview"
                  ? "bg-teal-700 dark:bg-teal-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Dashboard Stock Opname</span>
            </button>

            <button
              onClick={() => setActiveTab("items")}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                activeTab === "items"
                  ? "bg-teal-700 dark:bg-teal-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Kelola Data Persediaan ({totalItems})</span>
            </button>

            <button
              onClick={() => setActiveTab("requests")}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                activeTab === "requests"
                  ? "bg-teal-700 dark:bg-teal-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Permintaan Karyawan</span>
              {overview?.inventory.pendingRequests ? (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-white font-bold">
                  {overview.inventory.pendingRequests}
                </span>
              ) : null}
            </button>

            <button
              onClick={() => setActiveTab("audit")}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                activeTab === "audit"
                  ? "bg-teal-700 dark:bg-teal-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Rekonsiliasi & Audit ({discrepancies.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-5 sm:space-y-6">
            {/* Primary Financial Summary KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="text-xs font-semibold uppercase tracking-wider">Saldo Awal</span>
                  <Package className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
                <div className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-2 truncate">
                  {overview ? formatRupiah(overview.financial.beginningValue) : "..."}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {overview ? formatNumber(overview.inventory.beginningQty) : 0} Unit • 31 Agustus 2026
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                  <span className="text-xs font-semibold uppercase tracking-wider">Penambahan (Inflow)</span>
                  <ArrowUpRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="text-xl sm:text-2xl font-black tracking-tight text-emerald-700 dark:text-emerald-400 mt-2 truncate">
                  +{overview ? formatRupiah(overview.financial.inflowValue) : "..."}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  +{overview ? formatNumber(overview.inventory.inflowQty) : 0} Unit • {overview?.inventory.activeInflowCount} SKU
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
                <div className="flex items-center justify-between text-rose-700 dark:text-rose-400">
                  <span className="text-xs font-semibold uppercase tracking-wider">Pemakaian (Outflow)</span>
                  <ArrowDownRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                </div>
                <div className="text-xl sm:text-2xl font-black tracking-tight text-rose-700 dark:text-rose-400 mt-2 truncate">
                  -{overview ? formatRupiah(overview.financial.outflowValue) : "..."}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  -{overview ? formatNumber(overview.inventory.outflowQty) : 0} Unit • {overview?.inventory.activeUsageCount} SKU
                </div>
              </div>

              <div className="bg-gradient-to-br from-teal-800 to-emerald-900 dark:from-teal-900 dark:to-emerald-950 rounded-xl p-4 sm:p-5 text-white shadow-md border border-teal-700/30 dark:border-teal-700/50">
                <div className="flex items-center justify-between text-teal-200 dark:text-teal-300">
                  <span className="text-xs font-semibold uppercase tracking-wider">Saldo Akhir Opname</span>
                  <Layers className="w-4 h-4" />
                </div>
                <div className="text-xl sm:text-2xl font-black tracking-tight mt-2 truncate">
                  {overview ? formatRupiah(overview.financial.endingValue) : "..."}
                </div>
                <div className="text-xs text-teal-200 dark:text-teal-300 mt-1">
                  {overview ? formatNumber(overview.inventory.endingQty) : 0} Unit • Net Aset +50.2%
                </div>
              </div>
            </div>

            {/* Metric Cards & KPI Tiles: Financial Summary, Turnover Rate & Stock Quantity Meters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Tile 1: Financial Summary & Turnover Rate */}
              <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Turnover & Likuiditas
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60">
                    Tingkat Perputaran
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {overview ? overview.financial.turnoverRatePercentage : 0}%
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    rasio pemakaian
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Pertumbuhan nilai aset bersih persediaan bertambah{" "}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    +{overview ? formatRupiah(overview.financial.netValueChange) : "..."}
                  </strong>{" "}
                  selama periode September 2026.
                </p>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex flex-col">
                    <span className="text-slate-500 dark:text-slate-400">SKU Aktif Digunakan:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {overview?.inventory.activeUsageCount || 0} SKU
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-500 dark:text-slate-400">SKU Masuk Baru:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {overview?.inventory.activeInflowCount || 0} SKU
                    </span>
                  </div>
                </div>
              </div>

              {/* Tile 2: Stock Quantity Health Meters */}
              <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Meter Kuantitas Stok Fisik
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {overview?.inventory.totalItems || 0} SKU
                  </span>
                </div>

                {/* Visual Proportional Quantity Meter Bar */}
                {overview && (
                  <div>
                    <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
                      <div
                        style={{
                          width: `${Math.round(
                            (overview.inventory.inStockCount /
                              Math.max(1, overview.inventory.totalItems)) *
                              100
                          )}%`,
                        }}
                        className="bg-emerald-500 transition-all duration-500"
                        title={`Tersedia: ${overview.inventory.inStockCount} SKU`}
                      />
                      <div
                        style={{
                          width: `${Math.round(
                            (overview.inventory.lowStockCount /
                              Math.max(1, overview.inventory.totalItems)) *
                              100
                          )}%`,
                        }}
                        className="bg-amber-500 transition-all duration-500"
                        title={`Stok Menipis: ${overview.inventory.lowStockCount} SKU`}
                      />
                      <div
                        style={{
                          width: `${Math.round(
                            (overview.inventory.outOfStockCount /
                              Math.max(1, overview.inventory.totalItems)) *
                              100
                          )}%`,
                        }}
                        className="bg-rose-500 transition-all duration-500"
                        title={`Stok Habis: ${overview.inventory.outOfStockCount} SKU`}
                      />
                    </div>
                  </div>
                )}

                {/* Meter Legend & Breakdown Numbers */}
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50">
                    <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Tersedia
                    </div>
                    <div className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                      {overview?.inventory.inStockCount || 0}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50">
                    <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                      Menipis
                    </div>
                    <div className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                      {overview?.inventory.lowStockCount || 0}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50">
                    <div className="text-[10px] font-semibold text-rose-800 dark:text-rose-300">
                      Habis
                    </div>
                    <div className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
                      {overview?.inventory.outOfStockCount || 0}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  Total Fisik Opname: <strong>{overview ? formatNumber(overview.inventory.endingQty) : 0} Unit</strong>
                </div>
              </div>

              {/* Tile 3: Pengawasan Audit & Integritas Data */}
              <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Pengawasan & Kontrol
                  </span>
                  <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                </div>
                <div className="space-y-2 text-xs">
                  <div
                    onClick={() => setActiveTab("audit")}
                    className="p-2.5 rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/30 flex items-center justify-between cursor-pointer hover:bg-amber-100/50 dark:hover:bg-amber-900/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Selisih Fisik Opname:
                      </span>
                    </div>
                    <span className="font-extrabold text-amber-800 dark:text-amber-300">
                      {overview?.inventory.discrepancyCount || 0} SKU &rarr;
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Fluktuasi Harga Pembelian:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {overview?.inventory.priceChangeCount || 0} SKU
                    </span>
                  </div>

                  <div
                    onClick={() => setActiveTab("requests")}
                    className="p-2.5 rounded-lg border border-teal-200 dark:border-teal-800/50 bg-teal-50/50 dark:bg-teal-950/30 flex items-center justify-between cursor-pointer hover:bg-teal-100/50 dark:hover:bg-teal-900/30 transition-colors"
                  >
                    <span className="font-semibold text-teal-900 dark:text-teal-200">
                      Permintaan Karyawan:
                    </span>
                    <span className="font-bold text-teal-800 dark:text-teal-300">
                      {requests.length} Berkas &rarr;
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Category Breakdown Cards */}
            <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Distribusi Kategori Persediaan</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {categories.map((cat) => (
                  <div
                    key={cat.code}
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setPage(1);
                      setActiveTab("items");
                    }}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-teal-50/50 dark:hover:bg-teal-950/40 hover:border-teal-300 dark:hover:border-teal-700 transition-all cursor-pointer group shadow-2xs"
                    title={`Klik untuk melihat master data barang ${cat.name}`}
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-teal-800 dark:text-teal-400">{cat.code}</span>
                      <span className="text-slate-500 dark:text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 font-medium">{cat.itemCount} SKU &rarr;</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-teal-900 dark:group-hover:text-teal-200 mt-1 truncate">{cat.name}</div>
                    <div className="text-base font-extrabold text-slate-800 dark:text-slate-100 group-hover:text-teal-850 dark:group-hover:text-teal-300 mt-1">
                      {formatRupiah(cat.endingValue)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                      {cat.percentageOfTotalValue}% dari total nilai persediaan
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY MASTER DATA CRUD */}
        {activeTab === "items" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            {/* Header Actions & Filters */}
            <div className="p-3.5 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Master Data Persediaan Gudang
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kelola data barang, update stok fisik hasil opname, tambah SKU baru, atau hapus item.
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => setCreateModalOpen(true)}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-bold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white cursor-pointer shadow-xs transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Barang Baru</span>
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-2 pt-1">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Cari nama barang atau satuan..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setPage(1);
                      }}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      title="Hapus pencarian"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div>
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      setPage(1);
                    }}
                    className="w-full py-2 px-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                  >
                    <option value="all">Semua Kategori</option>
                    {categories.map((c) => (
                      <option key={c.code} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={selectedStatus}
                    onChange={(e) => {
                      setSelectedStatus(e.target.value);
                      setPage(1);
                    }}
                    className="w-full py-2 px-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                  >
                    <option value="all">Semua Status</option>
                    <option value="in_stock">Tersedia</option>
                    <option value="out_of_stock">Stok Habis</option>
                    <option value="discrepancy">Ada Selisih Fisik</option>
                    <option value="price_change">Fluktuasi Harga</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[880px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th
                      onClick={() => handleSort("item_no")}
                      className="py-3 px-3 text-center cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan berdasarkan nomor"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>No</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("name")}
                      className="py-3 px-3 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan berdasarkan nama barang"
                    >
                      <div className="flex items-center gap-1">
                        <span>Nama Barang</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("unit")}
                      className="py-3 px-2 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan berdasarkan satuan"
                    >
                      <div className="flex items-center gap-1">
                        <span>Satuan</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("initial_qty")}
                      className="py-3 px-3 text-right cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan saldo awal"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Saldo Awal</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("in_qty")}
                      className="py-3 px-3 text-right text-emerald-700 dark:text-emerald-400 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan penambahan masuk"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Masuk</span>
                        <ArrowUpDown className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("out_qty")}
                      className="py-3 px-3 text-right text-rose-700 dark:text-rose-400 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan pemakaian keluar"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Keluar</span>
                        <ArrowUpDown className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("ending_qty")}
                      className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan saldo fisik akhir"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Saldo Akhir</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-600 dark:text-slate-400" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("ending_price")}
                      className="py-3 px-3 text-right cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan harga satuan"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Harga Satuan</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort("ending_total")}
                      className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Urutkan total nilai"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Total Nilai</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-600 dark:text-slate-400" />
                      </div>
                    </th>
                    <th className="py-3 px-3 text-center text-slate-700 dark:text-slate-300">Status</th>
                    <th className="py-3 px-3 text-center text-slate-700 dark:text-slate-300">Aksi Kelola</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {itemsLoading ? (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400 dark:text-slate-500">
                        Memuat data...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-500 dark:text-slate-400">
                        Tidak ada barang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    items.map((it) => (
                      <tr key={it.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {it.item_no}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white">{it.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{it.category_name}</div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">{it.unit}</td>
                        <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">{it.initial_qty}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-400 font-medium">
                          {it.in_qty > 0 ? `+${it.in_qty}` : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right text-rose-700 dark:text-rose-400 font-medium">
                          {it.out_qty > 0 ? `-${it.out_qty}` : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                          {it.ending_qty}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-400 font-mono">
                          {formatRupiah(it.ending_price || it.initial_price)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white font-mono">
                          {formatRupiah(it.ending_total)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {it.has_discrepancy === 1 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/60">
                              Selisih
                            </span>
                          ) : it.ending_qty === 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              Habis
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60">
                              Tersedia
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setEditModalItem(it)}
                              className="p-1.5 rounded-lg text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
                              title="Edit rincian & stok fisik"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(it.id, it.name)}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                              title="Hapus barang"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 transition-colors">
              <div className="text-center sm:text-left">
                Halaman {page} dari {totalPages || 1} (Total {totalItems} SKU)
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="flex-1 sm:flex-initial px-3.5 py-2 sm:py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer text-center font-medium"
                >
                  Sebelumnya
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="flex-1 sm:flex-initial px-3.5 py-2 sm:py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer text-center font-medium"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MANAGE EMPLOYEE REQUESTS */}
        {activeTab === "requests" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden space-y-4 transition-colors">
            <div className="p-3.5 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Daftar Pengambilan & Permintaan Barang Karyawan
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Permintaan barang otomatis disetujui tanpa perlu persetujuan manual admin. Stok gudang langsung terpotong saat karyawan mengajukan form.
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">Filter Status:</span>
                  <select
                    value={requestFilterStatus}
                    onChange={(e) => setRequestFilterStatus(e.target.value)}
                    className="flex-1 sm:flex-initial text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                  >
                    <option value="all">Semua Status</option>
                    <option value="approved">Disetujui Otomatis</option>
                    <option value="completed">Selesai / Barang Diambil</option>
                    <option value="rejected">Dibatalkan / Ditolak</option>
                  </select>
                </div>
              </div>

              {/* Informative Banner */}
              <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-950 dark:text-emerald-200 flex items-start sm:items-center gap-2.5 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong>Persetujuan Otomatis Aktif:</strong> Permintaan barang tidak perlu persetujuan admin. Sistem langsung menyetujui dan memotong kuantitas stok gudang secara otomatis saat form dikirim oleh karyawan.
                </span>
              </div>
            </div>

            <div className="overflow-x-auto -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[720px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">No. Request</th>
                    <th className="py-3 px-4">Nama Pemohon</th>
                    <th className="py-3 px-4">Unit Kerja</th>
                    <th className="py-3 px-4">Tanggal Pengambilan</th>
                    <th className="py-3 px-4 text-center">Jumlah Barang</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Aksi Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                        Tidak ada permohonan dengan status ini.
                      </td>
                    </tr>
                  ) : (
                    requests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-teal-400">
                          {req.request_no}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {req.employee_name}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{req.department}</td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                          {req.request_date ? new Date(req.request_date).toLocaleDateString("id-ID") : "-"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{req.total_items} Barang</span>{" "}
                          <span className="text-slate-400 dark:text-slate-500">({req.total_quantity} Unit)</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {req.status === "approved" ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Disetujui Otomatis</span>
                            </span>
                          ) : req.status === "completed" ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800/60 inline-flex items-center gap-1">
                              <Package className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                              <span>Selesai / Diambil</span>
                            </span>
                          ) : req.status === "rejected" ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800/60">
                              Ditolak / Batal
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Disetujui Otomatis</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleOpenRequestDetail(req.id)}
                            className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 font-semibold text-xs cursor-pointer border border-teal-200 dark:border-teal-800/60 transition-colors"
                          >
                            Tinjau Rincian
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: AUDIT RECONCILIATION */}
        {activeTab === "audit" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Audit Rekonsiliasi Fisik vs Catatan Sistem (Stock Opname)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menampilkan temuan selisih antara perhitungan matematis (Saldo Awal + Masuk - Keluar) dan saldo fisik tercatat.
              </p>
            </div>

            <div className="space-y-3">
              {discrepancies.map((d) => (
                <div key={d.id} className="p-3.5 sm:p-4 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 text-xs shadow-2xs transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 font-bold text-slate-900 dark:text-white text-sm">
                    <div>
                      <span>{d.name}</span>{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({d.category_name})</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-bold text-xs border border-amber-300 dark:border-amber-700/60">
                        Selisih: -{d.qty_discrepancy} {d.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditModalItem(d)}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Sesuaikan Stok Fisik</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-2.5 border-t border-amber-200 dark:border-amber-800/40 text-slate-700 dark:text-slate-300">
                    <div>Saldo Awal: <strong className="text-slate-900 dark:text-slate-100">{d.initial_qty} {d.unit}</strong></div>
                    <div className="text-emerald-700 dark:text-emerald-400">Penambahan: <strong>+{d.in_qty} {d.unit}</strong></div>
                    <div className="text-rose-700 dark:text-rose-400">Pemakaian: <strong>-{d.out_qty} {d.unit}</strong></div>
                    <div className="text-teal-900 dark:text-teal-300 font-bold">Fisik Opname: <strong>{d.ending_qty} {d.unit}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* MODAL: Edit Item / Adjust Ending Stock */}
      {editModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-md w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-colors">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-bold text-teal-800 dark:text-teal-400">{editModalItem.category_name}</span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">Edit Data Barang</h3>
              </div>
              <button
                onClick={() => setEditModalItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Nama Barang</label>
                <input
                  type="text"
                  value={editModalItem.name}
                  onChange={(e) =>
                    setEditModalItem({ ...editModalItem, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Satuan</label>
                <input
                  type="text"
                  value={editModalItem.unit}
                  onChange={(e) =>
                    setEditModalItem({ ...editModalItem, unit: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Saldo Akhir Fisik (Qty)</label>
                  <input
                    type="number"
                    value={editModalItem.ending_qty}
                    onChange={(e) =>
                      setEditModalItem({
                        ...editModalItem,
                        ending_qty: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Harga Satuan Akhir (Rp)</label>
                  <input
                    type="number"
                    value={editModalItem.ending_price}
                    onChange={(e) =>
                      setEditModalItem({
                        ...editModalItem,
                        ending_price: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
              <button
                onClick={() => setEditModalItem(null)}
                className="w-full sm:w-auto px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-center"
              >
                Batal
              </button>
              <button
                onClick={handleSaveItemEdit}
                className="w-full sm:w-auto px-4 py-2 text-xs font-bold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer shadow-xs text-center"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Create New Item */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-md w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-colors">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Tambah Barang Baru</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Daftarkan item persediaan baru ke dalam sistem.</p>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewItem} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Nama Barang *</label>
                <input
                  type="text"
                  required
                  placeholder="Nama barang..."
                  value={newItemData.name}
                  onChange={(e) => setNewItemData({ ...newItemData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Kategori Barang</label>
                <select
                  value={newItemData.category_name}
                  onChange={(e) => {
                    const catName = e.target.value;
                    const code =
                      catName === "Barang Cetakan"
                        ? "02"
                        : catName === "Consumable"
                        ? "03"
                        : catName === "Meterai"
                        ? "04"
                        : "01";
                    setNewItemData({ ...newItemData, category_name: catName, category_code: code });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                >
                  <option value="Alat Tulis Kantor (ATK)">Alat Tulis Kantor (ATK) - 01</option>
                  <option value="Barang Cetakan">Barang Cetakan - 02</option>
                  <option value="Consumable">Consumable - 03</option>
                  <option value="Meterai">Meterai - 04</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Satuan *</label>
                  <input
                    type="text"
                    required
                    placeholder="Buah, Lembar, Dos..."
                    value={newItemData.unit}
                    onChange={(e) => setNewItemData({ ...newItemData, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Stok Fisik Awal (Qty)</label>
                  <input
                    type="number"
                    value={newItemData.ending_qty}
                    onChange={(e) =>
                      setNewItemData({
                        ...newItemData,
                        ending_qty: Number(e.target.value),
                        initial_qty: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Harga Satuan (Rp)</label>
                <input
                  type="number"
                  value={newItemData.ending_price}
                  onChange={(e) =>
                    setNewItemData({
                      ...newItemData,
                      ending_price: Number(e.target.value),
                      initial_price: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-center"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2 text-xs font-bold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer shadow-xs text-center"
                >
                  Tambah Barang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Review & Action Request Detail */}
      {activeRequestDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-colors">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-teal-300 border border-slate-200 dark:border-slate-700">
                  {activeRequestDetail.request_no}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  Rincian Pengambilan Barang Karyawan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pemohon: <span className="text-slate-800 dark:text-slate-200 font-semibold">{activeRequestDetail.employee_name}</span> ({activeRequestDetail.department})
                </p>
              </div>
              <button
                onClick={() => setActiveRequestDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-950 dark:text-emerald-200 space-y-1">
              <div><strong>Status:</strong> {activeRequestDetail.status === "approved" ? "Disetujui Otomatis (Tanpa Persetujuan Admin)" : activeRequestDetail.status === "completed" ? "Selesai / Barang Telah Diambil" : activeRequestDetail.status}</div>
              <div><strong>Keperluan:</strong> {activeRequestDetail.purpose || "-"}</div>
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300 pt-0.5">
                ✓ Stok fisik barang pada master inventaris telah otomatis terpotong saat form diajukan.
              </div>
            </div>

            {/* Requested Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Daftar Barang ({activeRequestDetail.items?.length || 0})
              </h4>
              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/50">
                {activeRequestDetail.items?.map((it: any, i: number) => (
                  <div key={i} className="p-3 text-xs flex justify-between items-center">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{it.item_name}</div>
                      {it.notes && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">Catatan: {it.notes}</div>
                      )}
                    </div>
                    <div className="font-bold text-teal-800 dark:text-teal-300">
                      {it.quantity} {it.unit}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Approval Controls */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Catatan Pengelola Gudang / Logistik:
              </label>
              <input
                type="text"
                placeholder="Catatan dari pengelola (opsional)..."
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleUpdateRequestStatus("rejected")}
                disabled={actionLoading}
                className="w-full sm:w-auto px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60 transition-colors cursor-pointer disabled:opacity-50 text-center"
                title="Batalkan pengajuan dan kembalikan stok fisik ke gudang"
              >
                Batalkan & Kembalikan Stok
              </button>

              <div className="flex gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleUpdateRequestStatus("completed")}
                  disabled={actionLoading}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-bold rounded-lg bg-teal-800 hover:bg-teal-900 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer disabled:opacity-50 shadow-xs text-center"
                >
                  Tandai Selesai / Barang Telah Diambil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Sheet 2 DPP & PPN 12% Calculator */}
      {showTaxModal && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-md w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-400 text-xs font-bold">
                  <Calculator className="w-4 h-4" />
                  <span>Kalkulator DPP & PPN 12% (Sheet 2)</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">Konversi Harga & Pajak Pengadaan</h3>
              </div>
              <button
                onClick={() => setShowTaxModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Harga Satuan Barang (Input Harga Rp):
                </label>
                <input
                  type="number"
                  value={taxInputPrice}
                  onChange={(e) => setTaxInputPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all font-mono"
                />
              </div>

              <div className="p-4 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">DPP (11/12):</span>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">{formatRupiah(taxResults.dpp)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">PPN 12%:</span>
                  <span className="font-bold text-teal-700 dark:text-teal-400 font-mono">{formatRupiah(taxResults.ppn)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-teal-200 dark:border-teal-800/60 text-sm font-extrabold text-teal-950 dark:text-teal-200">
                  <span>Harga Setelah PPN:</span>
                  <span className="text-emerald-800 dark:text-emerald-400 font-mono">{formatRupiah(taxResults.totalPrice)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowTaxModal(false)}
                className="w-full sm:w-auto px-4 py-2 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer shadow-xs text-center"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
