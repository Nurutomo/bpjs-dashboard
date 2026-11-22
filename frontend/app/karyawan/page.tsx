"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  Plus,
  Minus,
  Trash2,
  Send,
  Package,
  CheckCircle2,
  Clock,
  ChevronLeft,
  Search,
  AlertCircle,
  FileText,
  RotateCcw,
  Sparkles,
  Layers,
  ArrowRight,
  Eye,
  X,
  ShoppingBag,
  Check,
  AlertTriangle,
  RefreshCw,
  Filter,
  Receipt,
  Copy,
  Calendar,
  User,
  Truck,
  Lock,
  ShieldCheck,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

interface InventoryOption {
  id: number;
  name: string;
  category_name: string;
  category_code: string;
  unit: string;
  ending_qty: number;
  status: string;
}

interface RequestItemInput {
  item_id: number | null;
  item_name: string;
  quantity: number;
  unit: string;
  notes: string;
  current_stock?: number;
  is_custom?: boolean;
}

interface SubmittedRequest {
  id: number;
  request_no: string;
  employee_name: string;
  department: string;
  request_date: string;
  purpose: string;
  status: "pending" | "approved" | "rejected" | "completed";
  created_at: string;
  total_items: number;
  total_quantity: number;
}

export default function KaryawanPortal() {
  const [activeTab, setActiveTab] = useState<"form" | "track" | "history">("form");

  // Tracking Resi State (seperti cek resi paket)
  const [trackingNumberInput, setTrackingNumberInput] = useState("");
  const [trackedRequest, setTrackedRequest] = useState<any | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [copiedResi, setCopiedResi] = useState(false);

  // Inventory items for selection
  const [availableItems, setAvailableItems] = useState<InventoryOption[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // Shopee Catalog Modal State
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("all");
  const [hideOutOfStock, setHideOutOfStock] = useState(false);

  // Form State
  const [employeeName, setEmployeeName] = useState("");
  const [manualDepartment, setManualDepartment] = useState("");
  const [requestDate, setRequestDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [purpose, setPurpose] = useState("");
  const [items, setItems] = useState<RequestItemInput[]>([]);

  // Toggle for custom item
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customItemName, setCustomItemName] = useState("");
  const [customItemQty, setCustomItemQty] = useState(1);
  const [customItemUnit, setCustomItemUnit] = useState("Buah");
  const [customItemNotes, setCustomItemNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successModalData, setSuccessModalData] = useState<{
    request_no: string;
    employee_name: string;
    department: string;
    total_items: number;
  } | null>(null);

  // LocalStorage Helpers for Request IDs (Privasi Karyawan)
  const STORAGE_KEY_REQUEST_IDS = "bpjs_karyawan_request_ids";

  const getStoredRequestIds = (): number[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY_REQUEST_IDS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map((x) => Number(x))
          .filter((n) => !isNaN(n) && n > 0);
      }
    } catch (err) {
      console.error("Gagal membaca ID riwayat dari localStorage:", err);
    }
    return [];
  };

  const saveStoredRequestIds = (ids: number[]) => {
    if (typeof window === "undefined") return;
    try {
      const uniqueIds = Array.from(new Set(ids.filter((n) => !isNaN(n) && n > 0)));
      localStorage.setItem(STORAGE_KEY_REQUEST_IDS, JSON.stringify(uniqueIds));
    } catch (err) {
      console.error("Gagal menyimpan ID riwayat ke localStorage:", err);
    }
  };

  const addStoredRequestId = (id: number) => {
    if (!id || isNaN(id) || id <= 0) return;
    const current = getStoredRequestIds();
    if (!current.includes(id)) {
      saveStoredRequestIds([id, ...current]);
    }
  };

  const removeStoredRequestId = (id: number) => {
    const current = getStoredRequestIds();
    saveStoredRequestIds(current.filter((x) => x !== id));
  };

  // History State
  const [requestsList, setRequestsList] = useState<SubmittedRequest[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [searchHistory, setSearchHistory] = useState("");
  const [activeDetailRequest, setActiveDetailRequest] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Manual Add / Import ID State (Untuk melihat punya orang lain atau sesi sebelumnya)
  const [manualAddIdInput, setManualAddIdInput] = useState("");
  const [manualAddLoading, setManualAddLoading] = useState(false);
  const [manualAddMsg, setManualAddMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Fetch available inventory items
  const loadAvailableItems = async () => {
    try {
      setLoadingItems(true);
      const res = await fetch("/api/items?limit=500&sortOrder=asc");
      if (res.ok) {
        const json = await res.json();
        setAvailableItems(
          json.data.map((i: any) => ({
            id: i.id,
            name: i.name,
            category_name: i.category_name,
            category_code: i.category_code,
            unit: i.unit,
            ending_qty: Number(i.ending_qty),
            status: i.status,
          }))
        );
      }
    } catch (err) {
      console.error("Gagal memuat daftar barang:", err);
    } finally {
      setLoadingItems(false);
    }
  };

  // Fetch submitted requests ONLY for IDs stored in localStorage (Privasi Terjaga)
  const loadRequestsHistory = async () => {
    try {
      setLoadingHistory(true);
      const storedIds = getStoredRequestIds();
      if (storedIds.length === 0) {
        setRequestsList([]);
        setLoadingHistory(false);
        return;
      }

      const res = await fetch(`/api/requests?ids=${storedIds.join(",")}`);
      if (res.ok) {
        const json = await res.json();
        const data: SubmittedRequest[] = json.data || [];
        // Pastikan hanya pengajuan dengan ID di localStorage yang ditampilkan
        const filtered = data.filter((r) => storedIds.includes(r.id));
        setRequestsList(filtered);
      }
    } catch (err) {
      console.error("Gagal memuat riwayat permintaan:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleAddIdToHistory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = manualAddIdInput.trim();
    if (!query) return;

    try {
      setManualAddLoading(true);
      setManualAddMsg(null);
      const res = await fetch(`/api/requests/${encodeURIComponent(query)}`);
      const json = await res.json();
      if (!res.ok || !json.data) {
        setManualAddMsg({
          type: "error",
          text: json.error || `Pengajuan "${query}" tidak ditemukan. Pastikan nomor ID atau Resi benar.`,
        });
        return;
      }

      const reqId = Number(json.data.id);
      addStoredRequestId(reqId);
      await loadRequestsHistory();
      setManualAddIdInput("");
      setManualAddMsg({
        type: "success",
        text: `Berhasil menambahkan ${json.data.request_no} (${json.data.employee_name}) ke riwayat perangkat ini.`,
      });
      setTimeout(() => setManualAddMsg(null), 4000);
    } catch (err) {
      console.error(err);
      setManualAddMsg({
        type: "error",
        text: "Gagal menghubungkan ke server untuk memvalidasi ID pengajuan.",
      });
    } finally {
      setManualAddLoading(false);
    }
  };

  const handleRemoveFromHistory = (id: number, reqNo: string) => {
    if (typeof window !== "undefined" && window.confirm(`Hapus pengajuan ${reqNo} dari daftar riwayat perangkat ini? (Data tetap aman di database pusat)`)) {
      removeStoredRequestId(id);
      setRequestsList((prev) => prev.filter((r) => r.id !== id));
    }
  };

  useEffect(() => {
    loadAvailableItems();
    loadRequestsHistory();
  }, []);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, { total: number; inStock: number }> = {
      all: { total: availableItems.length, inStock: 0 },
    };
    availableItems.forEach((it) => {
      const cat = it.category_name;
      if (!counts[cat]) {
        counts[cat] = { total: 0, inStock: 0 };
      }
      counts[cat].total += 1;
      if (it.ending_qty > 0) {
        counts[cat].inStock += 1;
        counts.all.inStock += 1;
      }
    });
    return counts;
  }, [availableItems]);

  // Unique category names
  const categoryNames = useMemo(() => {
    const names = Array.from(new Set(availableItems.map((i) => i.category_name)));
    return names.sort();
  }, [availableItems]);

  // Filtered items in Shopee catalog
  const filteredCatalogItems = useMemo(() => {
    return availableItems.filter((item) => {
      const matchesSearch =
        !catalogSearch.trim() ||
        item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        item.unit.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        item.category_name.toLowerCase().includes(catalogSearch.toLowerCase());

      const matchesCat =
        catalogCategory === "all" || item.category_name === catalogCategory;

      const matchesStock = !hideOutOfStock || item.ending_qty > 0;

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [availableItems, catalogSearch, catalogCategory, hideOutOfStock]);

  // Check if item is already in request
  const getItemQuantityInCart = (itemId: number) => {
    const found = items.find((it) => it.item_id === itemId);
    return found ? found.quantity : 0;
  };

  // Shopee Item Selection Handlers
  const handleToggleSelectFromCatalog = (option: InventoryOption) => {
    if (option.ending_qty <= 0) return; // Prevent empty stock selection

    setItems((prev) => {
      const existingIndex = prev.findIndex((it) => it.item_id === option.id);
      if (existingIndex >= 0) {
        // If already selected, remove it (or keep it)
        return prev.filter((_, idx) => idx !== existingIndex);
      } else {
        // Add new item with quantity 1
        return [
          ...prev,
          {
            item_id: option.id,
            item_name: option.name,
            quantity: 1,
            unit: option.unit,
            notes: "",
            current_stock: option.ending_qty,
          },
        ];
      }
    });
  };

  const handleUpdateItemQuantity = (itemId: number, newQty: number) => {
    const targetItem = availableItems.find((it) => it.id === itemId);
    const maxStock = targetItem ? targetItem.ending_qty : 9999;

    setItems((prev) => {
      if (newQty <= 0) {
        // Remove item if quantity reduced to 0
        return prev.filter((it) => it.item_id !== itemId);
      }

      const clampedQty = Math.min(newQty, maxStock);
      return prev.map((it) => {
        if (it.item_id === itemId) {
          return { ...it, quantity: clampedQty };
        }
        return it;
      });
    });
  };

  const handleIncrementQuantity = (itemId: number) => {
    const targetItem = availableItems.find((it) => it.id === itemId);
    const maxStock = targetItem ? targetItem.ending_qty : 9999;
    const currentQty = getItemQuantityInCart(itemId);

    if (currentQty < maxStock) {
      if (currentQty === 0) {
        if (targetItem && targetItem.ending_qty > 0) {
          handleToggleSelectFromCatalog(targetItem);
        }
      } else {
        handleUpdateItemQuantity(itemId, currentQty + 1);
      }
    }
  };

  const handleDecrementQuantity = (itemId: number) => {
    const currentQty = getItemQuantityInCart(itemId);
    if (currentQty > 1) {
      handleUpdateItemQuantity(itemId, currentQty - 1);
    } else if (currentQty === 1) {
      // Remove from cart
      setItems((prev) => prev.filter((it) => it.item_id !== itemId));
    }
  };

  // Form row notes change
  const handleItemNotesChange = (index: number, notes: string) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], notes };
      return copy;
    });
  };

  // Form row direct quantity change
  const handleRowQuantityChange = (index: number, rawValue: number) => {
    setItems((prev) => {
      const copy = [...prev];
      const row = copy[index];
      const maxStock = row.current_stock !== undefined ? row.current_stock : 9999;
      const validQty = Math.max(1, Math.min(Number(rawValue) || 1, maxStock));
      copy[index] = { ...row, quantity: validQty };
      return copy;
    });
  };

  // Remove single row from form
  const handleRemoveRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Add custom unlisted item
  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItemName.trim()) return;

    setItems((prev) => [
      ...prev,
      {
        item_id: null,
        item_name: customItemName.trim(),
        quantity: Math.max(1, Number(customItemQty) || 1),
        unit: customItemUnit.trim() || "Buah",
        notes: customItemNotes.trim(),
        is_custom: true,
      },
    ]);

    setCustomItemName("");
    setCustomItemQty(1);
    setCustomItemNotes("");
    setShowCustomInput(false);
  };

  // Reset entire form
  const handleResetForm = () => {
    setEmployeeName("");
    setManualDepartment("");
    setRequestDate(new Date().toISOString().slice(0, 10));
    setPurpose("");
    setItems([]);
    setErrorMsg("");
    setShowCustomInput(false);
  };

  // Handle Form Submission with validations
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!employeeName.trim()) {
      setErrorMsg("Nama Karyawan / Pemohon wajib diisi.");
      return;
    }

    const finalDepartment = manualDepartment.trim();

    if (!finalDepartment) {
      setErrorMsg("Unit Kerja / Bagian wajib dipilih atau diisi manual.");
      return;
    }

    if (items.length === 0) {
      setErrorMsg("Belum ada barang yang dipilih. Silakan pilih minimal 1 barang dari katalog persediaan.");
      return;
    }

    // Check if any item has 0 stock or exceeds available stock
    for (const it of items) {
      if (it.current_stock !== undefined && it.current_stock <= 0) {
        setErrorMsg(
          `Barang "${it.item_name}" saat ini memiliki stok 0 (habis). Silakan hapus barang tersebut dari daftar sebelum mengajukan.`
        );
        return;
      }
      if (it.current_stock !== undefined && it.quantity > it.current_stock) {
        setErrorMsg(
          `Kuantitas untuk "${it.item_name}" (${it.quantity} ${it.unit}) melebihi stok yang tersedia (${it.current_stock} ${it.unit}).`
        );
        return;
      }
      if (!it.quantity || it.quantity <= 0) {
        setErrorMsg(`Jumlah untuk "${it.item_name}" harus lebih dari 0.`);
        return;
      }
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_name: employeeName.trim(),
          department: finalDepartment,
          request_date: requestDate,
          purpose: purpose.trim(),
          items: items.map((it) => ({
            item_id: it.item_id,
            item_name: it.item_name,
            quantity: it.quantity,
            unit: it.unit,
            notes: it.notes,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal mengajukan permintaan barang.");
        return;
      }

      // Success: Simpan ID pengajuan baru ke localStorage perangkat ini
      if (json.data?.id) {
        addStoredRequestId(Number(json.data.id));
      }

      setSuccessModalData({
        request_no: json.data.request_no,
        employee_name: employeeName.trim(),
        department: finalDepartment,
        total_items: items.length,
      });

      // Reset form & reload fresh inventory stock & riwayat lokal
      handleResetForm();
      loadRequestsHistory();
      loadAvailableItems();
    } catch (err) {
      console.error(err);
      setErrorMsg("Terjadi gangguan koneksi ke server. Pastikan server backend sedang aktif.");
    } finally {
      setSubmitting(false);
    }
  };

  // Open Request Detail modal
  const handleOpenDetail = async (requestId: number) => {
    try {
      setDetailLoading(true);
      const res = await fetch(`/api/requests/${requestId}`);
      if (res.ok) {
        const json = await res.json();
        setActiveDetailRequest(json.data);
      } else {
        alert("Gagal memuat rincian permintaan barang.");
      }
    } catch (err) {
      console.error("Gagal memuat detail permintaan:", err);
      alert("Terjadi kesalahan saat mengambil rincian data.");
    } finally {
      setDetailLoading(false);
    }
  };

  // Track Request by No. Resi / Pengajuan (seperti cek resi paket)
  const handleTrackRequest = async (searchNo?: string) => {
    const targetNo = (searchNo || trackingNumberInput).trim();
    if (!targetNo) {
      setTrackingError("Silakan masukkan nomor pengajuan / resi Anda.");
      return;
    }

    try {
      setTrackingLoading(true);
      setTrackingError("");
      const res = await fetch(`/api/requests/${encodeURIComponent(targetNo)}`);
      const json = await res.json();
      if (!res.ok) {
        setTrackedRequest(null);
        setTrackingError(
          json.error || "Nomor pengajuan tidak ditemukan. Periksa kembali nomor resi yang Anda masukkan."
        );
        return;
      }
      setTrackedRequest(json.data);
      setTrackingNumberInput(json.data.request_no);
    } catch (err) {
      console.error("Gagal melacak nomor resi:", err);
      setTrackingError("Terjadi gangguan koneksi saat mencari nomor resi pengajuan.");
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleOpenTrackingForNo = (reqNo: string) => {
    setTrackingNumberInput(reqNo);
    setActiveTab("track");
    handleTrackRequest(reqNo);
  };

  const handleCopyResi = (text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedResi(true);
      setTimeout(() => setCopiedResi(false), 2000);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>Disetujui Otomatis</span>
          </span>
        );
      case "completed":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-300 dark:border-blue-800 inline-flex items-center gap-1">
            <Package className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            <span>Selesai / Diambil</span>
          </span>
        );
      case "rejected":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            Dibatalkan / Ditolak
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>Disetujui Otomatis</span>
          </span>
        );
    }
  };

  // Total quantity of selected items
  const totalSelectedQty = items.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 font-sans antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-[3.75rem] py-2 sm:h-18 sm:py-0 gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                href="/"
                className="p-1.5 sm:p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                title="Kembali ke Beranda"
              >
                <ChevronLeft className="w-5 h-5" />
              </Link>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-700/20 shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="font-extrabold text-xs sm:text-sm tracking-tight text-emerald-800 dark:text-emerald-400 uppercase shrink-0">
                    BPJS
                  </span>
                  <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 truncate">
                    Portal Karyawan
                  </span>
                </div>
                <h1 className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 truncate">
                  Formulir Permintaan & Pengambilan Barang Operasional
                </h1>
              </div>
            </div>

            {/* Quick Switch to Admin & Theme Toggle */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ThemeToggle size="sm" />
              <Link
                href="/admin"
                className="text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <span className="hidden sm:inline">Masuk ke Admin &rarr;</span>
                <span className="sm:hidden">Admin &rarr;</span>
              </Link>
            </div>
          </div>

          {/* Sub Navigation */}
          <div className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0 flex gap-1.5 sm:gap-2 border-t border-slate-100 dark:border-slate-800 py-1.5 text-xs font-medium overflow-x-auto no-scrollbar scroll-smooth">
            <button
              type="button"
              onClick={() => setActiveTab("form")}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                activeTab === "form"
                  ? "bg-emerald-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Input Permintaan Baru</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("track")}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                activeTab === "track"
                  ? "bg-emerald-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Lacak Resi Pengajuan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("history");
                loadRequestsHistory();
              }}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                activeTab === "history"
                  ? "bg-emerald-600 text-white font-semibold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Daftar Pengajuan ({requestsList.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
        {activeTab === "form" && (
          <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-transparent dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-transparent">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                    Formulir Permintaan & Pengambilan Barang Kantor
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1">
                    Isi data karyawan dan pilih barang kebutuhan operasional yang akan diajukan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(true)}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer w-full sm:w-auto shrink-0"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Katalog Barang</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 sm:space-y-6">
              {/* Notice Banner: No admin approval required */}
              <div className="p-3 sm:p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <span className="font-bold">Pengambilan Langsung:</span>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-emerald-800 dark:text-emerald-300">
                    <li>Permintaan disetujui otomatis tanpa persetujuan admin.</li>
                    <li>Stok gudang dialokasikan setelah permintaan dikirim.</li>
                    <li>Barang siap diambil di unit logistik/persediaan.</li>
                  </ul>
                </div>
              </div>

              {/* Alert Error */}
              {errorMsg && (
                <div className="p-3.5 sm:p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMsg("")}
                    className="text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Requester Information */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Karyawan / Pemohon <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                  />
                </div>

                {/* Unit Kerja with Manual Input Option */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Unit Kerja / Bagian <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ketik unit kerja / bagian Anda"
                    value={manualDepartment}
                    onChange={(e) => setManualDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tanggal Pengambilan
                  </label>
                  <input
                    type="date"
                    value={requestDate}
                    onChange={(e) => setRequestDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer transition-colors [color-scheme:light] dark:[color-scheme:dark]"
                  />
                </div>
              </div>

              {/* Purpose / Keperluan */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Keperluan / Catatan Permintaan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Keperluan cetak formulir pendaftaran peserta & ATK loket pelayanan"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                />
              </div>

              {/* Multiple items selection section */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Daftar Barang yang Dipilih (Multiple Items)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Pilihan barang dengan indikator stok aktual gudang. Barang habis tidak dapat dipilih.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ul className="list-disc pl-4 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      <li>{items.length} Jenis Barang</li>
                      <li>{totalSelectedQty} Unit</li>
                    </ul>
                    <button
                      type="button"
                      onClick={() => setShowCatalogModal(true)}
                      className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Tambah dari Katalog</span>
                    </button>
                  </div>
                </div>

                {/* Selected Items List (Shopee Cart-style) */}
                {items.length === 0 ? (
                  <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        Belum ada barang yang dipilih
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Klik tombol di bawah untuk membuka katalog inventaris dan memilih barang.
                      </p>
                    </div>
                    <div className="pt-2 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCatalogModal(true)}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer transition-all"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Buka Katalog Barang</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((item, idx) => (
                      <div
                        key={item.item_id ? `item-${item.item_id}` : `custom-${idx}`}
                        className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300 dark:hover:border-emerald-600/50 shadow-xs transition-all space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-2">
                          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 break-words">
                                {item.item_name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                                <span>Satuan: <strong className="text-slate-700 dark:text-slate-300">{item.unit}</strong></span>
                                {item.current_stock !== undefined && (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                                      item.current_stock > 2
                                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                        : item.current_stock > 0
                                        ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                        : "bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                                    }`}
                                  >
                                    Stok Gudang: {item.current_stock} {item.unit}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Shopee-style Stepper & Delete */}
                          <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                            {/* Shopee Stepper */}
                            <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800 shadow-2xs">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.item_id) {
                                    handleDecrementQuantity(item.item_id);
                                  } else {
                                    handleRowQuantityChange(idx, item.quantity - 1);
                                  }
                                }}
                                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-slate-200 dark:active:bg-slate-600 transition-colors cursor-pointer"
                                title="Kurangi kuantitas"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                min="1"
                                max={item.current_stock || 9999}
                                value={item.quantity}
                                onChange={(e) =>
                                  handleRowQuantityChange(idx, Number(e.target.value))
                                }
                                className="w-12 h-9 sm:h-8 text-center text-xs font-bold text-slate-900 dark:text-slate-100 border-x border-slate-300 dark:border-slate-700 dark:bg-slate-800 focus:outline-hidden focus:bg-emerald-50/50 dark:focus:bg-slate-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                disabled={
                                  item.current_stock !== undefined &&
                                  item.quantity >= item.current_stock
                                }
                                onClick={() => {
                                  if (item.item_id) {
                                    handleIncrementQuantity(item.item_id);
                                  } else {
                                    handleRowQuantityChange(idx, item.quantity + 1);
                                  }
                                }}
                                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-slate-200 dark:active:bg-slate-600 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                title={
                                  item.current_stock !== undefined &&
                                  item.quantity >= item.current_stock
                                    ? `Maksimal stok tercapai (${item.current_stock} ${item.unit})`
                                    : "Tambah kuantitas"
                                }
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                              title="Hapus dari daftar permintaan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Notes input */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                          <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                            Catatan:
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Loket pelayanan / warna tinta / ukuran spesifik"
                            value={item.notes}
                            onChange={(e) => handleItemNotesChange(idx, e.target.value)}
                            className="w-full px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-emerald-500 bg-slate-50/60 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                          />
                        </div>

                        {/* Max stock warning */}
                        {item.current_stock !== undefined && item.quantity >= item.current_stock && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1 font-medium bg-amber-50/80 dark:bg-amber-950/40 px-2.5 py-1 rounded-md border border-amber-200 dark:border-amber-800/60">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>
                              Kuantitas telah mencapai batas maksimum stok fisik yang tersedia ({item.current_stock} {item.unit}).
                            </span>
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Quick Add More button */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowCatalogModal(true)}
                        className="flex-1 py-3 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-700/60 hover:border-emerald-500 dark:hover:border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>+ Tambah Barang Lainnya dari Katalog</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowCustomInput(!showCustomInput)}
                        className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Input Barang Manual</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Custom Item Drawer / Input */}
                {showCustomInput && (
                  <div className="p-4 rounded-xl border border-dashed border-teal-300 dark:border-teal-700/60 bg-teal-50/30 dark:bg-teal-950/30 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-teal-900 dark:text-teal-200">
                      <span>Input Barang Manual (Jika belum terdaftar di inventaris)</span>
                      <button
                        type="button"
                        onClick={() => setShowCustomInput(false)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Nama Barang *
                        </label>
                        <input
                          type="text"
                          placeholder="Nama barang..."
                          value={customItemName}
                          onChange={(e) => setCustomItemName(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Jumlah *
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={customItemQty}
                          onChange={(e) =>
                            setCustomItemQty(Math.max(1, Number(e.target.value)))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-right font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Satuan
                        </label>
                        <input
                          type="text"
                          placeholder="Buah"
                          value={customItemUnit}
                          onChange={(e) => setCustomItemUnit(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Catatan
                        </label>
                        <input
                          type="text"
                          placeholder="Spesifikasi / tipe"
                          value={customItemNotes}
                          onChange={(e) => setCustomItemNotes(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowCustomInput(false)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleAddCustomItem}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors"
                      >
                        Tambahkan Barang Ini
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors text-center"
                >
                  Reset Form
                </button>

                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="w-full sm:w-auto px-6 py-3 sm:py-2.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? "Mengirimkan Permintaan..."
                      : `Ajukan & Ambil Barang (${items.length} Macam)`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: TRACK RESI (CEK STATUS PENGAMBILAN BARANG ALA RESI PAKET) */}
        {activeTab === "track" && (
          <div className="space-y-6">
            {/* Search Box Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 shadow-xs text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-xs">
                <Receipt className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Lacak Resi & Status Pengambilan Barang
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Masukkan Nomor Resi/Pengajuan yang Anda terima untuk memuat data barang dan memantau status serah terima barang di gudang.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleTrackRequest();
                }}
                className="max-w-xl mx-auto flex flex-col sm:flex-row gap-2 pt-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="Masukkan Nomor Resi (contoh: REQ-202610-0005)..."
                    value={trackingNumberInput}
                    onChange={(e) => setTrackingNumberInput(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 rounded-xl border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 transition-all uppercase placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={trackingLoading || !trackingNumberInput.trim()}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all shrink-0"
                >
                  {trackingLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>{trackingLoading ? "Memuat..." : "Lacak Resi"}</span>
                </button>
              </form>

              {/* Quick Tracking Resi - Hanya menampilkan pengajuan dari localStorage (Privasi) */}
              {requestsList.length > 0 ? (
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="text-[11px] font-medium flex items-center gap-1 text-slate-700 dark:text-slate-300">
                    <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Resi Anda di Perangkat Ini:</span>
                  </span>
                  {requestsList.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleOpenTrackingForNo(r.request_no)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-800 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-700 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-bold border border-slate-200 dark:border-slate-700 transition-all cursor-pointer flex items-center gap-1"
                      title={`Lacak resi saya: ${r.request_no}`}
                    >
                      <span>{r.request_no}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-slate-800/50 py-1.5 px-3 rounded-xl max-w-lg mx-auto border border-slate-200 dark:border-slate-800">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Privasi Terjaga: Pengajuan orang lain tidak ditampilkan. Masukkan No. Resi atau ID untuk melacak.</span>
                </div>
              )}

              {/* Error Message */}
              {trackingError && (
                <div className="max-w-xl mx-auto p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>{trackingError}</span>
                </div>
              )}
            </div>

            {/* Tracked Request Resi Card */}
            {trackedRequest ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-in fade-in duration-300">
                {/* Resi Ticket Header */}
                <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-slate-50 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="px-2 py-0.5 rounded-md font-bold text-[10px] bg-emerald-600 text-white uppercase tracking-wider">
                          Resi Resmi Pengambilan Barang
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Diajukan: {new Date(trackedRequest.created_at).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-mono font-extrabold text-slate-900 dark:text-slate-100 tracking-tight flex flex-wrap items-center gap-2 sm:gap-3">
                        <span>{trackedRequest.request_no}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyResi(trackedRequest.request_no)}
                          className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 text-xs flex items-center gap-1 font-sans font-medium transition-colors cursor-pointer"
                          title="Salin Nomor Resi"
                        >
                          {copiedResi ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">Tersalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[11px]">Salin</span>
                            </>
                          )}
                        </button>
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {getStoredRequestIds().includes(Number(trackedRequest.id)) ? (
                        <span className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 text-xs font-semibold flex items-center gap-1.5 shadow-2xs">
                          <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="hidden sm:inline">Tersimpan di Riwayat Anda</span>
                          <span className="sm:hidden">Tersimpan</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            addStoredRequestId(Number(trackedRequest.id));
                            loadRequestsHistory();
                          }}
                          className="px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        >
                          <Bookmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Simpan ke Riwayat Saya</span>
                        </button>
                      )}

                    </div>
                  </div>
                </div>

                {/* Visual Parcel-Style Tracking Progress Stepper */}
                <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Lacak Status Proses Barang (Timeline)</span>
                  </h4>

                  {/* Stepper Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    {/* Step 1: Diajukan */}
                    <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-1">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>1. Permintaan Dibuat</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Oleh: {trackedRequest.employee_name}
                      </p>
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">
                        {new Date(trackedRequest.created_at).toLocaleDateString("id-ID")}
                      </div>
                    </div>

                    {/* Step 2: Persetujuan Otomatis */}
                    <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-1">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>2. Disetujui Otomatis</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Tanpa perlu approval admin
                      </p>
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        Sistem Otomatis Aktif
                      </div>
                    </div>

                    {/* Step 3: Alokasi Stok */}
                    <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-1">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>3. Stok Gudang Dipotong</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {trackedRequest.items?.length || 0} Macam barang dialokasikan
                      </p>
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        Stok Fisik Aman
                      </div>
                    </div>

                    {/* Step 4: Status Pengambilan Fisik */}
                    <div
                      className={`p-3.5 rounded-xl border space-y-1 ${
                        trackedRequest.status === "completed"
                          ? "border-blue-300 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300"
                          : trackedRequest.status === "rejected"
                          ? "border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/50 text-rose-900 dark:text-rose-300"
                          : "border-emerald-400 dark:border-emerald-500/70 bg-emerald-50/50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20 dark:ring-emerald-500/30 text-emerald-950 dark:text-emerald-200"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold">
                        {trackedRequest.status === "completed" ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span>4. Selesai Diambil</span>
                          </>
                        ) : trackedRequest.status === "rejected" ? (
                          <>
                            <X className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            <span>4. Dibatalkan</span>
                          </>
                        ) : (
                          <>
                            <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 animate-pulse" />
                            <span className="text-emerald-800 dark:text-emerald-300">4. Siap Diambil di Gudang</span>
                          </>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {trackedRequest.status === "completed"
                          ? "Barang telah diserahterimakan"
                          : trackedRequest.status === "rejected"
                          ? "Permintaan dibatalkan"
                          : "Tunjukkan nomor resi ke petugas logistik"}
                      </p>
                      <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Lokasi: Gudang KC Surabaya
                      </div>
                    </div>
                  </div>
                </div>

                {/* Requester & Department Details */}
                <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Nama Pemohon:</span>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                      <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      <span>{trackedRequest.employee_name}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Unit Kerja / Bagian:</span>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      <span>{trackedRequest.department}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Tanggal Pengambilan:</span>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      <span>
                        {trackedRequest.request_date
                          ? new Date(trackedRequest.request_date).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })
                          : "-"}
                      </span>
                    </div>
                  </div>

                  {trackedRequest.purpose && (
                    <div className="sm:col-span-3 pt-2 text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800">
                      <strong className="text-slate-700 dark:text-slate-200">Keperluan:</strong> {trackedRequest.purpose}
                    </div>
                  )}
                </div>

                {/* Items List in Resi */}
                <div className="p-4 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Rincian Barang ({trackedRequest.items?.length || 0} Macam)
                    </h4>
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                      Total: {trackedRequest.items?.reduce((acc: number, it: any) => acc + Number(it.quantity || 0), 0)} Unit
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                    {trackedRequest.items?.map((it: any, i: number) => (
                      <div
                        key={i}
                        className="p-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100">{it.item_name}</div>
                            {it.notes && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                Catatan: <em>{it.notes}</em>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-extrabold text-sm text-emerald-800 dark:text-emerald-400">
                            {it.quantity} {it.unit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Warehouse Pickup Note Box */}
                  <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      <span>Petunjuk Pengambilan di Gudang:</span>
                    </div>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                      Silakan datang ke Unit Pengendalian Operasional & Logistik KC Surabaya dengan menyebutkan Nomor Resi <strong>{trackedRequest.request_no}</strong> kepada petugas untuk serah terima barang.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* Prompt when no resi is loaded yet */
              <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center">
                  <Package className="w-6 h-6" />
                </div>
                <div className="max-w-sm mx-auto">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Belum Ada Resi yang Dimuat
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Ketik ID atau nomor pengajuan di atas untuk melihat status dan rincian pengajuan.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HISTORY VIEW */}
        {activeTab === "history" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      Daftar Pengajuan Saya
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <Lock className="w-2.5 h-2.5" />
                      Privat (LocalStorage)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Menampilkan riwayat yang diajukan dari perangkat ini. Pengajuan orang lain bersifat rahasia dan wajib diakses melalui nomor ID.
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:flex-initial">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Cari dalam riwayat saya..."
                      value={searchHistory}
                      onChange={(e) => setSearchHistory(e.target.value)}
                      className="w-full sm:w-56 pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={loadRequestsHistory}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    title="Muat Ulang Riwayat"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingHistory ? "animate-spin" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Manual Add ID Input Form (untuk melihat punya orang lain atau sesi sebelumnya) */}
              <form
                onSubmit={handleAddIdToHistory}
                className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Punya nomor ID pengajuan lain? Masukkan ID untuk menambahkan ke riwayat perangkat ini:</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Contoh: REQ-202610-0005 atau ID: 5"
                    value={manualAddIdInput}
                    onChange={(e) => setManualAddIdInput(e.target.value)}
                    className="w-full sm:w-60 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={manualAddLoading || !manualAddIdInput.trim()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer flex items-center gap-1"
                  >
                    {manualAddLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Tambah ID</span>
                  </button>
                </div>
              </form>

              {manualAddMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                    manualAddMsg.type === "success"
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                      : "bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                  }`}
                >
                  {manualAddMsg.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span>{manualAddMsg.text}</span>
                </div>
              )}
            </div>

            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">No. Pengajuan</th>
                    <th className="py-3 px-4">Nama Pemohon</th>
                    <th className="py-3 px-4">Unit Kerja</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4 text-center">Jumlah Item</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loadingHistory ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400 dark:text-slate-500">
                        Memuat riwayat pengajuan...
                      </td>
                    </tr>
                  ) : requestsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 px-4 text-center">
                        <div className="max-w-md mx-auto space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center">
                            <Lock className="w-6 h-6" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              Belum Ada Riwayat Pengajuan di Perangkat Ini
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              Demi menjaga kerahasiaan data, sistem menyimpan riwayat pengajuan hanya pada browser perangkat Anda. Pengajuan orang lain tidak dapat dilihat tanpa memasukkan nomor ID secara langsung.
                            </p>
                          </div>
                          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab("form")}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Ajukan Permintaan Baru</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab("track")}
                              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-colors"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>Lacak via Nomor ID</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    requestsList
                      .filter(
                        (r) =>
                          !searchHistory ||
                          r.request_no.toLowerCase().includes(searchHistory.toLowerCase()) ||
                          r.employee_name.toLowerCase().includes(searchHistory.toLowerCase()) ||
                          r.department.toLowerCase().includes(searchHistory.toLowerCase())
                      )
                      .map((req) => (
                        <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 even:bg-slate-50/40 dark:even:bg-slate-800/20 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                            <button
                              type="button"
                              onClick={() => handleOpenTrackingForNo(req.request_no)}
                              className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-300 hover:underline cursor-pointer flex items-center gap-1 text-left"
                              title="Klik untuk memuat dan melacak resi pengajuan ini"
                            >
                              <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>{req.request_no}</span>
                            </button>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                            {req.employee_name}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{req.department}</td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                            {req.request_date
                              ? new Date(req.request_date).toLocaleDateString("id-ID")
                              : "-"}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {req.total_items} Barang
                            </span>{" "}
                            <span className="text-slate-400 dark:text-slate-500">({req.total_quantity} Unit)</span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {getStatusBadge(req.status)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenTrackingForNo(req.request_no)}
                                className="px-2 py-1 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 transition-colors cursor-pointer flex items-center gap-1 font-semibold text-[11px]"
                                title="Lacak resi pengajuan ini"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                                <span>Lacak Resi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDetail(req.id)}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Lihat modal detail"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveFromHistory(req.id, req.request_no)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                                title="Hapus dari daftar riwayat perangkat ini"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* SHOPEE-STYLE MULTI-ITEM CATALOG SELECTION MODAL */}
      {showCatalogModal && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-4xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in duration-200">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-slate-50 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
                  <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    Katalog Inventaris Persediaan
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                    Pilih barang dan atur kuantitas.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCatalogModal(false)}
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors shrink-0"
                title="Tutup dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 space-y-3 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 justify-between">
                {/* Search input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Cari nama barang atau satuan..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 transition-colors"
                  />
                  {catalogSearch && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch("")}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Hide out-of-stock toggle */}
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hideOutOfStock}
                    onChange={(e) => setHideOutOfStock(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 dark:bg-slate-800 dark:border-slate-700"
                  />
                  <span>Sembunyikan Stok Habis</span>
                </label>
              </div>

              {/* Category Pills (Shopee style tabs) */}
              <div className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0 flex gap-1.5 overflow-x-auto no-scrollbar scroll-smooth pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setCatalogCategory("all")}
                  className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    catalogCategory === "all"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  Semua ({availableItems.length})
                </button>
                {categoryNames.map((cat) => {
                  const info = categoryCounts[cat] || { total: 0, inStock: 0 };
                  const isSelected = catalogCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {cat} ({info.total})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shopee Products Grid */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
              {loadingItems ? (
                <div className="py-20 text-center space-y-2 text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-600" />
                  <p className="text-xs">Memuat katalog persediaan...</p>
                </div>
              ) : filteredCatalogItems.length === 0 ? (
                <div className="py-20 text-center text-slate-500 dark:text-slate-400 space-y-2">
                  <Package className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-semibold">Tidak ada barang yang cocok dengan pencarian.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSearch("");
                      setCatalogCategory("all");
                      setHideOutOfStock(false);
                    }}
                    className="text-xs text-emerald-700 dark:text-emerald-400 font-bold underline"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                  {filteredCatalogItems.map((opt) => {
                    const isOutOfStock = opt.ending_qty <= 0;
                    const qtyInCart = getItemQuantityInCart(opt.id);
                    const isSelected = qtyInCart > 0;

                    // Color code categories
                    const catBadgeColor =
                      opt.category_name.includes("ATK")
                        ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                        : opt.category_name.includes("Cetakan")
                        ? "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800"
                        : opt.category_name.includes("Consumable")
                        ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800"
                        : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800";

                    return (
                      <div
                        key={opt.id}
                        className={`rounded-xl p-3.5 border transition-all flex flex-col justify-between ${
                          isOutOfStock
                            ? "bg-slate-100/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed"
                            : isSelected
                            ? "bg-emerald-50/40 dark:bg-emerald-950/30 border-emerald-500 shadow-xs ring-1 ring-emerald-500 dark:ring-emerald-500/50"
                            : "bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-500/60 hover:shadow-xs"
                        }`}
                      >
                        <div className="space-y-2">
                          {/* Top Badges */}
                          <div className="flex items-center justify-between text-[10px]">
                            <span
                              className={`px-2 py-0.5 rounded-md font-semibold border ${catBadgeColor}`}
                            >
                              {opt.category_name}
                            </span>

                            {/* Stock Indicator Badge */}
                            {isOutOfStock ? (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                                Stok Habis (0)
                              </span>
                            ) : opt.ending_qty <= 2 ? (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1">
                                <AlertTriangle className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                                <span>Sisa {opt.ending_qty} {opt.unit}</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                Stok: {opt.ending_qty} {opt.unit}
                              </span>
                            )}
                          </div>

                          {/* Item Name */}
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                              {opt.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Satuan: {opt.unit}
                            </div>
                          </div>
                        </div>

                        {/* Bottom Actions (Shopee Style) */}
                        <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                          {isOutOfStock ? (
                            <div className="w-full text-center py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-200/50 dark:bg-slate-800/60 rounded-lg cursor-not-allowed">
                              Tidak Dapat Dipilih
                            </div>
                          ) : isSelected ? (
                            /* Already Selected: Stepper */
                            <div className="w-full flex items-center justify-between">
                              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Terpilih</span>
                              </span>

                              <div className="flex items-center border border-emerald-400 dark:border-emerald-500/80 rounded-lg overflow-hidden bg-white dark:bg-slate-800 shadow-2xs">
                                <button
                                  type="button"
                                  onClick={() => handleDecrementQuantity(opt.id)}
                                  className="w-7 h-7 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 active:bg-emerald-100 dark:active:bg-emerald-900/60 cursor-pointer"
                                  title="Kurangi"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-8 text-center text-xs font-bold text-emerald-900 dark:text-emerald-300 border-x border-emerald-200 dark:border-emerald-700/60">
                                  {qtyInCart}
                                </span>
                                <button
                                  type="button"
                                  disabled={qtyInCart >= opt.ending_qty}
                                  onClick={() => handleIncrementQuantity(opt.id)}
                                  className="w-7 h-7 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 active:bg-emerald-100 dark:active:bg-emerald-900/60 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  title={
                                    qtyInCart >= opt.ending_qty
                                      ? "Maksimal stok tercapai"
                                      : "Tambah"
                                  }
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            /* Not Selected: Select Button */
                            <button
                              type="button"
                              onClick={() => handleToggleSelectFromCatalog(opt)}
                              className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Pilih Barang Ini</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Shopee-style Sticky Bottom Checkout/Selection Bar */}
            <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Barang yang Dipilih:</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {items.length} Macam Barang{" "}
                    <span className="text-emerald-700 dark:text-emerald-400">({totalSelectedQty} Unit)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setItems([])}
                    className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    Kosongkan Pilihan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  className="flex-1 sm:flex-none px-6 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>Selesai Memilih & Lanjutkan Form</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {successModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-md w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-800 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Permintaan Berhasil & Langsung Disetujui!</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Permintaan barang disetujui otomatis tanpa perlu persetujuan admin. Stok telah dialokasikan dan barang dapat segera diambil di logistik.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Nomor Pengajuan:</span>
                <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400">
                  {successModalData.request_no}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Status:</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  ✓ Disetujui Otomatis
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Nama Pemohon:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{successModalData.employee_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Unit Kerja:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{successModalData.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Jumlah Barang:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {successModalData.total_items} Jenis Barang
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/50 p-2 rounded-lg">
                📦 <strong>Petunjuk:</strong> Tunjukkan Nomor Pengajuan di atas kepada petugas gudang / logistik saat pengambilan fisik barang.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSuccessModalData(null);
                  setActiveTab("history");
                  loadRequestsHistory();
                }}
                className="px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                Lihat Daftar Pengajuan
              </button>
              <button
                type="button"
                onClick={() => setSuccessModalData(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Request Modal */}
      {activeDetailRequest && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {activeDetailRequest.request_no}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Detail Permintaan Barang
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pemohon: {activeDetailRequest.employee_name} ({activeDetailRequest.department})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDetailRequest(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Keperluan:</strong> {activeDetailRequest.purpose || "-"}
              </div>
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Status:</strong> {getStatusBadge(activeDetailRequest.status)}
              </div>
              {activeDetailRequest.notes && (
                <div>
                  <strong className="text-slate-700 dark:text-slate-200">Catatan Pengelola:</strong> {activeDetailRequest.notes}
                </div>
              )}
            </div>

            {/* Items List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rincian Barang ({activeDetailRequest.items?.length || 0})
              </h4>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {activeDetailRequest.items?.map((it: any, i: number) => (
                  <div key={i} className="p-3 text-xs flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{it.item_name}</div>
                      {it.notes && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">Catatan: {it.notes}</div>
                      )}
                    </div>
                    <div className="font-bold text-emerald-800 dark:text-emerald-400 text-right">
                      {it.quantity} {it.unit}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveDetailRequest(null)}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-100 hover:bg-slate-800 dark:hover:bg-slate-700 border border-transparent dark:border-slate-700 cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
