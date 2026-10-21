"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sun,
  Moon,
  ChevronRight,
  Menu,
  Target,
  FileSpreadsheet,
  Printer,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { useBrand } from "@/context/BrandContext";
import { useState, useEffect } from "react";
import { exportGeoRunToCsv, exportGeoRunToPdf } from "@/lib/export-utils";

const routeLabels: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/models": "Models Breakdown",
  "/dashboard/prompts": "Prompt Explorer",
  "/dashboard/competitors": "Competitor Intelligence",
  "/dashboard/actions": "Action Backlog",
  "/dashboard/settings": "Settings",
};

interface TopbarProps {
  onMobileMenuToggle: () => void;
  sidebarCollapsed: boolean;
}

export default function Topbar({ onMobileMenuToggle, sidebarCollapsed }: TopbarProps) {
  const pathname = usePathname();
  const { brandName, analysisResult, geoRunResult, isAnalyzed, clearBrandData } = useBrand();
  const [isDark, setIsDark] = useState(true);

  const visScore = geoRunResult?.visibilityScore?.overallScore ?? analysisResult?.overallScore ?? 0;
  const healthScore = geoRunResult?.healthScore?.overallScore ?? 0;
  const activeBrand = geoRunResult?.entityProfile?.brandName || brandName || "Brand";
  const activeProduct = geoRunResult?.entityProfile?.productName;

  // Get breadcrumb path segments
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((_, index) => {
    const href = "/" + segments.slice(0, index + 1).join("/");
    return {
      label: routeLabels[href] || segments[index].charAt(0).toUpperCase() + segments[index].slice(1),
      href,
      isLast: index === segments.length - 1,
    };
  });

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const html = document.documentElement;
    if (html.classList.contains("dark")) {
      html.classList.remove("dark");
      setIsDark(false);
    } else {
      html.classList.add("dark");
      setIsDark(true);
    }
  };

  const handleExportCsv = () => {
    if (geoRunResult) {
      exportGeoRunToCsv(geoRunResult);
    }
  };

  const handleExportPdf = () => {
    exportGeoRunToPdf();
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 sm:px-6 print:hidden">
      {/* Left: Mobile menu + Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuToggle}
          className="flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:text-foreground lg:hidden"
        >
          <Menu className="h-3.5 w-3.5" />
        </button>

        <nav className="hidden sm:flex items-center text-xs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => (
            <div key={crumb.href} className="flex items-center">
              {index > 0 && (
                <ChevronRight className="mx-1 h-3 w-3 text-muted-foreground/30" />
              )}
              {crumb.isLast ? (
                <span className="font-semibold text-foreground">{crumb.label}</span>
              ) : (
                <Link
                  href={crumb.href}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {crumb.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Mobile: page title only */}
        <span className="font-semibold text-foreground text-xs sm:hidden">
          {breadcrumbs[breadcrumbs.length - 1]?.label || "Dashboard"}
        </span>
      </div>

      {/* Center: Active Brand status */}
      {isAnalyzed && (
        <div className="hidden md:flex items-center gap-2.5 bg-accent/40 border border-border px-3 py-1 rounded-full text-[10px] font-bold shadow-sm transition-all hover:bg-accent/60">
          <span className="text-muted-foreground uppercase tracking-wider">Audited:</span>
          <span className="text-foreground max-w-[140px] truncate" title={activeProduct || activeBrand}>
            {activeBrand}
          </span>
          <span className="h-3 w-[1px] bg-border" />
          <span className="text-emerald-500 uppercase tracking-wider flex items-center gap-1 font-mono font-extrabold">
            <Sparkles className="h-3 w-3 text-emerald-500" /> {visScore} Vis
          </span>
          {healthScore > 0 && (
            <>
              <span className="h-3 w-[1px] bg-border" />
              <span className="text-sky-500 uppercase tracking-wider flex items-center gap-1 font-mono font-extrabold">
                <ShieldCheck className="h-3 w-3 text-sky-500" /> {healthScore} Health
              </span>
            </>
          )}
          <span className="h-3 w-[1px] bg-border" />
          <button
            onClick={clearBrandData}
            className="text-muted-foreground hover:text-risk cursor-pointer uppercase tracking-wider text-[9px] font-bold transition-colors"
          >
            Reset
          </button>
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Export Buttons */}
        {geoRunResult && (
          <div className="flex items-center gap-1 mr-1">
            <button
              onClick={handleExportCsv}
              title="Export Full Audit as CSV"
              className="flex items-center gap-1.5 h-7 px-2.5 rounded border border-border bg-card text-foreground hover:bg-accent text-[11px] font-semibold transition-colors shadow-xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden sm:inline">CSV</span>
            </button>
            <button
              onClick={handleExportPdf}
              title="Print / Save as PDF"
              className="flex items-center gap-1.5 h-7 px-2.5 rounded border border-border bg-card text-foreground hover:bg-accent text-[11px] font-semibold transition-colors shadow-xs"
            >
              <Printer className="h-3.5 w-3.5 text-sky-500" />
              <span className="hidden sm:inline">PDF</span>
            </button>
          </div>
        )}

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="flex h-7 w-7 items-center justify-center rounded border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Toggle Theme"
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        {/* User Info (Minimalist Text Indicator) */}
        <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-border">
          <span className="text-[10px] font-mono text-muted-foreground">GEO PRO</span>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </div>
      </div>
    </header>
  );
}
