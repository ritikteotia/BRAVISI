"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBrand } from "@/context/BrandContext";
import GeoOverviewView from "@/components/dashboard/geo-overview-view";
import GeoAuditSetup from "@/components/dashboard/geo-audit-setup";

export default function DashboardOverview() {
  const { geoRunResult, clearBrandData } = useBrand();
  const [showSetup, setShowSetup] = useState(false);

  const hasResult = !!geoRunResult;

  return (
    <div className="space-y-6 font-sans w-full">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono font-extrabold uppercase border border-border px-1.5 py-0.5 rounded bg-card text-foreground">
              GEO INTELLIGENCE ENGINE
            </span>
            {hasResult && (
              <span className="text-[10px] font-mono text-muted-foreground">
                RUN: {geoRunResult.runId.toUpperCase()}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground uppercase">
            Generative Engine Optimisation Console
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            Audit presence, prompt visibility, and competitor benchmarks across global LLM indexes.
          </p>
        </div>

        {hasResult && (
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowSetup(!showSetup)}
              variant="outline"
              size="sm"
              className="text-xs font-bold border-border bg-card text-foreground hover:bg-accent"
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5 text-sky-500" />
              {showSetup ? "Hide Scanner" : "New Audit / Re-run"}
            </Button>
            <Button
              onClick={clearBrandData}
              variant="outline"
              size="sm"
              className="text-xs font-bold border-border bg-card text-muted-foreground hover:text-risk hover:bg-accent"
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Reset All
            </Button>
          </div>
        )}
      </div>

      {/* Audit Setup Form */}
      {(!hasResult || showSetup) && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="mb-8"
        >
          <GeoAuditSetup onCompleted={() => setShowSetup(false)} />
        </motion.div>
      )}

      {/* Screen 1: Executive Overview Report */}
      {hasResult && !showSetup && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <GeoOverviewView
            result={geoRunResult}
            onEditProfile={() => setShowSetup(true)}
          />
        </motion.div>
      )}
    </div>
  );
}
