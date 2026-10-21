"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Globe,
  Tag,
  Users,
  Sparkles,
  Edit3,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Layers,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useBrand } from "@/context/BrandContext";
import { extractProductEntityProfile } from "@/actions/extract-entity";
import {
  executeGeoAuditAction,
  generatePromptsAction,
  loadSampleGeoAuditAction,
} from "@/actions/run-geo-audit";
import type { EntityProfile, BuyerPrompt, LlmModelId } from "@/lib/schemas";

interface GeoAuditSetupProps {
  onCompleted?: () => void;
}

export default function GeoAuditSetup({ onCompleted }: GeoAuditSetupProps) {
  const { setGeoRunResult, setEntityProfile } = useBrand();

  // Basic inputs
  const [targetUrl, setTargetUrl] = useState("https://drtrust.in/products/dr-trust-infrared-thermometer");
  const [userBrand, setUserBrand] = useState("");
  const [userCategory, setUserCategory] = useState("");
  const [userCompetitors, setUserCompetitors] = useState("");
  const [region, setRegion] = useState("global");
  const [language, setLanguage] = useState("en");

  // Step state
  const [step, setStep] = useState<"initial" | "profile_review" | "running">("initial");
  const [progressMsg, setProgressMsg] = useState("Initializing GEO Audit Pipeline...");
  const [progressPct, setProgressPct] = useState(10);
  const [error, setError] = useState<string | null>(null);

  // Editable Profile & Prompts
  const [profile, setProfile] = useState<EntityProfile | null>(null);
  const [prompts, setPrompts] = useState<BuyerPrompt[]>([]);
  const [newFeatureText, setNewFeatureText] = useState("");
  const [newCompetitorText, setNewCompetitorText] = useState("");
  const [newPromptText, setNewPromptText] = useState("");
  const [newPromptCategory, setNewPromptCategory] = useState<BuyerPrompt["category"]>("discovery");
  const [showPromptsAccordion, setShowPromptsAccordion] = useState(true);

  // Settings
  const [selectedModels, setSelectedModels] = useState<LlmModelId[]>([
    "chatgpt",
    "gemini",
    "claude",
    "perplexity",
  ]);
  const [iterations, setIterations] = useState(3);
  const [spendCap, setSpendCap] = useState(10.0);

  // Quick Run (Single Click)
  const handleDirectRun = async () => {
    if (!targetUrl.trim()) return;
    setError(null);
    setStep("running");
    setProgressPct(15);
    setProgressMsg("Extracting canonical entity parameters & crawling page...");

    try {
      const competitorList = userCompetitors
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      // Simulate step feedback
      const timer1 = setTimeout(() => {
        setProgressPct(40);
        setProgressMsg("Synthesizing 36 multi-intent buyer prompts...");
      }, 1200);

      const timer2 = setTimeout(() => {
        setProgressPct(65);
        setProgressMsg("Querying multi-model LLMs with 3x variance runs...");
      }, 2500);

      const timer3 = setTimeout(() => {
        setProgressPct(85);
        setProgressMsg("Parsing responses, resolving brand aliases & computing dual scores...");
      }, 4200);

      const result = await executeGeoAuditAction({
        targetUrl: targetUrl.trim(),
        brandName: userBrand.trim() || undefined,
        category: userCategory.trim() || undefined,
        region,
        language,
        competitors: competitorList,
        selectedModels,
        iterations,
        spendCapUsd: spendCap,
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);

      setProgressPct(100);
      setProgressMsg("GEO Audit Complete!");

      setTimeout(() => {
        setGeoRunResult(result);
        setStep("initial");
        if (onCompleted) onCompleted();
      }, 400);
    } catch (err) {
      setStep("initial");
      setError(err instanceof Error ? err.message : "Failed to run GEO Audit.");
    }
  };

  // Step 1: Extract Profile & Generate Prompts for Review
  const handleExtractAndReview = async () => {
    if (!targetUrl.trim()) return;
    setError(null);
    setStep("running");
    setProgressPct(25);
    setProgressMsg("Fetching page and constructing Editable Entity Profile...");

    try {
      const competitorList = userCompetitors
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      const extracted = await extractProductEntityProfile(
        targetUrl.trim(),
        userBrand.trim() || undefined,
        userCategory.trim() || undefined,
        competitorList
      );
      extracted.region = region;
      extracted.language = language;

      setProgressPct(60);
      setProgressMsg("Generating 36 realistic buyer research prompts across 6 intents...");

      const generatedPrompts = await generatePromptsAction(extracted, 36);

      setProfile(extracted);
      setPrompts(generatedPrompts);
      setEntityProfile(extracted);
      setProgressPct(100);

      setTimeout(() => {
        setStep("profile_review");
      }, 300);
    } catch (err) {
      setStep("initial");
      setError(err instanceof Error ? err.message : "Failed to extract entity profile.");
    }
  };

  // Step 2: Run Audit with Edited Profile & Edited Prompts
  const handleLaunchWithCustomPrompts = async () => {
    if (!profile) return;
    setError(null);
    setStep("running");
    setProgressPct(30);
    setProgressMsg("Running multi-model LLM audit on approved prompts...");

    try {
      const timer1 = setTimeout(() => {
        setProgressPct(70);
        setProgressMsg("Parsing responses and computing AI Visibility & Health scores...");
      }, 2000);

      const timer2 = setTimeout(() => {
        setProgressPct(90);
        setProgressMsg("Benchmarking competitors and compiling evidence actions...");
      }, 3500);

      const result = await executeGeoAuditAction({
        targetUrl: profile.url,
        brandName: profile.brandName,
        productName: profile.productName,
        category: profile.category,
        region: profile.region,
        language: profile.language,
        competitors: profile.competitors,
        selectedModels,
        iterations,
        spendCapUsd: spendCap,
        promptsOverride: prompts,
      });

      clearTimeout(timer1);
      clearTimeout(timer2);

      setProgressPct(100);
      setProgressMsg("GEO Audit Complete!");

      setTimeout(() => {
        setGeoRunResult(result);
        setStep("initial");
        if (onCompleted) onCompleted();
      }, 400);
    } catch (err) {
      setStep("profile_review");
      setError(err instanceof Error ? err.message : "Audit run failed.");
    }
  };

  // Instant Sample Demo
  const handleLoadSample = async () => {
    setError(null);
    setStep("running");
    setProgressPct(40);
    setProgressMsg("Loading Dr Trust Infrared Thermometer Benchmark Audit...");

    try {
      const result = await loadSampleGeoAuditAction();
      setProgressPct(100);
      setProgressMsg("Sample Benchmark Loaded!");
      setTimeout(() => {
        setGeoRunResult(result);
        setStep("initial");
        if (onCompleted) onCompleted();
      }, 300);
    } catch (err) {
      setStep("initial");
      setError(err instanceof Error ? err.message : "Failed to load sample audit.");
    }
  };

  // Helpers for editing profile
  const handleAddFeature = () => {
    if (!newFeatureText.trim() || !profile) return;
    setProfile({
      ...profile,
      keyFeatures: [...profile.keyFeatures, newFeatureText.trim()],
    });
    setNewFeatureText("");
  };

  const handleRemoveFeature = (idx: number) => {
    if (!profile) return;
    setProfile({
      ...profile,
      keyFeatures: profile.keyFeatures.filter((_, i) => i !== idx),
    });
  };

  const handleAddCompetitor = () => {
    if (!newCompetitorText.trim() || !profile) return;
    setProfile({
      ...profile,
      competitors: [...profile.competitors, newCompetitorText.trim()],
    });
    setNewCompetitorText("");
  };

  const handleRemoveCompetitor = (name: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      competitors: profile.competitors.filter((c) => c !== name),
    });
  };

  const handleRemovePrompt = (id: string) => {
    setPrompts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddPrompt = () => {
    if (!newPromptText.trim()) return;
    const newP: BuyerPrompt = {
      id: `custom_${Date.now().toString(36)}`,
      category: newPromptCategory,
      categoryLabel: newPromptCategory.charAt(0).toUpperCase() + newPromptCategory.slice(1),
      text: newPromptText.trim(),
      intent: "High",
      isCustom: true,
      enabled: true,
    };
    setPrompts((prev) => [newP, ...prev]);
    setNewPromptText("");
  };

  const toggleModel = (id: LlmModelId) => {
    setSelectedModels((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-risk/10 border border-risk/30 rounded text-risk text-xs font-semibold">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Progress Overlay */}
      {step === "running" && (
        <Card className="border-border bg-card shadow-3d-premium p-8 text-center space-y-4">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-emerald-500/10 text-emerald-500 mb-2">
            <Cpu className="h-6 w-6 animate-pulse" />
          </div>
          <h3 className="text-base font-extrabold uppercase tracking-wide text-foreground">
            Executing GEO Intelligence Pipeline
          </h3>
          <p className="text-xs text-muted-foreground font-mono">{progressMsg}</p>
          <div className="h-2 w-full max-w-md mx-auto bg-secondary rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">{progressPct}% complete</p>
        </Card>
      )}

      {/* Step: Initial Input Console */}
      {step === "initial" && (
        <Card className="border-border bg-card shadow-3d-premium relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-500" />
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-500" />
                  Target Product Parameters
                </h2>
                <p className="text-xs text-muted-foreground">
                  Give any product URL. We extract the entity profile, build buyer queries, and crawl 4+ LLMs.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLoadSample}
                className="text-xs font-bold border-border bg-card hover:bg-accent text-foreground shrink-0 shadow-xs"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-500" />
                Load Dr Trust Sample
              </Button>
            </div>

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Product URL */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                  Product / Landing Page URL *
                </label>
                <div className="relative flex items-center">
                  <Globe className="absolute left-3 h-3.5 w-3.5 text-muted-foreground/60" />
                  <Input
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://brand.com/products/example-item"
                    className="pl-9 h-10 text-xs font-mono bg-background border-border"
                  />
                </div>
              </div>

              {/* Brand Name (Optional) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                  Brand Name (Optional — Auto-detected)
                </label>
                <Input
                  value={userBrand}
                  onChange={(e) => setUserBrand(e.target.value)}
                  placeholder="e.g. Dr Trust"
                  className="h-9 text-xs bg-background border-border"
                />
              </div>

              {/* Category / Keyword (Optional) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                  Product Category / Keyword (Optional)
                </label>
                <Input
                  value={userCategory}
                  onChange={(e) => setUserCategory(e.target.value)}
                  placeholder="e.g. Infrared Thermometer"
                  className="h-9 text-xs bg-background border-border"
                />
              </div>

              {/* Competitors (Optional) */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                  Key Competitors (Optional — Comma-separated)
                </label>
                <Input
                  value={userCompetitors}
                  onChange={(e) => setUserCompetitors(e.target.value)}
                  placeholder="e.g. Omron, Braun, Beurer"
                  className="h-9 text-xs bg-background border-border"
                />
              </div>

              {/* Region & Language */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                  Target Region
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground focus:outline-hidden"
                >
                  <option value="global">Global (Worldwide)</option>
                  <option value="us">United States (US)</option>
                  <option value="in">India (IN)</option>
                  <option value="uk">United Kingdom (UK)</option>
                  <option value="eu">European Union (EU)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                  Audited Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground focus:outline-hidden"
                >
                  <option value="en">English (en)</option>
                  <option value="es">Spanish (es)</option>
                  <option value="de">German (de)</option>
                  <option value="fr">French (fr)</option>
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleExtractAndReview}
                disabled={!targetUrl.trim()}
                className="w-full sm:w-auto text-xs font-bold border-border bg-card hover:bg-accent text-foreground shadow-xs"
              >
                <Edit3 className="h-3.5 w-3.5 mr-1.5 text-sky-500" />
                Extract Profile & Review Prompts
              </Button>

              <Button
                type="button"
                onClick={handleDirectRun}
                disabled={!targetUrl.trim()}
                className="w-full sm:w-auto text-xs font-bold bg-foreground text-background hover:bg-foreground/90 shadow-md"
              >
                <Play className="h-3.5 w-3.5 mr-1.5 text-emerald-400 fill-emerald-400" />
                Launch Instant Full Audit
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Profile & Prompt Review Screen */}
      {step === "profile_review" && profile && (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-base font-extrabold text-foreground uppercase tracking-wider">
                Entity Profile & Prompt Review
              </h2>
              <p className="text-xs text-muted-foreground">
                Review and fine-tune extracted entity parameters and buyer queries before firing LLM crawlers.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStep("initial")}
              className="text-xs font-bold border-border"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Back
            </Button>
          </div>

          {/* Editable Entity Card */}
          <Card className="border-border bg-card p-6 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-sky-500" />
              Canonical Entity Parameters
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase">Brand Name</label>
                <Input
                  value={profile.brandName}
                  onChange={(e) => setProfile({ ...profile, brandName: e.target.value })}
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div>
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase">Product Name</label>
                <Input
                  value={profile.productName}
                  onChange={(e) => setProfile({ ...profile, productName: e.target.value })}
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div>
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase">Category</label>
                <Input
                  value={profile.category}
                  onChange={(e) => setProfile({ ...profile, category: e.target.value })}
                  className="h-8 text-xs bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">Positioning Statement</label>
              <Input
                value={profile.positioning}
                onChange={(e) => setProfile({ ...profile, positioning: e.target.value })}
                className="h-8 text-xs bg-background"
              />
            </div>

            {/* Verified Key Features Editor */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                Verified Product Features ({profile.keyFeatures.length})
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {profile.keyFeatures.map((feat, idx) => (
                  <Badge
                    key={idx}
                    variant="outline"
                    className="text-[11px] py-0.5 px-2 bg-accent/40 text-foreground flex items-center gap-1"
                  >
                    <span>{feat}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFeature(idx)}
                      className="hover:text-risk ml-1 text-[10px]"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newFeatureText}
                  onChange={(e) => setNewFeatureText(e.target.value)}
                  placeholder="Add another verified feature (e.g. 1-second 3-in-1 fever alert)"
                  className="h-8 text-xs bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleAddFeature()}
                />
                <Button size="sm" variant="outline" onClick={handleAddFeature} className="h-8 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
            </div>

            {/* Competitors List Editor */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                Benchmarked Competitors ({profile.competitors.length})
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {profile.competitors.map((comp) => (
                  <Badge
                    key={comp}
                    variant="secondary"
                    className="text-[11px] py-0.5 px-2 bg-indigo-500/10 text-indigo-400 flex items-center gap-1"
                  >
                    <span>{comp}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCompetitor(comp)}
                      className="hover:text-risk ml-1 text-[10px]"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newCompetitorText}
                  onChange={(e) => setNewCompetitorText(e.target.value)}
                  placeholder="Add competitor (e.g. Omron)"
                  className="h-8 text-xs bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleAddCompetitor()}
                />
                <Button size="sm" variant="outline" onClick={handleAddCompetitor} className="h-8 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
            </div>
          </Card>

          {/* Prompts Accordion */}
          <Card className="border-border bg-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-500" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  Generated Buyer Prompts ({prompts.length})
                </h3>
              </div>
              <button
                onClick={() => setShowPromptsAccordion(!showPromptsAccordion)}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 font-semibold"
              >
                {showPromptsAccordion ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {showPromptsAccordion ? "Collapse" : "Expand"}
              </button>
            </div>

            {showPromptsAccordion && (
              <div className="space-y-4">
                {/* Add Custom Prompt Row */}
                <div className="flex flex-col sm:flex-row gap-2 bg-background p-2.5 rounded border border-border">
                  <select
                    value={newPromptCategory}
                    onChange={(e) => setNewPromptCategory(e.target.value as BuyerPrompt["category"])}
                    className="h-8 rounded border border-border bg-card px-2 text-xs text-foreground uppercase font-bold text-[10px]"
                  >
                    <option value="discovery">Discovery</option>
                    <option value="comparison">Comparison</option>
                    <option value="alternatives">Alternatives</option>
                    <option value="use_case">Use Case</option>
                    <option value="pricing">Pricing</option>
                    <option value="trust">Trust</option>
                  </select>
                  <Input
                    value={newPromptText}
                    onChange={(e) => setNewPromptText(e.target.value)}
                    placeholder="Add custom buyer research prompt..."
                    className="h-8 text-xs bg-card"
                    onKeyDown={(e) => e.key === "Enter" && handleAddPrompt()}
                  />
                  <Button size="sm" onClick={handleAddPrompt} className="h-8 text-xs font-bold shrink-0">
                    <Plus className="h-3 w-3 mr-1" /> Add Prompt
                  </Button>
                </div>

                {/* Prompts Scroll List */}
                <div className="max-h-80 overflow-y-auto space-y-1.5 pr-2">
                  {prompts.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex items-start justify-between gap-3 p-2 rounded border border-border bg-background/50 hover:bg-accent/30 text-xs transition-colors"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0 mt-0.5">
                          #{idx + 1}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[9px] uppercase font-bold px-1.5 py-0 shrink-0 text-muted-foreground border-border"
                        >
                          {p.category}
                        </Badge>
                        <span className="text-foreground text-xs leading-relaxed break-words">
                          {p.text}
                        </span>
                      </div>
                      <button
                        onClick={() => handleRemovePrompt(p.id)}
                        className="text-muted-foreground hover:text-risk p-1 shrink-0"
                        title="Remove prompt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Model Configuration & Launch Bar */}
          <Card className="border-border bg-card p-6 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              LLM Model Coverage & Variance Controls
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              {(["chatgpt", "gemini", "claude", "perplexity"] as LlmModelId[]).map((m) => (
                <label
                  key={m}
                  className="flex items-center gap-2 text-xs font-bold uppercase cursor-pointer border border-border px-3 py-1.5 rounded bg-background hover:bg-accent/40"
                >
                  <input
                    type="checkbox"
                    checked={selectedModels.includes(m)}
                    onChange={() => toggleModel(m)}
                    className="rounded border-border accent-emerald-500"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
              <div>
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                  Variance Iterations (Prompt Consistency Check)
                </label>
                <select
                  value={iterations}
                  onChange={(e) => setIterations(Number(e.target.value))}
                  className="w-full h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
                >
                  <option value={3}>3x Iterations (Recommended - Fast & Reliable)</option>
                  <option value={5}>5x Iterations (High Precision Deep Audit)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                  Hard Spend Cap ($ USD)
                </label>
                <Input
                  type="number"
                  step="0.5"
                  value={spendCap}
                  onChange={(e) => setSpendCap(Number(e.target.value))}
                  className="h-8 text-xs bg-background"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-border flex justify-end">
              <Button
                onClick={handleLaunchWithCustomPrompts}
                className="w-full sm:w-auto text-xs font-bold bg-foreground text-background hover:bg-foreground/90 shadow-md"
              >
                <Play className="h-3.5 w-3.5 mr-1.5 text-emerald-400 fill-emerald-400" />
                Run Full GEO Intelligence Audit ({prompts.length} Prompts × {selectedModels.length} Models)
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
