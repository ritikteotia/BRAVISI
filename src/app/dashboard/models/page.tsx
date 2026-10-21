"use client";

import { useBrand } from "@/context/BrandContext";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Activity,
  Bot,
  ExternalLink,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Globe,
  Quote,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import GeoAuditSetup from "@/components/dashboard/geo-audit-setup";
import type { LlmModelId, ModelPerformance } from "@/lib/schemas";

export default function ModelsBreakdownPage() {
  const { geoRunResult } = useBrand();

  if (!geoRunResult) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground uppercase">
              Models Breakdown
            </h1>
            <p className="text-xs font-semibold text-muted-foreground">
              Run an audit to view cross-model visibility, sentiment, and cited publishers.
            </p>
          </div>
        </div>
        <GeoAuditSetup />
      </div>
    );
  }

  const { modelBreakdown, rawResponses, entityProfile } = geoRunResult;
  const models = modelBreakdown;

  // Model metadata styling
  const getModelBadge = (id: string) => {
    switch (id) {
      case "chatgpt":
        return { name: "ChatGPT (OpenAI)", color: "text-emerald-500", border: "border-emerald-500/30", bg: "bg-emerald-500/10" };
      case "gemini":
        return { name: "Gemini (Google)", color: "text-sky-500", border: "border-sky-500/30", bg: "bg-sky-500/10" };
      case "claude":
        return { name: "Claude (Anthropic)", color: "text-amber-500", border: "border-amber-500/30", bg: "bg-amber-500/10" };
      case "perplexity":
        return { name: "Perplexity AI", color: "text-indigo-400", border: "border-indigo-400/30", bg: "bg-indigo-400/10" };
      default:
        return { name: id.toUpperCase(), color: "text-foreground", border: "border-border", bg: "bg-accent" };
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
              MODEL MATRIX
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {models.length} FRONTIER ENGINES AUDITED
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground uppercase">
            LLM Models Breakdown — {entityProfile.brandName}
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            Granular benchmark of mention rates, prominence, sentiment, and cited publisher domains across ChatGPT, Gemini, Claude & Perplexity.
          </p>
        </div>

        <Link href="/dashboard/prompts">
          <Button variant="outline" size="sm" className="text-xs font-bold border-border bg-card">
            View Prompts Explorer <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {/* Master Comparison Table */}
      <Card className="border-border bg-card shadow-xs overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-2">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-foreground">
            Comparative Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-accent/40 border-y border-border text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider font-mono">
              <tr>
                <th className="py-2.5 px-4">LLM Engine</th>
                <th className="py-2.5 px-3 text-right">Mention Rate</th>
                <th className="py-2.5 px-3 text-right">Visibility</th>
                <th className="py-2.5 px-3 text-right">Recommendation</th>
                <th className="py-2.5 px-3 text-right">Sentiment</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3 text-right">Avg. Rank</th>
                <th className="py-2.5 px-4 text-right">Queries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {models.map((m) => {
                const styling = getModelBadge(m.modelId);
                return (
                  <tr key={m.modelId} className="hover:bg-accent/20 transition-colors">
                    <td className="py-3 px-4 font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        <div className={`h-2 w-2 rounded-full ${styling.bg} border ${styling.border}`} />
                        <span>{m.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-extrabold text-foreground">
                      {m.mentionRate.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-muted-foreground">
                      {m.visibilityScore.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-muted-foreground">
                      {m.recommendationRate.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold">
                      <span className={m.sentimentScore >= 0 ? "text-emerald-500" : "text-risk"}>
                        {m.sentimentScore >= 0 ? `+${m.sentimentScore.toFixed(2)}` : m.sentimentScore.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-foreground font-semibold">
                      {m.accuracyScore.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-foreground">
                      {m.avgRank !== null ? `#${m.avgRank.toFixed(1)}` : "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                      {m.totalQueriesEvaluated}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Deep-Dive Model Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {models.map((m) => {
          const styling = getModelBadge(m.modelId);
          // Find a sample raw response quote for this model
          const sampleRaw = rawResponses.find((r) => r.modelId === m.modelId);

          return (
            <Card key={m.modelId} className="border-border bg-card shadow-xs flex flex-col justify-between">
              <div>
                <CardHeader className="p-5 pb-3 border-b border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`h-8 w-8 rounded flex items-center justify-center ${styling.bg} ${styling.color}`}>
                        <Bot className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                          {m.name}
                        </CardTitle>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          Frontier Provider Engine ({m.provider})
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[10px] font-bold ${styling.bg} ${styling.color} ${styling.border}`}>
                      Avg Rank: {m.avgRank !== null ? `#${m.avgRank.toFixed(1)}` : "None"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-5 space-y-4">
                  {/* Metric Sub-bars */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded bg-background border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">Mention Rate</span>
                      <span className="text-lg font-mono font-extrabold text-foreground">{m.mentionRate.toFixed(1)}%</span>
                      <div className="h-1 w-full bg-secondary rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${m.mentionRate}%` }} />
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-background border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">Visibility Score</span>
                      <span className="text-lg font-mono font-extrabold text-foreground">{m.visibilityScore.toFixed(1)}%</span>
                      <div className="h-1 w-full bg-secondary rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full" style={{ width: `${m.visibilityScore}%` }} />
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-background border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">Sentiment</span>
                      <span className={`text-lg font-mono font-extrabold ${m.sentimentScore >= 0 ? "text-emerald-500" : "text-risk"}`}>
                        {m.sentimentScore >= 0 ? `+${m.sentimentScore.toFixed(2)}` : m.sentimentScore.toFixed(2)}
                      </span>
                      <div className="h-1 w-full bg-secondary rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.max(0, Math.min(100, (m.sentimentScore + 1) * 50))}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-background border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">Accuracy</span>
                      <span className="text-lg font-mono font-extrabold text-foreground">{m.accuracyScore.toFixed(1)}%</span>
                      <div className="h-1 w-full bg-secondary rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${m.accuracyScore}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Cited Domains */}
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block mb-1.5 flex items-center gap-1">
                      <Globe className="h-3 w-3 text-sky-500" />
                      Top Cited Sources & Domains ({m.topCitedDomains.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {m.topCitedDomains.length > 0 ? (
                        m.topCitedDomains.slice(0, 6).map((domain) => (
                          <Badge
                            key={domain}
                            variant="outline"
                            className="text-[10px] font-mono py-0.5 px-2 bg-background border-border text-foreground flex items-center gap-1"
                          >
                            <span>{domain}</span>
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No external publisher citations indexed.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Qualitative Narrative */}
                  <div className="p-3 rounded bg-accent/30 border border-border text-xs text-foreground leading-relaxed">
                    <span className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground block mb-0.5">
                      Model Analysis Narrative:
                    </span>
                    {m.narrativeSummary}
                  </div>

                  {/* Sample Raw Quote */}
                  {sampleRaw && (
                    <div className="p-3 rounded bg-background border border-border text-xs text-muted-foreground italic flex items-start gap-2">
                      <Quote className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <p className="line-clamp-2">
                        &quot;{sampleRaw.rawText.slice(0, 180)}...&quot;
                      </p>
                    </div>
                  )}
                </CardContent>
              </div>

              <div className="p-4 bg-accent/20 border-t border-border flex items-center justify-between text-xs">
                <span className="text-[10px] font-mono text-muted-foreground">
                  Queries Evaluated: {m.totalQueriesEvaluated}
                </span>
                <Link
                  href={`/dashboard/prompts?model=${m.modelId}`}
                  className="font-bold text-sky-500 hover:underline flex items-center gap-1 text-[11px]"
                >
                  Inspect Prompt Answers →
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
