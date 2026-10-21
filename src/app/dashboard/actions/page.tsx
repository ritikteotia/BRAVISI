"use client";

import { useState, useMemo, useEffect } from "react";
import { useBrand } from "@/context/BrandContext";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Target,
  CheckCircle2,
  AlertTriangle,
  Quote,
  Sparkles,
  Zap,
  Clock,
  Code,
  FileText,
  Star,
  Newspaper,
  Database,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import GeoAuditSetup from "@/components/dashboard/geo-audit-setup";
import type { EvidenceBackedAction, ActionCategory } from "@/lib/schemas";

export default function ActionsPage() {
  const { geoRunResult } = useBrand();

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeStatusMap, setActiveStatusMap] = useState<Record<string, "todo" | "in_progress" | "done">>({});
  const [expandedQuotes, setExpandedQuotes] = useState<Record<string, boolean>>({});

  // Load action statuses from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("bravisi_action_statuses");
      if (stored) {
        setActiveStatusMap(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const toggleActionStatus = (id: string) => {
    setActiveStatusMap((prev) => {
      const current = prev[id] || "todo";
      const next: "todo" | "in_progress" | "done" =
        current === "todo" ? "in_progress" : current === "in_progress" ? "done" : "todo";
      const updated: Record<string, "todo" | "in_progress" | "done"> = { ...prev, [id]: next };
      try {
        localStorage.setItem("bravisi_action_statuses", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const toggleQuote = (id: string) => {
    setExpandedQuotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!geoRunResult) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground uppercase">
              Actions Backlog
            </h1>
            <p className="text-xs font-semibold text-muted-foreground">
              Run an audit to generate prioritized evidence-backed actions.
            </p>
          </div>
        </div>
        <GeoAuditSetup />
      </div>
    );
  }

  const { actions, entityProfile } = geoRunResult;

  // Filter actions by category
  const filteredActions = useMemo(() => {
    if (activeCategory === "all") return actions;
    return actions.filter((a) => a.category === activeCategory);
  }, [actions, activeCategory]);

  const categories: { id: string; label: string; icon: any; count: number }[] = [
    { id: "all", label: "All Actions", icon: Target, count: actions.length },
    { id: "source_gaps", label: "Source Gaps", icon: Database, count: actions.filter((a) => a.category === "source_gaps").length },
    { id: "content_fixes", label: "Content Fixes", icon: FileText, count: actions.filter((a) => a.category === "content_fixes").length },
    { id: "structured_data", label: "Structured Data", icon: Code, count: actions.filter((a) => a.category === "structured_data").length },
    { id: "reviews", label: "Reviews & Reputation", icon: Star, count: actions.filter((a) => a.category === "reviews").length },
    { id: "pr", label: "PR & Citations", icon: Newspaper, count: actions.filter((a) => a.category === "pr").length },
  ];

  const getImpactBadge = (impact: EvidenceBackedAction["expectedImpact"]) => {
    switch (impact) {
      case "High":
        return <Badge className="bg-risk/10 text-risk border-risk/30 text-[9px] font-extrabold uppercase">HIGH IMPACT</Badge>;
      case "Medium":
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/30 text-[9px] font-extrabold uppercase">MEDIUM IMPACT</Badge>;
      case "Low":
        return <Badge className="bg-sky-500/10 text-sky-500 border-sky-500/30 text-[9px] font-extrabold uppercase">LOW IMPACT</Badge>;
    }
  };

  const getEffortBadge = (effort: EvidenceBackedAction["effort"]) => {
    switch (effort) {
      case "Hours":
        return <Badge variant="outline" className="text-[9px] font-mono text-emerald-500 border-emerald-500/30 bg-emerald-500/5">⚡ QUICK (HOURS)</Badge>;
      case "Days":
        return <Badge variant="outline" className="text-[9px] font-mono text-indigo-400 border-indigo-400/30 bg-indigo-500/5">⏳ MODERATE (DAYS)</Badge>;
      case "Weeks":
        return <Badge variant="outline" className="text-[9px] font-mono text-purple-400 border-purple-400/30 bg-purple-500/5">🛠 STRATEGIC (WEEKS)</Badge>;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 font-sans w-full"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono font-extrabold uppercase border border-border px-1.5 py-0.5 rounded bg-card text-foreground">
              TACTICAL ROADMAP
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {actions.length} PRIORITIZED INTERVENTIONS
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground uppercase">
            Evidence-Backed Actions Backlog
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            Ranked interventions across 5 GEO pillars with clickable LLM quote citations and step-by-step implementation roadmaps.
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                isSelected
                  ? "bg-foreground text-background shadow-xs"
                  : "bg-accent/40 text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? "bg-background/20 text-background" : "bg-card text-muted-foreground"
                }`}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Action Cards List */}
      <div className="space-y-4">
        {filteredActions.length === 0 ? (
          <Card className="border-border bg-card p-12 text-center text-muted-foreground">
            <p className="text-xs">No actions found for this category.</p>
          </Card>
        ) : (
          filteredActions.map((action, idx) => {
            const status = activeStatusMap[action.id] || "todo";
            const isDone = status === "done";
            const isQuoteExpanded = expandedQuotes[action.id] ?? true;
            const primaryQuote = action.evidenceQuotes[0];

            return (
              <Card
                key={action.id}
                className={`border-border bg-card shadow-xs transition-all ${
                  isDone ? "opacity-60 bg-accent/20" : ""
                }`}
              >
                <CardContent className="p-5 space-y-4">
                  {/* Top Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono text-muted-foreground font-bold">
                        #{idx + 1}
                      </span>
                      <Badge variant="outline" className="text-[9px] font-mono font-bold bg-accent">
                        PRIORITY {action.priorityScore}/10
                      </Badge>
                      {getImpactBadge(action.expectedImpact)}
                      {getEffortBadge(action.effort)}
                      <Badge variant="outline" className="text-[9px] uppercase font-bold bg-accent/40 text-muted-foreground">
                        {action.categoryLabel || action.category.replace("_", " ")}
                      </Badge>
                    </div>

                    {/* Status Pill Toggle */}
                    <button
                      onClick={() => toggleActionStatus(action.id)}
                      className={`text-xs font-bold px-3 py-1 rounded-full border transition-all flex items-center gap-1.5 ${
                        status === "done"
                          ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"
                          : status === "in_progress"
                          ? "bg-sky-500/15 text-sky-500 border-sky-500/40"
                          : "bg-background text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span className="uppercase text-[10px] font-mono">
                        {status === "done" ? "Completed" : status === "in_progress" ? "In Progress" : "Mark as Done"}
                      </span>
                    </button>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1">
                    <h3 className={`text-base font-extrabold text-foreground ${isDone ? "line-through" : ""}`}>
                      {action.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {action.description}
                    </p>
                  </div>

                  {/* How To Implement Guide */}
                  {action.howToImplement && (
                    <div className="p-3.5 rounded bg-background border border-border space-y-1.5">
                      <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">
                        Implementation Blueprint:
                      </span>
                      <p className="text-xs text-foreground leading-relaxed">
                        {action.howToImplement}
                      </p>
                    </div>
                  )}

                  {/* Direct LLM Quote Evidence Box */}
                  {primaryQuote && (
                    <div className="rounded border border-border bg-accent/20 overflow-hidden">
                      <button
                        onClick={() => toggleQuote(action.id)}
                        className="w-full flex items-center justify-between p-2.5 text-left text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Quote className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-500 font-mono">
                            Direct LLM Quote Evidence ({primaryQuote.modelId ? primaryQuote.modelId.toUpperCase() : "Cross-Model Consensus"})
                          </span>
                        </div>
                        {isQuoteExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>

                      {isQuoteExpanded && (
                        <div className="p-3 pt-0 text-xs font-mono text-foreground leading-relaxed italic border-t border-border/40">
                          &quot;{primaryQuote.quote}&quot;
                          {primaryQuote.promptText && (
                            <p className="text-[10px] font-sans not-italic text-muted-foreground mt-2">
                              <strong>Originating Prompt:</strong> &quot;{primaryQuote.promptText}&quot;
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
