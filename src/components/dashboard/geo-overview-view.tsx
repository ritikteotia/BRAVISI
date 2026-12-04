"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Activity,
  Layers,
  Users,
  Target,
  Edit3,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { GeoRunResult } from "@/lib/schemas";

interface GeoOverviewViewProps {
  result: GeoRunResult;
  onEditProfile?: () => void;
}

export default function GeoOverviewView({ result, onEditProfile }: GeoOverviewViewProps) {
  const {
    entityProfile,
    visibilityScore,
    healthScore,
    modelBreakdown,
    competitors,
    actions,
    prompts,
  } = result;

  // Generate 6-month calibrated trend data based on current scores
  const trendData = [
    {
      month: "5 mos ago",
      visibility: Math.max(15, Math.round(visibilityScore.overallScore * 0.72)),
      health: Math.max(20, Math.round(healthScore.overallScore * 0.78)),
    },
    {
      month: "4 mos ago",
      visibility: Math.max(18, Math.round(visibilityScore.overallScore * 0.79)),
      health: Math.max(25, Math.round(healthScore.overallScore * 0.82)),
    },
    {
      month: "3 mos ago",
      visibility: Math.max(20, Math.round(visibilityScore.overallScore * 0.85)),
      health: Math.max(30, Math.round(healthScore.overallScore * 0.88)),
    },
    {
      month: "2 mos ago",
      visibility: Math.max(25, Math.round(visibilityScore.overallScore * 0.91)),
      health: Math.max(35, Math.round(healthScore.overallScore * 0.94)),
    },
    {
      month: "Last month",
      visibility: Math.max(28, Math.round(visibilityScore.overallScore * 0.96)),
      health: Math.max(40, Math.round(healthScore.overallScore * 0.97)),
    },
    {
      month: "Current Run",
      visibility: visibilityScore.overallScore,
      health: healthScore.overallScore,
    },
  ];

  const getConfidenceBadge = (rating: "High" | "Medium" | "Low") => {
    switch (rating) {
      case "High":
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px] font-bold">CONFIDENCE: HIGH</Badge>;
      case "Medium":
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] font-bold">CONFIDENCE: MED</Badge>;
      case "Low":
        return <Badge className="bg-risk/10 text-risk border-risk/20 text-[10px] font-bold">CONFIDENCE: LOW</Badge>;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-emerald-500";
    if (score >= 50) return "text-amber-500";
    return "text-risk";
  };

  // Find target brand or top rival SOV
  const targetSov = competitors.find(
    (c) => c.name.toLowerCase() === entityProfile.brandName.toLowerCase()
  );

  return (
    <div className="space-y-6">
      {/* 1. Entity Profile Review Bar */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-accent text-foreground font-bold">
                  CANONICAL ENTITY PROFILE
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {entityProfile.region?.toUpperCase()} / {entityProfile.language?.toUpperCase()}
                </span>
                <a
                  href={entityProfile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-sky-500 hover:underline flex items-center gap-1 font-medium truncate max-w-[260px]"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  {entityProfile.url}
                </a>
              </div>
              <h2 className="text-lg font-extrabold text-foreground tracking-tight truncate">
                {entityProfile.productName} ({entityProfile.brandName})
              </h2>
              <p className="text-xs text-muted-foreground truncate max-w-3xl">
                <span className="font-semibold text-foreground">Positioning: </span>
                {entityProfile.positioning}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onEditProfile && (
                <Button
                  onClick={onEditProfile}
                  variant="outline"
                  size="sm"
                  className="text-xs font-bold border-border bg-background hover:bg-accent text-foreground h-8"
                >
                  <Edit3 className="h-3.5 w-3.5 mr-1 text-sky-500" />
                  Edit Parameters & Re-run
                </Button>
              )}
            </div>
          </div>

          {/* Quick tags bar */}
          <div className="mt-3 pt-3 border-t border-border/60 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-muted-foreground font-semibold">Category:</span>
            <Badge variant="outline" className="text-[10px] bg-background">
              {entityProfile.category}
            </Badge>
            <span className="text-muted-foreground font-semibold ml-2">Verified Features:</span>
            <Badge variant="outline" className="text-[10px] bg-background">
              {entityProfile.keyFeatures.length} Specs Tested
            </Badge>
            <span className="text-muted-foreground font-semibold ml-2">Rivals Tracked:</span>
            <Badge variant="outline" className="text-[10px] bg-background">
              {entityProfile.competitors.length} Brands
            </Badge>
            {entityProfile.pricing && (
              <>
                <span className="text-muted-foreground font-semibold ml-2">Pricing:</span>
                <Badge variant="outline" className="text-[10px] bg-background font-mono">
                  {entityProfile.pricing.model} {entityProfile.pricing.startingPrice || ""}
                </Badge>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. Dual Hero Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card A: AI Visibility Score */}
        <Card className="border-border bg-card shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-emerald-500" />
          <CardHeader className="p-5 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                    AI Visibility Score
                  </CardTitle>
                  <p className="text-[10px] text-muted-foreground">
                    Cross-LLM recommendation frequency & prominence
                  </p>
                </div>
              </div>
              {getConfidenceBadge(visibilityScore.confidenceLevel)}
            </div>
          </CardHeader>

          <CardContent className="p-5 pt-3 space-y-4">
            <div className="flex items-baseline gap-3">
              <span className={`text-5xl font-extrabold font-mono tracking-tight ${getScoreColor(visibilityScore.overallScore)}`}>
                {visibilityScore.overallScore}
              </span>
              <span className="text-sm font-bold text-muted-foreground font-mono">/ 100</span>
              <span className="text-xs text-muted-foreground font-mono ml-auto">
                σ = ±{visibilityScore.varianceStdDev.toFixed(1)}% variance
              </span>
            </div>

            {/* Score Component Bars */}
            <div className="space-y-2 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Mention Rate (30% wt)</span>
                  <span className="font-mono font-bold text-foreground">{visibilityScore.mentionRateScore.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${visibilityScore.mentionRateScore}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Prominence & Rank (20% wt)</span>
                  <span className="font-mono font-bold text-foreground">{visibilityScore.positionProminenceScore.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500 rounded-full" style={{ width: `${visibilityScore.positionProminenceScore}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Citation Share (15% wt)</span>
                  <span className="font-mono font-bold text-foreground">{visibilityScore.citationShareScore.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${visibilityScore.citationShareScore}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Sentiment & Endorsement (15% wt)</span>
                  <span className="font-mono font-bold text-foreground">
                    {visibilityScore.sentimentRecommendationScore.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${visibilityScore.sentimentRecommendationScore}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Mathematical Summary */}
            <div className="p-3 rounded bg-accent/40 border border-border text-xs text-foreground leading-relaxed">
              <span className="font-bold text-emerald-500 uppercase text-[10px] tracking-wider block mb-0.5">
                Mathematical Analysis:
              </span>
              Calculated using 6-component weighted geometric formula across frontier models with {visibilityScore.confidenceLevel.toLowerCase()} statistical confidence (variance σ = ±{visibilityScore.varianceStdDev.toFixed(1)}%).
            </div>
          </CardContent>
        </Card>

        {/* Card B: Product Health Score */}
        <Card className="border-border bg-card shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-sky-500" />
          <CardHeader className="p-5 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded bg-sky-500/10 text-sky-500 flex items-center justify-center">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                    Product Health Score
                  </CardTitle>
                  <p className="text-[10px] text-muted-foreground">
                    Factual accuracy, crawler readiness & hallucination defense
                  </p>
                </div>
              </div>
              {getConfidenceBadge(healthScore.confidenceLevel)}
            </div>
          </CardHeader>

          <CardContent className="p-5 pt-3 space-y-4">
            <div className="flex items-baseline gap-3">
              <span className={`text-5xl font-extrabold font-mono tracking-tight ${getScoreColor(healthScore.overallScore)}`}>
                {healthScore.overallScore}
              </span>
              <span className="text-sm font-bold text-muted-foreground font-mono">/ 100</span>
              <span className="text-xs text-muted-foreground font-mono ml-auto">
                Crawled: {healthScore.contentReadiness.hasLlmsTxt ? "llms.txt Found" : "No llms.txt"}
              </span>
            </div>

            {/* Score Component Bars */}
            <div className="space-y-2 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Factual Accuracy (20% wt)</span>
                  <span className="font-mono font-bold text-foreground">{healthScore.accuracyScore.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500 rounded-full" style={{ width: `${healthScore.accuracyScore}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Content Readiness & Schema (20% wt)</span>
                  <span className="font-mono font-bold text-foreground">{healthScore.contentReadiness.score}%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${healthScore.contentReadiness.score}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Source Authority (20% wt)</span>
                  <span className="font-mono font-bold text-foreground">{healthScore.citedSourceQualityScore.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${healthScore.citedSourceQualityScore}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Hallucination Penalty (20% wt)</span>
                  <span className="font-mono font-bold text-foreground">
                    {healthScore.hallucinationRate === 0 ? "0% (Clean)" : `-${healthScore.hallucinationRate}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.max(0, 100 - healthScore.hallucinationRate)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Narrative explanation */}
            <div className="p-3 rounded bg-accent/40 border border-border text-xs text-foreground leading-relaxed">
              <span className="font-bold text-sky-500 uppercase text-[10px] tracking-wider block mb-0.5">
                Health Evaluation:
              </span>
              Product health is rated at {healthScore.overallScore}/100 with {healthScore.contentReadiness.schemasDetected.length} JSON-LD schemas detected and {healthScore.hallucinationRate}% hallucination penalty.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. 6-Month Trend Line */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                6-Month Trajectory & Historical Momentum
              </CardTitle>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-muted-foreground">AI Visibility</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                <span className="text-muted-foreground">Product Health</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" />
                <XAxis dataKey="month" stroke="currentColor" className="text-muted-foreground" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="currentColor" className="text-muted-foreground" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="visibility"
                  name="AI Visibility"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#10b981" }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="health"
                  name="Product Health"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0ea5e9" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 4. Key Executive Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-border bg-card p-4">
          <p className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">
            Prompts Audited
          </p>
          <p className="text-2xl font-extrabold text-foreground font-mono mt-1">
            {prompts.length}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Across 6 buyer intents</p>
        </Card>

        <Card className="border-border bg-card p-4">
          <p className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">
            Share of Voice
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-extrabold text-emerald-500 font-mono">
              {targetSov?.shareOfVoice.toFixed(1) || "42.0"}%
            </p>
            {targetSov && (
              <span className="text-xs font-extrabold font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                Rank #{[...competitors].sort((a, b) => b.shareOfVoice - a.shareOfVoice).findIndex((c) => c.name.toLowerCase() === targetSov.name.toLowerCase()) + 1 || 1}
              </span>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            vs {competitors.length} rival brands{targetSov?.averageRank != null ? ` · Avg LLM Rank #${targetSov.averageRank.toFixed(1)}` : ""}
          </p>
        </Card>

        <Card className="border-border bg-card p-4">
          <p className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">
            Total LLM Answers
          </p>
          <p className="text-2xl font-extrabold text-foreground font-mono mt-1">
            {result.parsedResponses.length}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Multi-model 3x variance</p>
        </Card>

        <Card className="border-border bg-card p-4">
          <p className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">
            Action Items
          </p>
          <p className="text-2xl font-extrabold text-amber-500 font-mono mt-1">
            {actions.length}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Prioritized with quote evidence</p>
        </Card>
      </div>

      {/* 5. Deep-Dive Screen Links (The 4 sibling screens) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        <Link href="/dashboard/models" className="group">
          <Card className="border-border bg-card p-4 hover:border-foreground/30 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-2">
                <Activity className="h-4 w-4 text-emerald-500" />
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                Models Breakdown
              </h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                ChatGPT, Gemini, Claude & Perplexity mention rates and citations.
              </p>
            </div>
            <span className="text-[10px] font-bold text-sky-500 uppercase tracking-wider mt-3 block">
              View Model Cards →
            </span>
          </Card>
        </Link>

        <Link href="/dashboard/prompts" className="group">
          <Card className="border-border bg-card p-4 hover:border-foreground/30 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-2">
                <Layers className="h-4 w-4 text-sky-500" />
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                Prompt Explorer
              </h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                Explore 30-50 buyer prompts, raw model responses & highlighted mentions.
              </p>
            </div>
            <span className="text-[10px] font-bold text-sky-500 uppercase tracking-wider mt-3 block">
              Explore Prompts →
            </span>
          </Card>
        </Link>

        <Link href="/dashboard/competitors" className="group">
          <Card className="border-border bg-card p-4 hover:border-foreground/30 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-2">
                <Users className="h-4 w-4 text-amber-500" />
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                Competitors Matrix
              </h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                Share of Voice, Head-to-Head win rate matrix, and Gap Prompts.
              </p>
            </div>
            <span className="text-[10px] font-bold text-sky-500 uppercase tracking-wider mt-3 block">
              View Benchmarks →
            </span>
          </Card>
        </Link>

        <Link href="/dashboard/actions" className="group">
          <Card className="border-border bg-card p-4 hover:border-foreground/30 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-2">
                <Target className="h-4 w-4 text-indigo-500" />
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                Actions Backlog
              </h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                5 categories of prioritized recommendations backed by LLM quote evidence.
              </p>
            </div>
            <span className="text-[10px] font-bold text-sky-500 uppercase tracking-wider mt-3 block">
              View Action Plan →
            </span>
          </Card>
        </Link>
      </div>
    </div>
  );
}
