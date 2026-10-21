"use client";

import { useState, useMemo } from "react";
import { useBrand } from "@/context/BrandContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Layers,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Sparkles,
  Bot,
  Tag,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Globe,
  Filter,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import GeoAuditSetup from "@/components/dashboard/geo-audit-setup";
import type { BuyerPrompt, ParsedLlmResponse, RawLlmResponse, LlmModelId } from "@/lib/schemas";

export default function PromptExplorerPage() {
  const { geoRunResult } = useBrand();

  const [activeTab, setActiveTab] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [mentionFilter, setMentionFilter] = useState<"all" | "mentioned" | "missed">("all");
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);
  const [activeModelMap, setActiveModelMap] = useState<Record<string, LlmModelId>>({});

  if (!geoRunResult) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground uppercase">
              Prompt Explorer
            </h1>
            <p className="text-xs font-semibold text-muted-foreground">
              Run an audit to explore 30–50 buyer prompts, raw model answers, and highlighted mentions.
            </p>
          </div>
        </div>
        <GeoAuditSetup />
      </div>
    );
  }

  const { prompts, parsedResponses, rawResponses, entityProfile } = geoRunResult;

  // Filter prompts by category, search query, and mention status
  const filteredPrompts = useMemo(() => {
    return prompts.filter((p) => {
      // Category tab
      if (activeTab !== "all" && p.category !== activeTab) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesText = p.text.toLowerCase().includes(q);
        const matchesCat = p.category.toLowerCase().includes(q);
        if (!matchesText && !matchesCat) return false;
      }

      // Mention filter
      if (mentionFilter !== "all") {
        const responsesForPrompt = parsedResponses.filter((r) => r.promptId === p.id);
        const hasMention = responsesForPrompt.some((r) => r.brandMentioned);
        if (mentionFilter === "mentioned" && !hasMention) return false;
        if (mentionFilter === "missed" && hasMention) return false;
      }

      return true;
    });
  }, [prompts, activeTab, searchQuery, mentionFilter, parsedResponses]);

  // Brand aliases to highlight
  const brandKeywords = useMemo(() => {
    const list = [
      entityProfile.brandName,
      entityProfile.productName,
      ...(entityProfile.aliases || []),
    ].filter(Boolean);
    return list;
  }, [entityProfile]);

  // Helper to highlight brand mentions in text
  const highlightBrandText = (text: string) => {
    if (!text || brandKeywords.length === 0) return text;

    // Create regex matching any alias case-insensitively
    const escaped = brandKeywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");

    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (regex.test(part)) {
        return (
          <mark
            key={i}
            className="bg-amber-400/30 text-amber-200 border-b border-amber-400 font-extrabold px-1 rounded-xs"
          >
            {part}
          </mark>
        );
      }
      return part;
    });
  };

  const categories = [
    { id: "all", label: "All Prompts", count: prompts.length },
    { id: "discovery", label: "Discovery", count: prompts.filter((p) => p.category === "discovery").length },
    { id: "comparison", label: "Comparison", count: prompts.filter((p) => p.category === "comparison").length },
    { id: "alternatives", label: "Alternatives", count: prompts.filter((p) => p.category === "alternatives").length },
    { id: "use_case", label: "Use Case", count: prompts.filter((p) => p.category === "use_case").length },
    { id: "pricing", label: "Pricing", count: prompts.filter((p) => p.category === "pricing").length },
    { id: "trust", label: "Trust", count: prompts.filter((p) => p.category === "trust").length },
  ];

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
              PROMPT REVERSE-ENGINEERING
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {prompts.length} TOTAL QUERIES
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground uppercase">
            Buyer Prompt Intelligence Explorer
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            Search 30–50 categorized buyer queries, inspect raw LLM answers, and verify highlighted brand mentions and citations.
          </p>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveTab(cat.id)}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === cat.id
                ? "bg-foreground text-background shadow-xs"
                : "bg-accent/40 text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            <span>{cat.label}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeTab === cat.id ? "bg-background/20 text-background" : "bg-card text-muted-foreground"
              }`}
            >
              {cat.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prompts, buyer intents, or keywords..."
            className="pl-9 h-9 text-xs bg-card border-border"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1">
            <Filter className="h-3 w-3" /> Status:
          </span>
          <select
            value={mentionFilter}
            onChange={(e) => setMentionFilter(e.target.value as any)}
            className="h-9 rounded border border-border bg-card px-2.5 text-xs text-foreground font-semibold"
          >
            <option value="all">All Prompts ({filteredPrompts.length})</option>
            <option value="mentioned">Mentioned Only</option>
            <option value="missed">Missed Only</option>
          </select>
        </div>
      </div>

      {/* Prompts List */}
      <div className="space-y-3">
        {filteredPrompts.length === 0 ? (
          <Card className="border-border bg-card p-12 text-center text-muted-foreground">
            <p className="text-xs">No prompts match your active search or filters.</p>
          </Card>
        ) : (
          filteredPrompts.map((p, idx) => {
            const isExpanded = expandedPromptId === p.id;
            const promptResponses = parsedResponses.filter((r) => r.promptId === p.id);
            const promptRawList = rawResponses.filter((r) => r.promptId === p.id);

            // Active model to inspect
            const selectedModel: LlmModelId = activeModelMap[p.id] || "chatgpt";
            const currentParsed = promptResponses.find((r) => r.modelId === selectedModel);
            const currentRaw = promptRawList.find((r) => r.modelId === selectedModel);

            return (
              <Card
                key={p.id}
                className={`border-border bg-card shadow-xs transition-colors ${
                  isExpanded ? "ring-1 ring-border" : "hover:border-border/80"
                }`}
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3">
                    {/* Top Meta Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-muted-foreground font-bold">
                          #{idx + 1}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[9px] uppercase font-bold px-2 py-0.5 bg-accent/40 border-border text-foreground"
                        >
                          {p.category}
                        </Badge>
                        <Badge
                          variant="secondary"
                          className="text-[9px] font-mono uppercase bg-background"
                        >
                          Intent: {p.intent}
                        </Badge>
                      </div>

                      {/* Model Status Badges */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {promptResponses.map((pr) => (
                          <Badge
                            key={pr.modelId}
                            variant="outline"
                            className={`text-[9px] font-mono font-bold px-1.5 py-0 flex items-center gap-1 ${
                              pr.brandMentioned
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                                : "bg-card text-muted-foreground border-border"
                            }`}
                          >
                            <span>{pr.modelId.toUpperCase()}</span>
                            <span>{pr.brandMentioned ? (pr.rankPosition ? `#${pr.rankPosition}` : "✓") : "✗"}</span>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Prompt Text */}
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm font-bold text-foreground leading-snug">
                        &quot;{p.text}&quot;
                      </p>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedPromptId(isExpanded ? null : p.id)}
                        className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground shrink-0"
                      >
                        {isExpanded ? (
                          <>
                            Hide Answers <ChevronUp className="ml-1 h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Inspect Raw Answers <ChevronDown className="ml-1 h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>
                    </div>

                    {/* Expandable Raw Answer Section */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="pt-4 border-t border-border mt-2 space-y-4 overflow-hidden"
                        >
                          {/* Model Switcher Tabs */}
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-1">
                              {(["chatgpt", "gemini", "claude", "perplexity"] as LlmModelId[]).map((mId) => {
                                const parsedForM = promptResponses.find((r) => r.modelId === mId);
                                const isSelected = selectedModel === mId;
                                return (
                                  <button
                                    key={mId}
                                    onClick={() =>
                                      setActiveModelMap((prev) => ({ ...prev, [p.id]: mId }))
                                    }
                                    className={`px-2.5 py-1 rounded text-xs font-bold uppercase transition-all flex items-center gap-1 ${
                                      isSelected
                                        ? "bg-foreground text-background"
                                        : "bg-accent/40 text-muted-foreground hover:text-foreground"
                                    }`}
                                  >
                                    <Bot className="h-3 w-3" />
                                    <span>{mId}</span>
                                    {parsedForM?.brandMentioned ? (
                                      <span className="text-[9px] text-emerald-400 font-mono">
                                        (Rank #{parsedForM.rankPosition || 1})
                                      </span>
                                    ) : (
                                      <span className="text-[9px] text-muted-foreground">(Missed)</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Response Metadata Badges */}
                            {currentParsed && (
                              <div className="flex items-center gap-2 text-[11px] font-mono">
                                <span className="text-muted-foreground">
                                  Sentiment:{" "}
                                  <strong className={currentParsed.sentimentScore >= 0 ? "text-emerald-500" : "text-risk"}>
                                    {currentParsed.sentimentScore >= 0 ? `+${currentParsed.sentimentScore.toFixed(2)}` : currentParsed.sentimentScore.toFixed(2)}
                                  </strong>
                                </span>
                                <span className="text-border">|</span>
                                <span className="text-muted-foreground">
                                  Strength: <strong className="text-foreground uppercase">{currentParsed.recommendationStrength}</strong>
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Raw Answer Box with Highlighting */}
                          <div className="p-4 rounded bg-background border border-border space-y-3 font-sans text-xs text-foreground leading-relaxed">
                            <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground uppercase border-b border-border/50 pb-2">
                              <span>Raw Verbatim Answer ({selectedModel.toUpperCase()})</span>
                              {currentRaw && <span>Latency: {currentRaw.latencyMs}ms</span>}
                            </div>

                            <p className="whitespace-pre-line text-xs">
                              {currentRaw
                                ? highlightBrandText(currentRaw.rawText)
                                : "No raw response recorded for this model."}
                            </p>

                            {/* Cited Domains */}
                            {currentParsed && currentParsed.citedDomains.length > 0 && (
                              <div className="pt-2 border-t border-border/50 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider flex items-center gap-1 mr-1">
                                  <Globe className="h-3 w-3 text-sky-500" /> Cited Sources:
                                </span>
                                {currentParsed.citedDomains.map((domain, i) => (
                                  <Badge
                                    key={i}
                                    variant="outline"
                                    className="text-[10px] font-mono py-0.5 px-2 bg-card border-border text-foreground"
                                  >
                                    {domain}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {/* Factual Claims Grounding Check */}
                            {currentParsed && currentParsed.factualClaims.length > 0 && (
                              <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground space-y-1">
                                <span className="font-bold text-sky-500 text-[10px] uppercase block">
                                  Factual Claims Grounding Check:
                                </span>
                                {currentParsed.factualClaims.map((claim, fi) => (
                                  <div key={fi} className="flex items-start gap-1.5">
                                    {claim.isAccurate ? (
                                      <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0 mt-0.5" />
                                    ) : (
                                      <XCircle className="h-3 w-3 text-risk shrink-0 mt-0.5" />
                                    )}
                                    <span>
                                      {claim.claim} {claim.notes && `(${claim.notes})`}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
