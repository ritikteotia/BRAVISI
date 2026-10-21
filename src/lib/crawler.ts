import { GoogleGenAI, Type } from "@google/genai";
import { EntityProfileSchema, type EntityProfile } from "@/lib/schemas";

// ============================================================
// BRAVISI — Real Web Crawler & Technical Audit Engine
// ============================================================

export interface CrawlAuditItem {
  name: string;
  status: "pass" | "fail" | "warning";
  category: "Crawlability" | "Metadata" | "Structured Data" | "Performance";
  impact: string;
  why: string;
  howToFix: string;
  autoFix?: string;
}

export interface CrawlData {
  domain: string;
  rootUrl: string;
  isReachable: boolean;
  latencyMs: number;
  pageTitle: string;
  metaDescription: string;
  pageSnippet: string;
  ogTags: {
    title?: string;
    description?: string;
    image?: string;
    url?: string;
  };
  detectedSchemas: string[];
  robots: {
    status: "found" | "missing" | "error";
    statusCode?: number;
    rawContent?: string;
    blocksAiBots: boolean;
    blockedBots: string[];
    sitemapUrl?: string;
  };
  sitemap: {
    status: "found" | "missing" | "error";
    statusCode?: number;
    urlCount?: number;
  };
  llmsTxt: {
    status: "found" | "missing" | "error";
    statusCode?: number;
    rawContent?: string;
  };
  pageClarityScore: number;
  auditItems: CrawlAuditItem[];
  auditScore: number;
}

export function extractCleanDomain(rawUrl: string): { domain: string; rootUrl: string } {
  let cleaned = rawUrl.trim().toLowerCase();
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }

  try {
    const parsed = new URL(cleaned);
    let host = parsed.hostname;
    if (host.startsWith("www.")) {
      host = host.slice(4);
    }
    return {
      domain: host,
      rootUrl: `${parsed.protocol}//${host}`,
    };
  } catch {
    const stripped = cleaned
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split(/[/:?#]/)[0];
    return {
      domain: stripped,
      rootUrl: `https://${stripped}`,
    };
  }
}

const COMMON_AI_BOTS = [
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Anthropic-AI",
  "Google-Extended",
  "PerplexityBot",
  "CCBot",
  "Bytespider",
];

export async function crawlWebsite(targetUrl: string, brandName: string): Promise<CrawlData> {
  const { domain, rootUrl } = extractCleanDomain(targetUrl);
  const startTime = Date.now();

  let isReachable = false;
  let latencyMs = 0;
  let pageTitle = "";
  let metaDescription = "";
  let pageSnippet = "";
  const ogTags: CrawlData["ogTags"] = {};
  const detectedSchemas: string[] = [];

  const robotsInfo: CrawlData["robots"] = {
    status: "missing",
    blocksAiBots: false,
    blockedBots: [],
  };

  const sitemapInfo: CrawlData["sitemap"] = {
    status: "missing",
  };

  const defaultHeaders = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 (compatible; BravisiBot/1.0; +https://bravisi.ai)",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
  };

  // 1. Fetch Homepage HTML
  try {
    const fetchStart = Date.now();
    const res = await fetch(rootUrl, {
      headers: defaultHeaders,
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    latencyMs = Date.now() - fetchStart;

    if (res.ok) {
      isReachable = true;
      const html = await res.text();

      // Extract Title
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) {
        pageTitle = titleMatch[1].trim();
      }

      // Extract Meta Description
      const metaMatch =
        html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
      if (metaMatch) {
        metaDescription = metaMatch[1].trim();
      }

      // Extract Open Graph Tags
      const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
      if (ogTitleMatch) ogTags.title = ogTitleMatch[1].trim();

      const ogDescMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
      if (ogDescMatch) ogTags.description = ogDescMatch[1].trim();

      const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
      if (ogImageMatch) ogTags.image = ogImageMatch[1].trim();

      const ogUrlMatch = html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
      if (ogUrlMatch) ogTags.url = ogUrlMatch[1].trim();

      // Extract JSON-LD Schemas
      const jsonLdRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
      let match: RegExpExecArray | null;
      while ((match = jsonLdRegex.exec(html)) !== null) {
        try {
          const parsed = JSON.parse(match[1]);
          const extractTypes = (obj: unknown): void => {
            if (!obj || typeof obj !== "object") return;
            if (Array.isArray(obj)) {
              obj.forEach(extractTypes);
              return;
            }
            const record = obj as Record<string, unknown>;
            if (record["@type"]) {
              const types = Array.isArray(record["@type"]) ? record["@type"] : [record["@type"]];
              types.forEach((t) => {
                if (typeof t === "string" && !detectedSchemas.includes(t)) {
                  detectedSchemas.push(t);
                }
              });
            }
            if (record["@graph"] && Array.isArray(record["@graph"])) {
              record["@graph"].forEach(extractTypes);
            }
          };
          extractTypes(parsed);
        } catch {
          // invalid json block in script tag, ignore
        }
      }

      // Extract Text Content Snippet for AI contextual evaluation
      const cleanHtml = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
        .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      pageSnippet = cleanHtml.slice(0, 1200);
    }
  } catch (err) {
    console.warn(`[Crawler] Failed to reach homepage ${rootUrl}:`, err instanceof Error ? err.message : err);
    latencyMs = Date.now() - startTime;
  }

  // 2. Crawl robots.txt
  try {
    const robotsUrl = `${rootUrl}/robots.txt`;
    const res = await fetch(robotsUrl, {
      headers: defaultHeaders,
      signal: AbortSignal.timeout(5000),
      redirect: "follow",
    });
    robotsInfo.statusCode = res.status;

    if (res.ok) {
      robotsInfo.status = "found";
      const text = await res.text();
      robotsInfo.rawContent = text;

      // Extract Sitemap line
      const sitemapMatch = text.match(/Sitemap:\s*([^\r\n]+)/i);
      if (sitemapMatch) {
        robotsInfo.sitemapUrl = sitemapMatch[1].trim();
      }

      // Check if AI crawlers are explicitly disallowed
      const blocked: string[] = [];
      for (const bot of COMMON_AI_BOTS) {
        const botRegex = new RegExp(`User-agent:\\s*${bot}[\\s\\S]*?Disallow:\\s*\\/`, "i");
        if (botRegex.test(text)) {
          blocked.push(bot);
        }
      }

      // Check universal disallow
      const universalDisallow = /User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/m.test(text);
      if (universalDisallow) {
        robotsInfo.blocksAiBots = true;
        robotsInfo.blockedBots = COMMON_AI_BOTS;
      } else if (blocked.length > 0) {
        robotsInfo.blocksAiBots = true;
        robotsInfo.blockedBots = blocked;
      }
    } else {
      robotsInfo.status = res.status === 404 ? "missing" : "error";
    }
  } catch {
    robotsInfo.status = "error";
  }

  // 3. Crawl sitemap.xml
  try {
    const sitemapTarget = robotsInfo.sitemapUrl || `${rootUrl}/sitemap.xml`;
    const res = await fetch(sitemapTarget, {
      headers: defaultHeaders,
      signal: AbortSignal.timeout(5000),
      redirect: "follow",
    });
    sitemapInfo.statusCode = res.status;

    if (res.ok) {
      sitemapInfo.status = "found";
      const xml = await res.text();
      const locMatches = xml.match(/<loc>/gi);
      sitemapInfo.urlCount = locMatches ? locMatches.length : 1;
    } else {
      sitemapInfo.status = res.status === 404 ? "missing" : "error";
    }
  } catch {
    sitemapInfo.status = "error";
  }

  // 4. Crawl llms.txt (AI Directives)
  const llmsTxtInfo: CrawlData["llmsTxt"] = {
    status: "missing",
  };
  try {
    const llmsTarget = `${rootUrl}/llms.txt`;
    const res = await fetch(llmsTarget, {
      headers: defaultHeaders,
      signal: AbortSignal.timeout(4000),
      redirect: "follow",
    });
    llmsTxtInfo.statusCode = res.status;
    if (res.ok) {
      llmsTxtInfo.status = "found";
      const text = await res.text();
      llmsTxtInfo.rawContent = text.slice(0, 3000);
    } else {
      llmsTxtInfo.status = res.status === 404 ? "missing" : "error";
    }
  } catch {
    llmsTxtInfo.status = "error";
  }

  // Calculate Page Clarity Score (0-100)
  let pageClarityScore = 60;
  if (pageTitle && pageTitle.length > 10 && pageTitle.length < 80) pageClarityScore += 10;
  if (metaDescription && metaDescription.length > 50) pageClarityScore += 10;
  if (pageSnippet && pageSnippet.length > 300) pageClarityScore += 10;
  if (detectedSchemas.length > 0) pageClarityScore += 10;
  pageClarityScore = Math.min(100, Math.max(10, pageClarityScore));

  // 5. Build Real Technical Audit Items
  const auditItems: CrawlAuditItem[] = [];

  // Item 1: robots.txt
  if (robotsInfo.status === "found" && !robotsInfo.blocksAiBots) {
    auditItems.push({
      name: "robots.txt",
      status: "pass",
      category: "Crawlability",
      impact: "AI search bots can crawl your pages and index product features.",
      why: "robots.txt is live and allows conversational AI crawlers without restricting access.",
      howToFix: "Maintain accessible routes for GPTBot, ClaudeBot, and Google-Extended as your site grows.",
    });
  } else if (robotsInfo.status === "found" && robotsInfo.blocksAiBots) {
    auditItems.push({
      name: "robots.txt",
      status: "fail",
      category: "Crawlability",
      impact: "AI crawlers cannot index blocked content, reducing visibility in AI models by up to 80%.",
      why: `Your robots.txt blocks AI crawlers (${robotsInfo.blockedBots.join(", ")}). Conversational engines cannot ingest your docs or features.`,
      howToFix: "Update robots.txt to explicitly allow GPTBot, ClaudeBot, and Google-Extended.",
      autoFix: `User-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: ${rootUrl}/sitemap.xml`,
    });
  } else {
    auditItems.push({
      name: "robots.txt",
      status: "warning",
      category: "Crawlability",
      impact: "Without an explicit robots.txt, crawlers rely on default heuristics or skip subpaths.",
      why: `No robots.txt was found at ${rootUrl}/robots.txt (HTTP ${robotsInfo.statusCode ?? "error"}).`,
      howToFix: `Deploy a valid robots.txt file at ${rootUrl}/robots.txt specifying public routes and your sitemap.`,
      autoFix: `User-agent: *\nAllow: /\nAllow: /docs/\nAllow: /blog/\n\nSitemap: ${rootUrl}/sitemap.xml`,
    });
  }

  // Item 2: sitemap.xml
  if (sitemapInfo.status === "found") {
    auditItems.push({
      name: "sitemap.xml",
      status: "pass",
      category: "Crawlability",
      impact: "Discovers and indexes all available page routes efficiently.",
      why: `XML sitemap discovered at ${robotsInfo.sitemapUrl || `${rootUrl}/sitemap.xml`} containing ~${sitemapInfo.urlCount || 1} URL references.`,
      howToFix: "Ensure new product releases, blog updates, and docs automatically ping this sitemap.",
    });
  } else {
    auditItems.push({
      name: "sitemap.xml",
      status: "fail",
      category: "Crawlability",
      impact: "Without a sitemap, AI crawlers miss up to 40% of deep pages during indexing passes.",
      why: `XML sitemap could not be located at ${rootUrl}/sitemap.xml (HTTP ${sitemapInfo.statusCode ?? "error"}).`,
      howToFix: "Generate a comprehensive XML sitemap including public landing pages, docs, and blogs.",
      autoFix: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${rootUrl}/</loc>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>${rootUrl}/docs</loc>\n    <priority>0.9</priority>\n  </url>\n  <url>\n    <loc>${rootUrl}/pricing</loc>\n    <priority>0.8</priority>\n  </url>\n</urlset>`,
    });
  }

  // Item 3: Open Graph Tags
  const hasOg = Boolean(ogTags.title && ogTags.description);
  if (hasOg) {
    auditItems.push({
      name: "Open Graph Tags",
      status: "pass",
      category: "Metadata",
      impact: "Enables rich card previews and contextual semantic classification.",
      why: `Detected og:title ("${ogTags.title?.slice(0, 40)}...") and og:description tags.`,
      howToFix: "Ensure dynamic Open Graph images are generated for comparison and pricing pages.",
    });
  } else {
    auditItems.push({
      name: "Open Graph Tags",
      status: "warning",
      category: "Metadata",
      impact: "Missing OG tags reduce social sharing effectiveness and AI model context understanding by 25%.",
      why: "Key Open Graph tags (og:title, og:description, or og:image) were missing from the homepage.",
      howToFix: "Add standard Open Graph meta properties to your root layout and key subpages.",
      autoFix: `<meta property="og:title" content="${pageTitle || brandName}" />\n<meta property="og:description" content="${metaDescription || `Discover ${brandName} — official platform and features.`}" />\n<meta property="og:image" content="${rootUrl}/og-image.png" />\n<meta property="og:url" content="${rootUrl}" />\n<meta property="og:type" content="website" />`,
    });
  }

  // Item 4: JSON-LD Organization
  const hasOrgSchema = detectedSchemas.some((s) => ["Organization", "Corporation", "LocalBusiness"].includes(s));
  if (hasOrgSchema) {
    auditItems.push({
      name: "JSON-LD Organization",
      status: "pass",
      category: "Structured Data",
      impact: "Establishes canonical brand entity in Google Knowledge Graph and LLM memory.",
      why: "Valid Organization schema detected in structured data tags.",
      howToFix: "Keep sameAs links up-to-date with your official Twitter/X, LinkedIn, and GitHub profiles.",
    });
  } else {
    auditItems.push({
      name: "JSON-LD Organization",
      status: "fail",
      category: "Structured Data",
      impact: "Missing Organization schema prevents AI models from establishing strong brand entity associations.",
      why: "No Organization or Corporation schema found in any <script type=\"application/ld+json\"> blocks.",
      howToFix: "Inject JSON-LD Organization structured data containing your official brand name, logo, and social handles.",
      autoFix: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": "${brandName}",\n  "url": "${rootUrl}",\n  "logo": "${rootUrl}/logo.png",\n  "sameAs": [\n    "https://twitter.com/${brandName.toLowerCase().replace(/\s+/g, "")}",\n    "https://linkedin.com/company/${brandName.toLowerCase().replace(/\s+/g, "")}"\n  ]\n}\n</script>`,
    });
  }

  // Item 5: FAQ Schema
  const hasFaqSchema = detectedSchemas.includes("FAQPage");
  if (hasFaqSchema) {
    auditItems.push({
      name: "FAQ Schema",
      status: "pass",
      category: "Structured Data",
      impact: "FAQ schema increases AI recommendation probability by up to 40% for conversational queries.",
      why: "FAQPage schema is live, allowing conversational bots to parse direct question/answer pairs.",
      howToFix: "Regularly add newly trending customer queries to your FAQPage markup.",
    });
  } else {
    auditItems.push({
      name: "FAQ Schema",
      status: "warning",
      category: "Structured Data",
      impact: "FAQ schema increases AI recommendation probability by up to 40% for question-based queries.",
      why: "No FAQPage structured data was found. Conversational LLMs rely on FAQ schemas to answer user questions.",
      howToFix: "Add FAQPage schema to pages containing Q&A sections or pricing explanations.",
      autoFix: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "FAQPage",\n  "mainEntity": [{\n    "@type": "Question",\n    "name": "What is ${brandName}?",\n    "acceptedAnswer": {\n      "@type": "Answer",\n      "text": "${brandName} is a comprehensive solution providing top-tier services."\n    }\n  }]\n}\n</script>`,
    });
  }

  // Item 6: Breadcrumb Schema
  const hasBreadcrumbSchema = detectedSchemas.includes("BreadcrumbList");
  if (hasBreadcrumbSchema) {
    auditItems.push({
      name: "Breadcrumb Schema",
      status: "pass",
      category: "Structured Data",
      impact: "Improves hierarchical content understanding across AI search vectors.",
      why: "BreadcrumbList schema detected, mapping site hierarchy accurately.",
      howToFix: "Verify breadcrumbs stay synced across multi-level documentation pages.",
    });
  } else {
    auditItems.push({
      name: "Breadcrumb Schema",
      status: "warning",
      category: "Structured Data",
      impact: "Breadcrumb schema improves content hierarchy understanding by AI crawlers by 20%.",
      why: "Missing BreadcrumbList structured data reduces AI models' ability to understand nested features.",
      howToFix: "Implement BreadcrumbList schema across docs, blog, and category hierarchies.",
      autoFix: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "BreadcrumbList",\n  "itemListElement": [{\n    "@type": "ListItem",\n    "position": 1,\n    "name": "Home",\n    "item": "${rootUrl}"\n  }]\n}\n</script>`,
    });
  }

  // Item 7: Page Speed
  if (latencyMs > 0 && latencyMs <= 850) {
    auditItems.push({
      name: "Page Speed",
      status: "pass",
      category: "Performance",
      impact: "Fast initial server response ensures AI crawlers index pages without hitting crawl budgets.",
      why: `Server response latency measured at ${latencyMs}ms (optimal threshold: <850ms).`,
      howToFix: "Maintain edge caching and CDN distribution to preserve sub-second response times globally.",
    });
  } else if (latencyMs > 850 && latencyMs <= 2200) {
    auditItems.push({
      name: "Page Speed",
      status: "warning",
      category: "Performance",
      impact: "Moderate latency may cause aggressive AI crawlers to skip deeper routes during batch indexing.",
      why: `Server response latency measured at ${latencyMs}ms (acceptable, but above ideal 850ms).`,
      howToFix: "Enable gzip/brotli compression, optimize static assets, and use edge caching.",
    });
  } else {
    auditItems.push({
      name: "Page Speed",
      status: "fail",
      category: "Performance",
      impact: "Slow pages are deprioritized by AI crawlers, reducing overall content indexing coverage.",
      why: `Server response time was ${latencyMs > 0 ? `${latencyMs}ms` : "unresponsive/timed out"}, exceeding recommended thresholds.`,
      howToFix: "Audit server response time, utilize edge CDN hosting, and compress heavy payloads.",
    });
  }

  // Item 8: Meta Descriptions
  if (metaDescription && metaDescription.length >= 70 && metaDescription.length <= 180) {
    auditItems.push({
      name: "Meta Descriptions",
      status: "pass",
      category: "Metadata",
      impact: "Provides clear, concise semantic summaries directly cited in conversational responses.",
      why: `High-quality meta description detected (${metaDescription.length} characters): "${metaDescription.slice(0, 60)}..."`,
      howToFix: "Keep meta descriptions keyword-rich and aligned with primary conversational search queries.",
    });
  } else if (metaDescription) {
    auditItems.push({
      name: "Meta Descriptions",
      status: "warning",
      category: "Metadata",
      impact: "Non-optimal description lengths (too short or too long) cause AI models to truncate or synthesize summaries.",
      why: `Meta description is ${metaDescription.length} characters (recommended: 120-160 characters).`,
      howToFix: "Refine meta description length to 120-160 characters focusing on key product value props.",
      autoFix: `<meta name="description" content="${metaDescription.slice(0, 155)}..." />`,
    });
  } else {
    auditItems.push({
      name: "Meta Descriptions",
      status: "fail",
      category: "Metadata",
      impact: "Quality meta descriptions help AI models understand page context, improving citation accuracy by 15%.",
      why: "No meta description tag found on the homepage.",
      howToFix: "Add a compelling 140-160 character meta description explaining your product value.",
      autoFix: `<meta name="description" content="${brandName} offers leading solutions to empower modern businesses. Discover features, pricing, and integrations." />`,
    });
  }

  // Item 9: llms.txt AI File
  if (llmsTxtInfo.status === "found") {
    auditItems.push({
      name: "llms.txt Specification",
      status: "pass",
      category: "Crawlability",
      impact: "Supplies foundational product knowledge directly formatted for LLM context windows.",
      why: "/llms.txt file detected with structured documentation references.",
      howToFix: "Keep /llms.txt up to date with new product releases, API endpoints, and pricing tiers.",
    });
  } else {
    auditItems.push({
      name: "llms.txt Specification",
      status: "warning",
      category: "Crawlability",
      impact: "/llms.txt enables conversational AI engines to ingest structured product context seamlessly.",
      why: "No /llms.txt file detected at the domain root.",
      howToFix: "Deploy an /llms.txt markdown file outlining brand identity, core documentation, and feature guides.",
      autoFix: `# ${brandName || domain}\n\n> ${metaDescription || "Leading enterprise solution."}\n\n## Core Docs\n- [Product Overview](${rootUrl}/overview)\n- [Pricing Guide](${rootUrl}/pricing)`,
    });
  }

  // Calculate audit score
  const passedCount = auditItems.filter((i) => i.status === "pass").length;
  const warningCount = auditItems.filter((i) => i.status === "warning").length;
  const auditScore = Math.round(((passedCount * 1 + warningCount * 0.5) / auditItems.length) * 100);

  return {
    domain,
    rootUrl,
    isReachable,
    latencyMs,
    pageTitle,
    metaDescription,
    pageSnippet,
    ogTags,
    detectedSchemas,
    robots: robotsInfo,
    sitemap: sitemapInfo,
    llmsTxt: llmsTxtInfo,
    pageClarityScore,
    auditItems,
    auditScore,
  };
}

// ============================================================
// Entity Profile Extraction Pipeline
// ============================================================

export async function extractEntityProfile(
  targetUrl: string,
  userHintBrand?: string,
  userHintCategory?: string,
  userHintCompetitors: string[] = []
): Promise<EntityProfile> {
  const crawl = await crawlWebsite(targetUrl, userHintBrand || "");
  const { domain, rootUrl } = extractCleanDomain(targetUrl);

  const fallbackBrand =
    userHintBrand?.trim() ||
    crawl.ogTags.title?.split(/[|\-–:]/)[0]?.trim() ||
    domain.replace(/\.[a-z.]+$/, "").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const fallbackProduct =
    crawl.pageTitle?.split(/[|\-–:]/)[0]?.trim() || `${fallbackBrand} Core Product`;

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `
You are an expert AI entity profiling system for GEO (Generative Engine Optimization).
Extract an authoritative, factual Entity Profile for the product at URL: ${targetUrl} (${domain}).

CRAWLED SITE CONTEXT:
- Root URL: ${rootUrl}
- Title: "${crawl.pageTitle}"
- Meta Description: "${crawl.metaDescription}"
- OpenGraph Title: "${crawl.ogTags.title || ""}"
- Detected Schemas: ${crawl.detectedSchemas.join(", ") || "None"}
- Text Content Snippet: "${crawl.pageSnippet.slice(0, 1500)}"
- User Provided Brand Hint: "${userHintBrand || "None"}"
- User Provided Category Hint: "${userHintCategory || "None"}"
- User Provided Competitor Hints: "${userHintCompetitors.join(", ") || "None"}"

Extract and return strict JSON conforming to this schema:
{
  "productName": "Exact name of the product or service",
  "brandName": "Canonical brand name",
  "aliases": ["common brand abbreviations or spelling variations"],
  "category": "Primary industry or market category (e.g. Healthcare Devices, B2B SaaS, CRM)",
  "subCategory": "Specific niche (e.g. Infrared Thermometers, Project Management)",
  "keyFeatures": ["4 to 6 clear, factual product features or capabilities"],
  "pricingModel": "One of: Free | Freemium | Subscription | One-Time | Enterprise | Custom | Unknown",
  "startingPrice": "e.g. $49 or ₹1,499 or Contact Sales if detectable",
  "pricingSummary": "1 sentence describing the pricing structure",
  "positioning": "Crisp 1-2 sentence core value proposition and positioning statement",
  "targetAudience": ["3-4 target customer personas or buyer segments"],
  "competitors": ["3-5 direct real-world market competitors in this category"]
}
`;

      const entityExtractionSchema = {
        type: Type.OBJECT,
        properties: {
          productName: { type: Type.STRING },
          brandName: { type: Type.STRING },
          aliases: { type: Type.ARRAY, items: { type: Type.STRING } },
          category: { type: Type.STRING },
          subCategory: { type: Type.STRING },
          keyFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
          pricingModel: {
            type: Type.STRING,
            enum: ["Free", "Freemium", "Subscription", "One-Time", "Enterprise", "Custom", "Unknown"],
          },
          startingPrice: { type: Type.STRING },
          pricingSummary: { type: Type.STRING },
          positioning: { type: Type.STRING },
          targetAudience: { type: Type.ARRAY, items: { type: Type.STRING } },
          competitors: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["productName", "brandName", "category", "keyFeatures", "pricingModel", "positioning"],
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: entityExtractionSchema,
          temperature: 0.1,
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        const mergedCompetitors = Array.from(
          new Set([...userHintCompetitors, ...(parsed.competitors || [])])
        ).filter(Boolean);

        return EntityProfileSchema.parse({
          url: targetUrl,
          domain,
          productName: parsed.productName || fallbackProduct,
          brandName: parsed.brandName || fallbackBrand,
          aliases: parsed.aliases || [fallbackBrand],
          category: userHintCategory || parsed.category || "Technology & Software",
          subCategory: parsed.subCategory,
          keyFeatures: parsed.keyFeatures && parsed.keyFeatures.length > 0
            ? parsed.keyFeatures.slice(0, 6)
            : ["Reliable core performance", "Cloud-connected architecture", "User-friendly interface"],
          pricing: {
            model: parsed.pricingModel || "Unknown",
            startingPrice: parsed.startingPrice || undefined,
            summary: parsed.pricingSummary || undefined,
          },
          positioning: parsed.positioning || crawl.metaDescription || `${fallbackBrand} delivers solutions for modern users.`,
          targetAudience: parsed.targetAudience && parsed.targetAudience.length > 0
            ? parsed.targetAudience
            : ["Enterprise buyers", "Individual consumers", "Industry professionals"],
          region: "global",
          language: "en",
          competitors: mergedCompetitors.length > 0 ? mergedCompetitors : ["Market Leader A", "Market Leader B"],
          isVerified: false,
          extractedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn("[EntityProfile] Gemini extraction failed, falling back to heuristic parsing:", err);
    }
  }

  // Heuristic rule-based fallback
  const detectedCategory = userHintCategory || (
    crawl.pageTitle?.toLowerCase().includes("thermometer") || crawl.pageTitle?.toLowerCase().includes("health")
      ? "Home Healthcare & Medical Devices"
      : crawl.pageTitle?.toLowerCase().includes("database") || crawl.pageSnippet?.toLowerCase().includes("postgres")
      ? "Cloud Database Solutions"
      : "Software & Technology"
  );

  return EntityProfileSchema.parse({
    url: targetUrl,
    domain,
    productName: fallbackProduct,
    brandName: fallbackBrand,
    aliases: [fallbackBrand, fallbackBrand.replace(/\s+/g, ""), fallbackBrand.toLowerCase()],
    category: detectedCategory,
    subCategory: "General Category",
    keyFeatures: [
      "High reliability and accuracy",
      "User-friendly operation",
      "Comprehensive warranty and support",
      "Industry-compliant manufacturing",
    ],
    pricing: {
      model: "Unknown",
      summary: "Pricing varies by configuration and distribution partner.",
    },
    positioning:
      crawl.metaDescription ||
      `${fallbackBrand} is an established provider of high-grade ${detectedCategory} solutions.`,
    targetAudience: ["Healthcare professionals", "Enterprise teams", "Consumer households"],
    region: "global",
    language: "en",
    competitors: userHintCompetitors.length > 0 ? userHintCompetitors : ["Omron", "Braun", "Philips"],
    isVerified: false,
    extractedAt: new Date().toISOString(),
  });
}

