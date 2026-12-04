"use client";

import { useState } from "react";
import { useBrand } from "@/context/BrandContext";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Users,
  Target,
  Trophy,
  Swords,
  AlertCircle,
  Tag,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import GeoAuditSetup from "@/components/dashboard/geo-audit-setup";

export default function CompetitorsPage() {
  const { geoRunResult } = useBrand();
  const [selectedRivalFilter, setSelectedRivalFilter] = useState<string>("all");

  if (!geoRunResult) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground uppercase">
              Competitor Intelligence
            </h1>
            <p className="text-xs font-semibold text-muted-foreground">
              Run an audit to benchmark Share of Voice, Head-to-Head win rates, and Gap Prompts.
            </p>
          </div>
        </div>
        <GeoAuditSetup />
      </div>
    );
  }

  const { competitors, entityProfile } = geoRunResult;
  const targetBrand = entityProfile.brandName;
  const rivals = competitors;

  // Flatten all gap prompts across competitors
  const allGapPrompts = rivals.flatMap((r) =>
    r.gapPrompts.map((gp) => ({
      ...gp,
      winner: r.name,
    }))
  );

  const filteredGapPrompts = allGapPrompts.filter((gp) => {
    if (selectedRivalFilter === "all") return true;
    return gp.winner.toLowerCase() === selectedRivalFilter.toLowerCase();
  });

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
              COMPETITOR BENCHMARK
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {rivals.length} RIVALS BENCHMARKED
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground uppercase">
            Competitor Intelligence — {targetBrand}
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            Share of Voice distribution, Head-to-Head win rate matrix, and Gap Prompt reverse-engineering.
          </p>
        </div>

        <Link href="/dashboard/actions">
          <Button variant="outline" size="sm" className="text-xs font-bold border-border bg-card">
            View Evidence Actions <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {/* 1. Share of Voice Comparison */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-emerald-500" />
              <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                Generative Share of Voice (SOV)
              </CardTitle>
            </div>
            <span className="text-xs text-muted-foreground font-mono">
              Total Mentions across all LLM queries
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          {/* Stacked SOV Bar */}
          <div className="h-4 w-full bg-secondary rounded-full overflow-hidden flex">
            {rivals.map((sov, idx) => {
              const isTarget = sov.name.toLowerCase() === targetBrand.toLowerCase();
              const colors = ["bg-sky-500", "bg-amber-500", "bg-indigo-500", "bg-purple-500", "bg-rose-500"];
              const bg = isTarget ? "bg-emerald-500" : colors[idx % colors.length];

              return (
                <div
                  key={sov.name}
                  className={`h-full ${bg} transition-all`}
                  style={{ width: `${sov.shareOfVoice}%` }}
                  title={`${sov.name}: ${sov.shareOfVoice.toFixed(1)}%`}
                />
              );
            })}
          </div>

          {/* Cards for each brand */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {rivals.map((sov, idx) => {
              const isTarget = sov.name.toLowerCase() === targetBrand.toLowerCase();

              return (
                <div
                  key={sov.name}
                  className={`p-3.5 rounded border ${
                    isTarget
                      ? "border-emerald-500/40 bg-emerald-500/5 ring-1 ring-emerald-500/20"
                      : "border-border bg-background"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-muted-foreground">#{idx + 1}</span>
                      {sov.name}
                      {isTarget && (
                        <Badge className="bg-emerald-500 text-black text-[9px] px-1 py-0 font-extrabold">
                          YOU
                        </Badge>
                      )}
                    </span>
                    <span className="text-base font-extrabold font-mono text-foreground">
                      {sov.shareOfVoice.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex justify-between pt-1 border-t border-border/40 font-mono">
                    <span>Win Rate: {sov.headToHeadWinRate.toFixed(0)}%</span>
                    <span>Avg Rank {sov.averageRank !== null ? `#${sov.averageRank.toFixed(1)}` : "—"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Head-to-Head Win Rate Matrix */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-sky-500" />
              <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                Head-to-Head Win Rate Matrix
              </CardTitle>
            </div>
            <span className="text-xs text-muted-foreground font-mono">
              Direct recommendations in shared prompts
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {rivals
              .filter((r) => r.name.toLowerCase() !== targetBrand.toLowerCase())
              .map((h2h) => {
                const targetWinRate = Math.round(100 - h2h.headToHeadWinRate);
                const isDominant = targetWinRate >= 50;

                return (
                  <div
                    key={h2h.name}
                    className="p-4 rounded border border-border bg-background space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-extrabold text-foreground uppercase tracking-wide block">
                          {targetBrand} vs {h2h.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {h2h.headToHeadMatches} Shared Prompt Matches
                        </span>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-mono font-bold ${
                          isDominant
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                            : "bg-risk/10 text-risk border-risk/30"
                        }`}
                      >
                        {targetWinRate}% Win Rate
                      </Badge>
                    </div>

                    {/* Visual Win/Loss Bar */}
                    <div className="space-y-1">
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500 rounded-l-full"
                          style={{ width: `${targetWinRate}%` }}
                          title={`${targetBrand} Win Rate: ${targetWinRate}%`}
                        />
                        <div
                          className="h-full bg-risk rounded-r-full"
                          style={{ width: `${h2h.headToHeadWinRate}%` }}
                          title={`${h2h.name} Win Rate: ${h2h.headToHeadWinRate}%`}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                        <span className="text-emerald-500 font-bold">{targetBrand}: {targetWinRate}%</span>
                        <span className="text-risk font-bold">{h2h.name}: {h2h.headToHeadWinRate.toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>

      {/* 3. Gap Prompt Explorer */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <div>
                <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                  Gap Prompt Explorer ({allGapPrompts.length} Prompts Conceded)
                </CardTitle>
                <p className="text-[11px] text-muted-foreground">
                  Buyer queries where a competitor outranked or was recommended over {targetBrand}.
                </p>
              </div>
            </div>

            {/* Filter by Winning Rival */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">Winner:</span>
              <select
                value={selectedRivalFilter}
                onChange={(e) => setSelectedRivalFilter(e.target.value)}
                className="h-8 rounded border border-border bg-background px-2 text-xs font-semibold text-foreground"
              >
                <option value="all">All Rivals ({allGapPrompts.length})</option>
                {rivals.map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {filteredGapPrompts.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              No conceded prompts found for the selected rival.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-accent/40 border-b border-border text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider font-mono">
                <tr>
                  <th className="py-2.5 px-4">Prompt Text</th>
                  <th className="py-2.5 px-3">Winning Rival</th>
                  <th className="py-2.5 px-3">Rival Rank</th>
                  <th className="py-2.5 px-4">Prompt ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredGapPrompts.map((gp, i) => (
                  <tr key={i} className="hover:bg-accent/20 transition-colors">
                    <td className="py-3 px-4 font-bold text-foreground max-w-sm">
                      &quot;{gp.promptText}&quot;
                    </td>
                    <td className="py-3 px-3 font-mono font-extrabold text-amber-500">
                      {gp.winner}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-foreground">
                      {gp.competitorRank !== null ? `#${gp.competitorRank}` : "Mentioned"}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-[10px]">
                      {gp.promptId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* 4. Attribute Lexicon / Semantic Associations */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-indigo-500" />
            <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              Attribute Lexicon & Brand Association Cloud
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rivals.map((rival) => (
              <div
                key={rival.name}
                className="p-3.5 rounded border border-border bg-background space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-foreground">{rival.name}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    SOV: {rival.shareOfVoice.toFixed(0)}%
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rival.associatedAttributes.length > 0 ? (
                    rival.associatedAttributes.map((attr) => (
                      <Badge
                        key={attr}
                        variant="outline"
                        className="text-[10px] font-mono py-0.5 px-1.5 bg-accent/40 text-foreground"
                      >
                        {attr}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-[10px] text-muted-foreground">General Category Authority</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
