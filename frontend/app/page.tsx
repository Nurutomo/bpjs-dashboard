"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  ShieldCheck,
  ArrowRight,
  Package,
  Layers,
  FileCheck2,
  Sparkles,
  Lock,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function HomeSelection() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 text-white flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur px-4 sm:px-6 py-3.5 sm:py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-xs sm:text-sm tracking-wider uppercase text-emerald-400 shrink-0">
                  BPJS
                </span>
                <span className="text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 truncate">
                  KC Surabaya
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Sistem Pengelolaan Persediaan & Stock Opname
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="text-xs text-slate-400 hidden md:block">
              Periode: September 2026
            </div>
            <ThemeToggle size="sm" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-12 flex-1 flex flex-col justify-center">
        <div className="text-center space-y-2.5 sm:space-y-3 mb-6 sm:mb-12">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-[11px] sm:text-xs font-medium border border-white/10">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Portal Layanan Terpadu Logistik & Aset Kantor</span>
          </div>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white">
            E-STOP (Electronic Stock Opname)
          </h1>
          <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Silakan pilih portal layanan sesuai dengan kebutuhan Anda: input permintaan barang operasional atau kelola master data dan dashboard stock opname.
          </p>
        </div>

        {/* Portals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* 1. Karyawan Portal */}
          <Link
            href="/karyawan"
            className="group relative bg-white/5 hover:bg-white/10 border border-white/15 hover:border-emerald-500/50 rounded-2xl p-5 sm:p-8 transition-all duration-300 flex flex-col justify-between hover:shadow-2xl hover:shadow-emerald-500/10 hover:-translate-y-1 active:scale-[0.99]"
          >
            <div className="space-y-3.5 sm:space-y-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 group-hover:scale-110 transition-transform shrink-0">
                <Users className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div>
                <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Portal Pegawai
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-white mt-1 group-hover:text-emerald-300 transition-colors">
                  Akses Karyawan
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 sm:mt-2 leading-relaxed">
                  Formulir pengajuan dan permintaan barang operasional (ATK, Cetakan, Meterai, dan Consumable) dengan dukungan banyak barang sekaligus (multiple items).
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-1.5 sm:gap-2 text-[11px] text-slate-300">
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  📦 Multi-item Request
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  📋 Cek Sisa Stok Realtime
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  ⏱️ Tracking Status Pengajuan
                </span>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-3 sm:pt-4 border-t border-white/10 flex items-center justify-between text-emerald-400 font-semibold text-xs sm:text-sm group-hover:text-emerald-300">
              <span>Masuk ke Form Karyawan</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </div>
          </Link>

          {/* 2. Admin Portal */}
          <Link
            href="/admin"
            className="group relative bg-white/5 hover:bg-white/10 border border-white/15 hover:border-teal-500/50 rounded-2xl p-5 sm:p-8 transition-all duration-300 flex flex-col justify-between hover:shadow-2xl hover:shadow-teal-500/10 hover:-translate-y-1 active:scale-[0.99]"
          >
            <div className="space-y-3.5 sm:space-y-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30 group-hover:scale-110 transition-transform shrink-0">
                <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-teal-400">
                    Portal Pengelola
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <Lock className="w-2.5 h-2.5" />
                    Perlu Login
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white mt-1 group-hover:text-teal-300 transition-colors">
                  Akses Administrator
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 sm:mt-2 leading-relaxed">
                  Kelola master data persediaan, persetujuan permintaan karyawan, penyesuaian stok fisik, laporan audit, dan rekonsiliasi Stock Opname September 2026.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-1.5 sm:gap-2 text-[11px] text-slate-300">
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  🔐 Login Otentikasi Admin
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  📊 Dashboard Stock Opname
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  ✍️ Approval Permintaan
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                  🛠️ CRUD Data Persediaan
                </span>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-3 sm:pt-4 border-t border-white/10 flex items-center justify-between text-teal-400 font-semibold text-xs sm:text-sm group-hover:text-teal-300">
              <span>Login ke Portal Admin</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </div>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 px-4 sm:px-6 py-3.5 sm:py-4 text-center text-[11px] sm:text-xs text-slate-400">
        BPJS Kantor Cabang Surabaya • Sistem Informasi Persediaan Terintegrasi &copy; 2026
      </footer>
    </div>
  );
}
