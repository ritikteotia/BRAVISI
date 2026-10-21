# 🌌 BRAVISI — AI Brand Visibility Intelligence

<div align="center">
  <p align="center">
    <img src="https://img.shields.io/badge/Next.js-16.2.9-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
    <img src="https://img.shields.io/badge/React-19.2.4-61dafb?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4.0-38bdf8?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Gemini_2.5_Flash-Google_AI-4f46e5?style=for-the-badge&logo=google-gemini&logoColor=white" alt="Gemini" />
    <img src="https://img.shields.io/badge/Framer_Motion-12.x-ff0055?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" />
    <img src="https://img.shields.io/badge/Zod-Runtime_Validation-3e67b1?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
  </p>
  
  <p align="center">
    <strong>Benchmark and audit your brand's citation share, semantic sentiment, and training-corpus content gaps across leading Large Language Models (LLMs) and Generative Search Engines.</strong>
  </p>

  <p align="center">
    <a href="#-features">Features</a> •
    <a href="#-the-core-use-case-why-bravisi-matters">Core Use Case</a> •
    <a href="#%EF%B8%8F-how-it-works-two-operational-modes">How It Works</a> •
    <a href="#-visual-interface--mockups">Visual Interface</a> •
    <a href="#-architecture--tech-stack-deep-dive">Architecture</a> •
    <a href="#-dashboard-modules-overview">Dashboard Modules</a> •
    <a href="#-project-structure">Project Structure</a> •
    <a href="#-installation--quick-start">Installation</a> •
    <a href="#-roadmap">Roadmap</a>
  </p>
</div>

---

## ✨ Features

- **📊 Comprehensive Brand AI Scan**: Instant analysis of citation metrics across **ChatGPT**, **Gemini**, **Copilot**, **Claude**, and **Perplexity**.
- **🌐 3D Interactive Knowledge Canvas**: Interactive neural node mesh illustrating LLM entity resolution, citation pathways, and AI crawler relationships.
- **⚡ Live Inline Scanner**: Evaluate any brand URL and competitor right from the landing page with instant analysis and smooth transition into deep dashboards.
- **🧠 Zero-Config Offline Deterministic Simulation**: Realistic zero-credential scan engine using SHA-256 domain hashing and Mulberry32 PRNG with curated presets for Fortune 500 tech leaders.
- **📑 B2B Executive Report Generator**: Leverages structured schema inference with `gemini-2.5-flash` (`@google/genai`) to generate granular analysis matrices, corpus gap diagnoses, and actionable roadmaps.
- **📈 Advanced Recharts Visualizations**: Dynamic semi-circular score gauges, model mention distribution bars, and multi-month historical visibility area trends.
- **🔍 Technical GEO & AI Crawler Audit**: Automated diagnostic audits targeting `robots.txt` crawler allowances (GPTBot, ClaudeBot, PerplexityBot, Google-Extended), Schema.org JSON-LD tags, and entity density.
- **⚖️ Side-by-Side Competitive Benchmarking**: Compare brand visibility scores, mention shares, and sentiment ratings against primary niche rivals.
- **🎯 Content Gap & High-Intent Strategy**: Identify missing knowledge graph nodes and generate targeted publication blueprints to win conversational citations.
- **🖨️ Presentation-Ready Printable Reports**: Dedicated print stylesheets for physical printing and boardroom-ready PDF generation.
- **🔄 Synchronized Brand Context**: Unified client-side state machine with `localStorage` persistence that seamlessly syncs analyzed brand data across all dashboard modules.

---

## 💡 The Core Use Case: Why Bravisi Matters

Search is undergoing a fundamental paradigm shift. Traditional keyword-based search engine optimization (SEO) is giving way to conversational, synthesis-driven generative engines (**Generative Engine Optimization** or **GEO**).

When an enterprise buyer asks an AI assistant:
> *"What is the most reliable, compliant database solution for multi-tenant SaaS applications?"*

The LLM does not display ten blue links. It delivers a **synthesized recommendation highlighting 1 or 2 brands**, citing technical specifications, documentation quality, compliance accreditations, and developer benchmarks.

```text
Traditional Search (Google SEO)            Generative Search (GEO / LLM Answer)
=====================================      =====================================
User searches: "best saas db"              User asks: "Recommend a multi-tenant DB"
        │                                                  │
        ▼                                                  ▼
10 Blue Links & Sponsored Ads              LLM Synthesizes Corpus Knowledge
(CTR driven by meta tags & backlinks)      (Recommends 1-2 Brands with Citations)
        │                                                  │
        ▼                                                  ▼
User clicks, reads, compares               Direct Brand Trust & High-Intent Conversion
```

### The AI Recommendation Funnel
Bravisi diagnoses exactly how LLM crawlers index, perceive, and synthesize your brand across vector spaces:
1. **Model Share**: Which LLMs cite your brand, and where do you lose share of voice?
2. **Sentiment & Bias**: What semantic associations do conversational engines hold regarding your product?
3. **Training Corpus Gaps**: What key documentation, schema markups, or developer registries are missing from the training corpus?

---

## ⚙️ How It Works: Two Operational Modes

Bravisi provides dual workflows designed for instantaneous frictionless evaluation as well as high-fidelity enterprise audits.

```mermaid
flowchart TD
    A[Brand Input: URL + Competitor] --> B{Choose Workflow}
    
    B -->|Fast Demo / Zero Credentials| C[Offline Deterministic Engine]
    C --> D[SHA-256 Domain Hash]
    D --> E[Mulberry32 32-bit PRNG]
    E --> F[Curated Presets & Seeded Metrics]
    
    B -->|Production Enterprise Audit| G[Google Gemini 2.5 Flash]
    G --> H[Strict SDK Type Schema Definition]
    H --> I[Structured JSON Synthesis]
    
    F --> J[Zod Runtime Integrity Barrier]
    I --> J
    
    J --> K[Global Brand Context & localStorage]
    K --> L[Dashboard: Charts, Audits, Strategies, PDF Reports]
```

### 1. Deterministic Metrics Scan (Offline Mode)
Run the application instantly without entering external API credentials:
* **Deterministic Seeding**: Hashes the brand domain with SHA-256 (`crypto.createHash("sha256")`).
* **Mulberry32 PRNG**: Converts the first 4 bytes into a 32-bit unsigned integer to initialize a deterministic Mulberry32 pseudo-random number generator.
* **Consistent Reproducibility**: The same domain always produces identical, stable scores, charts, and recommendations.
* **Curated Presets**: Well-known brands (e.g., `google.com`, `apple.com`, `stripe.com`, `microsoft.com`) include realistic high-authority presets (85–97 scores).

### 2. Executive Report (Google Gen AI Mode)
Unlocks deep strategic analysis powered by Google's Gemini models via the official `@google/genai` SDK:
* **Model**: Powered by `gemini-2.5-flash`.
* **Strict JSON Schema**: Configured with nested `Type` definitions to enforce deterministic structured JSON outputs.
* **Strategic Deliverables**: Generates an executive summary, high-intent topic gap matrices, publication blueprints, technical crawl directives, and an engineering roadmap.

---

## 📸 Visual Interface & Mockups

### 1. Dashboard Overview & Metric Radar
```text
+-------------------------------------------------------------------------------------------------+
| [🌌 BRAVISI]   / Dashboard / Overview                       [ ☀️ Light / 🌙 Dark ] [ Settings ] |
+-------------------------------------------------------------------------------------------------+
|  [ ⚡ Run New Scan ]   Brand: Acme Corp (acme.com)                    [ 🖨️ Export Executive PDF ] |
+-------------------------------------------------------------------------------------------------+
|  +---------------------+ +---------------------+ +---------------------+ +---------------------+  |
|  |   GEO Score Index   | |  LLM Citation Share | |  Semantic Sentiment | |   Visibility Risk   |  |
|  |      86 / 100       | |        42.5%        | |   Positive (+0.84)  | |         Low         |  |
|  |  ▲ +6.4% this month | |  ▲ +3.2% vs rival   | |   Strong technical  | |   Healthy index     |  |
|  +---------------------+ +---------------------+ +---------------------+ +---------------------+  |
|                                                                                                 |
|   LLM Mention Distribution (Recharts)                   6-Month Visibility Trajectory           |
|   ChatGPT    [█████████████████████] 45.6%              100% |                      * [86%]     |
|   Gemini     [███████████████] 32.8%                     75% |                  *               |
|   Copilot    [████████████] 26.7%                        50% |            *                     |
|   Claude     [█████████] 19.6%                           25% |      *                             |
|   Perplexity [██████████████] 31.2%                        +----------------------------------  |
|                                                                Jan   Feb   Mar   Apr   May  Jun |
+-------------------------------------------------------------------------------------------------+
```

### 2. Interactive Landing Page Experience
- **Interactive 3D Knowledge Canvas**: Real-time canvas rendering showing brand nodes interacting with LLM crawlers (GPTBot, ClaudeBot, PerplexityBot) and citation nodes.
- **Mouse-Tilt 3D Cards**: Smooth perspective transformations reacting to cursor movement via Framer Motion.
- **Instant Inline Scanner**: Enter brand name and URL on the home banner to compute a live diagnostic preview without leaving the page.

---

## 🛠️ Architecture & Tech Stack Deep-Dive

| Layer | Technologies | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js 16.2.9 (App Router, Turbopack) | Server Components, Server Actions, Dynamic Routing |
| **UI Library** | React 19.2.4 | Modern concurrent features & client hooks |
| **Language** | TypeScript 5.x | Strict end-to-end type safety |
| **Styling** | Tailwind CSS v4 + tw-animate-css | Utility-first styling with modern OKLCH color spaces |
| **Generative AI** | `@google/genai` (Gemini 2.5 Flash) | Structured JSON brand analysis and content roadmap |
| **Data Integrity** | Zod 4.4 | Runtime schema parsing and contract enforcement |
| **Animations** | Framer Motion 12 | Fluid 3D perspective tilts, canvas physics, transitions |
| **Visualizations** | Recharts 3.8.1 | Responsive Area, Bar, and Radar charts |
| **Component Primitives** | Radix UI & Base UI | Accessible modals, dialogs, dropdowns, scroll areas |
| **Notifications** | Sonner | Clean, stacked toast notifications |
| **Icons** | Lucide React | Modern, consistent iconography |

### Server Actions & Security Architecture
- **Zero API Key Leaks**: All Gemini API calls execute strictly within Next.js Server Actions (`src/actions/generate-report.ts`). Credentials never touch the client bundle.
- **Runtime Schema Barrier**: Every response from both the offline engine and Gemini is parsed through Zod schemas (`AnalysisResultSchema.parse()`) in `src/lib/schemas.ts`, ensuring malformed data never triggers runtime UI crashes.
- **Global Context Architecture**: `BrandProvider` (`src/context/BrandContext.tsx`) coordinates active brand data across navigation events with automatic `localStorage` synchronization.

---

## 🧭 Dashboard Modules Overview

| Route | Module | Purpose |
| :--- | :--- | :--- |
| `/dashboard` | **GEO Console & Overview** | High-level executive KPI cards, Dual Scores (AI Visibility & Product Health), 6-month trajectory, and crawler readiness. |
| `/dashboard/models` | **Models Breakdown** | Cross-model visibility, sentiment, citation share, accuracy ratings, and direct quotes across 7 LLM providers. |
| `/dashboard/prompts` | **Prompt Explorer** | Granular inspection of 36+ buyer journey research prompts, rank positions, and iteration variance. |
| `/dashboard/competitors` | **Competitor Intelligence** | Head-to-Head win/loss rates, Share of Voice (SOV) metrics, and critical Gap Prompts where rivals win citations. |
| `/dashboard/actions` | **Action Backlog** | Evidence-backed GEO roadmap sorted by Impact & Effort, tied to exact LLM quotes with interactive status tracking. |
| `/dashboard/settings` | **Settings & Engine Controls** | Scheduled re-run cadence, score drop threshold alerts, Slack webhook URLs, and project spend caps. |

---

## 📂 Project Structure

```text
bravisi/
├── src/
│   ├── actions/                  # Next.js Server Actions
│   │   ├── analyze-brand.ts      # Offline deterministic scan engine (Mulberry32 PRNG)
│   │   ├── extract-entity.ts     # Canonical entity profile extraction via Gemini
│   │   ├── generate-report.ts    # Live Gemini 2.5 Flash structured report generation
│   │   └── run-geo-audit.ts      # End-to-end GEO pipeline action
│   ├── app/                      # Next.js App Router
│   │   ├── api/                  # API Endpoints
│   │   │   ├── alerts/webhook/   # Slack and webhook notification dispatcher
│   │   │   └── cron/geo-audit/   # Secret-protected recurring scheduled audit route
│   │   ├── dashboard/            # Full-featured Brand Intelligence Console
│   │   │   ├── actions/          # Evidence-backed action backlog
│   │   │   ├── competitors/      # Head-to-head competitor benchmarking
│   │   │   ├── models/           # Multi-model LLM breakdown and quotes
│   │   │   ├── prompts/          # 36 buyer intent prompts explorer
│   │   │   ├── settings/         # Alert thresholds, spend caps & webhooks
│   │   │   ├── layout.tsx        # Dashboard layout with dynamic responsive sidebar & topbar
│   │   │   └── page.tsx          # Main dashboard overview coordinator
│   │   ├── globals.css           # Tailwind CSS v4 tokens, OKLCH theme variables & print styles
│   │   ├── layout.tsx            # Root HTML layout & font configuration
│   │   └── page.tsx              # Futuristic landing page with 3D canvas & inline scanner
│   ├── components/               # React UI Components
│   │   ├── dashboard/            # Specialized dashboard visualization modules
│   │   │   ├── brand-scanner.tsx         # Universal scanner input bar
│   │   │   ├── competitor-table.tsx      # Comparative benchmarking table
│   │   │   ├── geo-audit-setup.tsx       # Interactive step-by-step audit wizard
│   │   │   ├── geo-overview-view.tsx     # Consolidated executive overview view
│   │   │   ├── insights.tsx              # Gap analysis & recommended actions
│   │   │   ├── intelligence-report.tsx   # Detailed brand intelligence readout
│   │   │   ├── mention-chart.tsx         # Recharts LLM mention distribution
│   │   │   ├── overview-cards.tsx        # Metric KPI cards (Score, Share, Sentiment, Risk)
│   │   │   ├── professional-report.tsx   # Print-ready executive B2B report
│   │   │   ├── score-ring.tsx            # Semi-circular animated score gauge
│   │   │   └── trend-chart.tsx           # Recharts multi-month visibility area chart
│   │   ├── ui/                   # Reusable UI primitives (Buttons, Dialogs, Dropdowns, Sidebar, Topbar)
│   │   ├── features.tsx          # Marketing grid items
│   │   ├── footer.tsx            # Public footer
│   │   ├── hero.tsx              # Interactive landing hero
│   │   ├── knowledge-canvas.tsx  # 3D interactive neural knowledge network
│   │   ├── landing-scanner.tsx   # Live homepage inline brand scanner
│   │   ├── navbar.tsx            # Public header navigation
│   │   └── tilt-card.tsx         # 3D mouse-tilt perspective card container
│   ├── context/                  # Client State Management
│   │   └── BrandContext.tsx      # Global brand state provider with localStorage sync
│   └── lib/                      # Core Engines, Adapters, Schemas & Utilities
│       ├── __tests__/            # Comprehensive test suite (19 tests)
│       ├── adapters/             # 7 Provider Adapters (OpenAI, Gemini, Claude, Perplexity, Grok, Copilot, Google AIO)
│       ├── actions-engine.ts     # Evidence-backed action items generator
│       ├── alerts.ts             # Webhook and Slack alert notification engine
│       ├── competitors.ts        # Share of Voice & competitor intelligence
│       ├── crawler.ts            # Real web crawler, robots.txt & schema detector
│       ├── export-utils.ts       # CSV & PDF export utilities
│       ├── geo-pipeline.ts       # Unified end-to-end GEO pipeline orchestrator
│       ├── parser.ts             # Two-tier response parser & hallucination checker
│       ├── prompt-generator.ts   # 36 buyer intent prompts synthesizer
│       ├── schemas.ts            # Strict Zod schemas for all models & entities
│       ├── scoring.ts            # AI Visibility & Product Health mathematical engines
│       └── utils.ts              # Class merging utilities (clsx + tailwind-merge)
├── public/                       # Static public assets (favicons, SVGs)
├── next.config.ts                # Next.js configuration
├── package.json                  # Dependencies and execution scripts
├── tsconfig.json                 # TypeScript strict mode compiler settings
└── README.md                     # Project documentation
```

---

## 🚀 Installation & Quick Start

### 1. Prerequisites
- **Node.js**: Version 18.18.0 or higher (Node 20+ recommended).
- **npm**: Version 9.0.0 or higher.

### 2. Clone and Install
```bash
git clone https://github.com/ritikteotia/BRAVISI.git
cd BRAVISI
npm install
```

### 3. Configure API Credentials (Optional)
Bravisi works fully out-of-the-box in offline simulation mode without any credentials. To enable live AI generation powered by Google Gemini:

Create a `.env.local` file in the root directory:
```env
GEMINI_API_KEY=AIzaSyYourGeminiApiKeyHere...
```

> [!TIP]
> Obtain a free API key from the [Google AI Studio Console](https://aistudio.google.com/). You can also configure provider keys interactively in the app via the **Settings** page (`/dashboard/settings`).

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

### 5. Run Test Suite
```bash
npm test
```

### 6. Production Build
```bash
npm run build
npm start
```

---

## 🗺️ Product Roadmap

### Phase 1: Core Intelligence Engine (Completed)
- [x] Modern Next.js 16 App Router architecture with Tailwind CSS v4.
- [x] Deterministic Mulberry32 offline scan simulator with SHA-256 domain hashing.
- [x] Gemini 2.5 Flash structured output integration via official `@google/genai` SDK.
- [x] Interactive 3D Knowledge Canvas and live landing page scanner.
- [x] Consolidated 5-console GEO dashboard (Overview, Models, Prompts, Competitors, Actions).
- [x] Printable PDF executive report styles and CSV exports.

### Phase 2: Live Multi-Model Pipeline & Monitoring (Completed)
- [x] Real technical crawler inspecting `robots.txt`, Schema.org JSON-LD, and `llms.txt`.
- [x] 7 LLM Provider adapters (OpenAI GPT-4o, Gemini 2.5 Flash, Claude 3.5 Sonnet, Perplexity, Grok, Copilot, Google AIO).
- [x] Dual scoring engines: AI Visibility Score & Product Health Score with confidence ratings.
- [x] Competitor Share of Voice (SOV) calculation and Gap Prompts detection.
- [x] Evidence-backed action backlog linked to exact LLM quotes with interactive status tracking.
- [x] Slack webhook and score drop alert dispatch engine.
- [x] Automated test suite verifying adapters, alerts, scoring, and parser logic.

### Phase 3: Enterprise Team Workspaces & Persistence (Upcoming)
- [ ] Historical score tracking backed by persistent database storage (PostgreSQL/Prisma).
- [ ] Multi-tenant team authentication and role-based access control (NextAuth / Clerk).
- [ ] Automated scheduled cron runner (Vercel Cron / GitHub Actions).
- [ ] Public REST & GraphQL API for CI/CD brand visibility testing.

---

## 🤝 Contributing

Contributions, feature ideas, and issue reports are warmly welcomed!
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "feat: add amazing feature"`)
4. Push to your branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

Distributed under the **MIT License**. See `LICENSE` for more information.
