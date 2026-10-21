"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import type { AnalysisResult, GeoRunResult, EntityProfile } from "@/lib/schemas";

interface BrandData {
  brandName: string;
  websiteUrl: string;
  productUrl: string;
  competitors: string;
  isFamous: boolean;
  analysisResult: AnalysisResult | null;
  geoRunResult: GeoRunResult | null;
  entityProfile: EntityProfile | null;
}

interface BrandContextType extends BrandData {
  setBrandData: (data: Partial<BrandData>) => void;
  setGeoRunResult: (result: GeoRunResult) => void;
  setEntityProfile: (profile: EntityProfile) => void;
  clearBrandData: () => void;
  isAnalyzed: boolean;
  isGeoAnalyzed: boolean;
  isAnalyzing: boolean;
  setIsAnalyzing: (val: boolean) => void;
  stageMessage: string;
  setStageMessage: (val: string) => void;
}

const defaultState: BrandData = {
  brandName: "",
  websiteUrl: "",
  productUrl: "",
  competitors: "",
  isFamous: false,
  analysisResult: null,
  geoRunResult: null,
  entityProfile: null,
};

const BrandContext = createContext<BrandContextType | undefined>(undefined);

export function BrandProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BrandData>(defaultState);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stageMessage, setStageMessage] = useState("");

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("bravisi_brand_context");
      if (stored) {
        setState(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load brand context from localStorage:", e);
    }
    setIsInitialized(true);
  }, []);

  // Save to localStorage when state changes
  useEffect(() => {
    if (!isInitialized) return;
    try {
      localStorage.setItem("bravisi_brand_context", JSON.stringify(state));
    } catch (e) {
      console.error("Failed to save brand context to localStorage:", e);
    }
  }, [state, isInitialized]);

  const setBrandData = (data: Partial<BrandData>) => {
    setState((prev) => ({ ...prev, ...data }));
  };

  const setGeoRunResult = (result: GeoRunResult) => {
    setState((prev) => ({
      ...prev,
      geoRunResult: result,
      entityProfile: result.entityProfile,
      brandName: result.entityProfile.brandName,
      websiteUrl: result.entityProfile.url,
      productUrl: result.entityProfile.url,
    }));
  };

  const setEntityProfile = (profile: EntityProfile) => {
    setState((prev) => ({
      ...prev,
      entityProfile: profile,
      brandName: profile.brandName,
      websiteUrl: profile.url,
      productUrl: profile.url,
    }));
  };

  const clearBrandData = () => {
    setState(defaultState);
    try {
      localStorage.removeItem("bravisi_brand_context");
    } catch (e) {
      console.error("Failed to clear brand context from localStorage:", e);
    }
  };

  return (
    <BrandContext.Provider
      value={{
        ...state,
        setBrandData,
        setGeoRunResult,
        setEntityProfile,
        clearBrandData,
        isAnalyzed: !!state.analysisResult || !!state.geoRunResult,
        isGeoAnalyzed: !!state.geoRunResult,
        isAnalyzing,
        setIsAnalyzing,
        stageMessage,
        setStageMessage,
      }}
    >
      {children}
    </BrandContext.Provider>
  );
}

export function useBrand() {
  const context = useContext(BrandContext);
  if (context === undefined) {
    throw new Error("useBrand must be used within a BrandProvider");
  }
  return context;
}
