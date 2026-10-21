"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Settings as SettingsIcon,
  User,
  Users,
  Building2,
  Shield,
  Palette,
  Sun,
  Moon,
  Monitor,
  Check,
  Bell,
  Clock,
  DollarSign,
  Webhook,
  AlertTriangle,
  Cpu,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const [orgName, setOrgName] = useState("BRAVISI Corp");
  const [userName, setUserName] = useState("Admin User");
  const [userEmail, setUserEmail] = useState("admin@bravisi.com");
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");
  const [saved, setSaved] = useState(false);

  // GEO Tracking & Alerts State
  const [scheduleFrequency, setScheduleFrequency] = useState("weekly");
  const [scoreDropThreshold, setScoreDropThreshold] = useState("5");
  const [alertCompetitorOvertake, setAlertCompetitorOvertake] = useState(true);
  const [alertHallucination, setAlertHallucination] = useState(true);
  const [alertNewCompetitor, setAlertNewCompetitor] = useState(true);
  const [alertEmail, setAlertEmail] = useState("alerts@brand.com");
  const [webhookUrl, setWebhookUrl] = useState("https://hooks.slack.com/services/T00/B00/XXXX");
  const [monthlySpendCap, setMonthlySpendCap] = useState("50.00");
  const [enforceHardCap, setEnforceHardCap] = useState(true);

  // Load persisted settings
  useEffect(() => {
    try {
      const stored = localStorage.getItem("bravisi_geo_settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.scheduleFrequency) setScheduleFrequency(parsed.scheduleFrequency);
        if (parsed.scoreDropThreshold) setScoreDropThreshold(parsed.scoreDropThreshold);
        if (parsed.alertEmail) setAlertEmail(parsed.alertEmail);
        if (parsed.webhookUrl) setWebhookUrl(parsed.webhookUrl);
        if (parsed.monthlySpendCap) setMonthlySpendCap(parsed.monthlySpendCap);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleSave = () => {
    const payload = {
      scheduleFrequency,
      scoreDropThreshold,
      alertCompetitorOvertake,
      alertHallucination,
      alertNewCompetitor,
      alertEmail,
      webhookUrl,
      monthlySpendCap,
      enforceHardCap,
    };
    try {
      localStorage.setItem("bravisi_geo_settings", JSON.stringify(payload));
    } catch (e) {
      console.error(e);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 font-sans">
      <div className="space-y-1 border-b border-border pb-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground uppercase">
          Settings & Engine Controls
        </h1>
        <p className="text-xs text-muted-foreground font-semibold">
          Configure automated GEO crawler schedules, score drop alerts, webhooks, and project spend caps.
        </p>
      </div>

      {/* 1. Scheduled Re-runs & Automated Tracking */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              Scheduled Re-runs & Tracking Cadence
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                Audit Execution Cadence
              </label>
              <select
                value={scheduleFrequency}
                onChange={(e) => setScheduleFrequency(e.target.value)}
                className="w-full h-9 rounded border border-border bg-background px-3 text-xs text-foreground font-semibold"
              >
                <option value="daily">Daily Crawl (High-Velocity Tracking)</option>
                <option value="weekly">Weekly Cadence (Recommended)</option>
                <option value="monthly">Monthly Snapshot</option>
                <option value="manual">Manual Trigger Only</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                Active Project Spend Cap ($ USD)
              </label>
              <div className="relative flex items-center">
                <DollarSign className="absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={monthlySpendCap}
                  onChange={(e) => setMonthlySpendCap(e.target.value)}
                  className="pl-9 h-9 text-xs bg-background font-mono"
                  placeholder="50.00"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1 text-xs">
            <input
              type="checkbox"
              id="hard-cap-check"
              checked={enforceHardCap}
              onChange={(e) => setEnforceHardCap(e.target.checked)}
              className="accent-emerald-500 rounded border-border"
            />
            <label htmlFor="hard-cap-check" className="text-foreground font-semibold cursor-pointer">
              Enforce strict hard spend cap: Automatically abort and pause multi-model runs before budget is exceeded.
            </label>
          </div>
        </CardContent>
      </Card>

      {/* 2. Intelligent Alerts & Webhooks */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-sky-500" />
            <CardTitle className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              Automated Score & Competitor Alerts
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div className="space-y-3">
            <label className="text-[10px] font-extrabold text-muted-foreground uppercase block">
              Trigger Conditions
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2.5 p-3 rounded border border-border bg-background cursor-pointer">
                <input
                  type="checkbox"
                  checked={true}
                  readOnly
                  className="accent-sky-500 rounded"
                />
                <div>
                  <span className="font-bold text-foreground block">AI Visibility Score Drop</span>
                  <span className="text-[10px] text-muted-foreground">Alert when score drops by more than {scoreDropThreshold} points</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded border border-border bg-background cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertCompetitorOvertake}
                  onChange={(e) => setAlertCompetitorOvertake(e.target.checked)}
                  className="accent-sky-500 rounded"
                />
                <div>
                  <span className="font-bold text-foreground block">Competitor Overtake</span>
                  <span className="text-[10px] text-muted-foreground">Alert when rival takes top rank on a tracked buyer query</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded border border-border bg-background cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertHallucination}
                  onChange={(e) => setAlertHallucination(e.target.checked)}
                  className="accent-sky-500 rounded"
                />
                <div>
                  <span className="font-bold text-foreground block">Hallucination Detected</span>
                  <span className="text-[10px] text-muted-foreground">Alert when an LLM outputs unverified factual specs</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded border border-border bg-background cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertNewCompetitor}
                  onChange={(e) => setAlertNewCompetitor(e.target.checked)}
                  className="accent-sky-500 rounded"
                />
                <div>
                  <span className="font-bold text-foreground block">New Competitor Emergence</span>
                  <span className="text-[10px] text-muted-foreground">Alert when an unindexed competitor is cited</span>
                </div>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                Notification Email
              </label>
              <Input
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                className="h-9 text-xs bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-muted-foreground uppercase">
                Webhook Endpoint (Slack / Discord / Zapier)
              </label>
              <div className="relative flex items-center">
                <Webhook className="absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="pl-9 h-9 text-xs bg-background font-mono"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          className="text-xs font-bold bg-foreground text-background hover:bg-foreground/90 px-6 h-9"
        >
          {saved ? (
            <>
              <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> Saved Settings
            </>
          ) : (
            "Save Engine Configuration"
          )}
        </Button>
      </div>
    </motion.div>
  );
}
