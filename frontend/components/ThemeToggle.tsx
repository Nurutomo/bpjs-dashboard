"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon, Laptop } from "lucide-react";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeToggleProps {
  className?: string;
  showLabels?: boolean;
  size?: "sm" | "md";
}

export default function ThemeToggle({
  className = "",
  showLabels = true,
  size = "sm",
}: ThemeToggleProps) {
  const [theme, setTheme] = useState<ThemeMode>("system");

  // Apply theme to DOM and localStorage
  const applyTheme = (targetTheme: ThemeMode) => {
    if (typeof window === "undefined") return;

    try {
      localStorage.setItem("theme", targetTheme);
    } catch {}

    const isSystemDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldBeDark =
      targetTheme === "dark" || (targetTheme === "system" && isSystemDark);

    if (shouldBeDark) {
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.setAttribute("data-theme", "light");
    }

    setTheme(targetTheme);
  };

  useEffect(() => {
    let savedTheme: ThemeMode = "system";
    try {
      const stored = localStorage.getItem("theme");
      if (stored === "light" || stored === "dark" || stored === "system") {
        savedTheme = stored;
      }
    } catch {}

    setTheme(savedTheme);

    // Watch OS system preference changes
    const mediaQuery = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    if (!mediaQuery) return;

    const handleChange = (e: MediaQueryListEvent) => {
      let currentTheme: ThemeMode = "system";
      try {
        currentTheme = (localStorage.getItem("theme") as ThemeMode) || "system";
      } catch {}

      if (currentTheme === "system") {
        if (e.matches) {
          document.documentElement.classList.add("dark");
          document.documentElement.setAttribute("data-theme", "dark");
        } else {
          document.documentElement.classList.remove("dark");
          document.documentElement.setAttribute("data-theme", "light");
        }
      }
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
    } else if ((mediaQuery as any).addListener) {
      (mediaQuery as any).addListener(handleChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener("change", handleChange);
      } else if ((mediaQuery as any).removeListener) {
        (mediaQuery as any).removeListener(handleChange);
      }
    };
  }, []);

  const buttonSizeClass =
    size === "sm" ? "px-2 py-1 text-xs" : "px-2.5 py-1.5 text-xs sm:text-sm";

  return (
    <div
      className={`inline-flex items-center rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors ${className}`}
      role="group"
      aria-label="Pilih Mode Tema"
    >
      {/* Light Mode Button */}
      <button
        type="button"
        onClick={() => applyTheme("light")}
        title="Light Mode (Terang)"
        className={`flex items-center gap-1.5 rounded-md font-medium transition-all cursor-pointer ${buttonSizeClass} ${
          theme === "light"
            ? "bg-white text-amber-600 shadow-xs font-semibold"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
        {showLabels && <span className="hidden sm:inline">Light</span>}
      </button>

      {/* Dark / Night Mode Button */}
      <button
        type="button"
        onClick={() => applyTheme("dark")}
        title="Night Mode (Gelap)"
        className={`flex items-center gap-1.5 rounded-md font-medium transition-all cursor-pointer ${buttonSizeClass} ${
          theme === "dark"
            ? "bg-slate-900 text-teal-400 shadow-xs font-semibold ring-1 ring-teal-500/30"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
        {showLabels && <span className="hidden sm:inline">Night</span>}
      </button>

      {/* System Mode Button (DEFAULT) */}
      <button
        type="button"
        onClick={() => applyTheme("system")}
        title="System Mode (Mengikuti Pengaturan Perangkat/OS)"
        className={`flex items-center gap-1.5 rounded-md font-medium transition-all cursor-pointer ${buttonSizeClass} ${
          theme === "system"
            ? "bg-emerald-600 text-white shadow-xs font-semibold"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
        }`}
      >
        <Laptop className="w-3.5 h-3.5" />
        {showLabels && (
          <span className="hidden sm:inline">
            System
            <span className="text-[10px] ml-0.5 opacity-80">(Auto)</span>
          </span>
        )}
      </button>
    </div>
  );
}
