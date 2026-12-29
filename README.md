<div align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&pause=1000&color=22221F&center=true&vCenter=true&width=620&lines=Preethika+Poojary+%E2%80%94+Portfolio+%26+CMS;Next.js+15+%2B+Supabase+%2B+pgvector+RAG;Masha+AI+Portfolio+Copilot;Hardened+Admin+Dashboard" alt="Typing SVG" />
</div>

<h1 align="center">Preethika Poojary — Portfolio, CMS &amp; Masha AI Copilot</h1>

<p align="center">
  Full-stack editorial portfolio built with <b>Next.js 15</b> and <b>Supabase</b>, featuring a complete <b>CMS Admin Dashboard</b>, a <b>Supabase pgvector + Google Gemini RAG assistant (Masha)</b>, Google Sign-In, and hardened server-side security.
</p>

<p align="center">
  <a href="https://preethika-poojary.vercel.app/"><img src="https://img.shields.io/badge/Live_Site-preethika--poojary.vercel.app-22221F?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Site"></a>
  <a href="https://preethika-poojary.vercel.app/masha"><img src="https://img.shields.io/badge/AI_Assistant-Masha_%E2%9C%A8-0A66C2?style=for-the-badge" alt="Masha AI"></a>
  <a href="https://www.linkedin.com/in/preethikapoojary/"><img src="https://img.shields.io/badge/LinkedIn-preethikapoojary-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn"></a>
  <a href="mailto:preethikapreethika294@gmail.com"><img src="https://img.shields.io/badge/Email-Contact-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Email"></a>
</p>

---

### ✨ Key Features

| **Public Portfolio** | **Admin CMS (`/admin`)** |
| :--- | :--- |
| • **Editorial Warm-Neutral Theme:** Light & dark modes (`Ctrl+Alt+L` / topbar toggle) with responsive mobile stacking. | • **Full Content Management:** Hero, About, Education, Skills, Coding Profiles, Projects, Experience, Achievements, Certificates, Testimonials, Blog, Notes, Resume & Settings. |
| • **Clean Slug URLs:** `/projects/[slug]`, `/experience/[slug]`, `/certificates/[slug]`, `/blog/[slug]`, `/testimonials/[slug]`, and `/masha`. | • **Reordering & Soft-Delete Trash:** Drag-and-drop sort ordering, custom **Move to Trash** confirmation modals, Restore, and password-protected Permanent Delete. |
| • **Masha AI Copilot (`Ctrl+K`):** Hover-expand floating pill, desktop modal (non-dismissible on outside click), full-screen `/masha` page, collapsible **View Sources** (1–2 sources), and shuffleable starter questions. | • **Masha AI Console (`/admin/masha`):** Live chunk breakdown, **Sync Masha** button (also in topbar), editable welcome intro with live preview, categorized starter questions CRUD, and webhook URL. |
| • **Blog TOC & Sort/Share:** Reading time (`read_min`), editable table of contents, sort dropdown, and copy/share menus across public pages. | • **Analytics & Notes:** Visitor analytics charts, activity log, rich-text TipTap editor, crop-ready image uploads, and database-backed Notes. |

---

### 🤖 Masha RAG Architecture (`Supabase pgvector` + `Gemini`)

- **Vector Database:** `public.rag_documents` (`vector(768)` + HNSW cosine index) and `public.match_rag_documents` RPC function.
- **Zero-Truncation Chunking:** Long projects, experiences, and blogs are split into overlapping `4,200`-character chunks with preserved HTML table/list structure so every line is indexed.
- **Smart Incremental Sync:** Reuses existing embeddings for unchanged chunks and calls `gemini-embedding-001` (`batchEmbedContents`) only for new/modified content.
- **Hybrid Retrieval & Guardrails:** Combines `pgvector` semantic similarity with full-corpus keyword/phrase scoring, query-aware prioritization, follow-up query expansion, 25-minute response caching, secret/injection guards, and `gemini-3.5-flash-lite` (with automatic fallbacks).
- **Auto-Sync Webhook:** `POST /api/rag/webhook` works with Supabase Database Webhooks / `pg_net` triggers on `about`, `site_settings`, `projects`, `experience`, `certificates`, `blog_posts`, and `testimonials`.

---

### 🔒 Security

- **Server-Side Per-IP Lockout:** After **5 wrong password attempts**, login **and** password-reset requests are locked for **2 minutes** strictly for that IP (persisted in Supabase so clearing cookies/localStorage cannot bypass it, while other devices remain unaffected).
- **Strict Admin Authorization:** Password and Google Sign-In both verify strictly against `public.admin_users` / `app_metadata.is_admin`.
- **Anti-Bot & Rate Limiting:** Cloudflare Turnstile verification on auth/contact forms, burst (`4 / 12s`) and hourly (`35 / hr`) limits on Masha chat, origin checks in production, and anti-enumeration responses on forgot-password.
- **Trash Protection:** Permanent deletion from `/admin/trash` requires re-entering the admin password.
- **HTTP Security Headers:** CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and strict `Referrer-Policy`.

---

### ⚡ Performance & SEO

- **Fast Page Loads:** Non-blocking shell rendering (no splash-screen gate), `optimizePackageImports` for `react-icons` & `recharts`, AVIF/WebP image optimization, immutable static asset caching, and edge CDN caching (`s-maxage=120, stale-while-revalidate=900`) on public APIs.
- **SEO & LLM Indexing:** Dynamic `/sitemap.xml` (all public static & dynamic routes), `/robots.txt` (allows `/llms.txt`, blocks `/admin/` & `/api/`), comprehensive structured `/llms.txt`, and canonical OpenGraph/Twitter metadata on every page.

---

### 🛠️ Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, TipTap, Recharts
- **Backend & DB:** Supabase (PostgreSQL, Auth, Storage, RLS, `pgvector`)
- **AI & Security:** Google Gemini REST API (`gemini-embedding-001` & Flash models), Cloudflare Turnstile
- **Hosting:** Vercel

---

### 📁 Project Structure

```text
app/            Next.js App Router pages, SEO routes (robots, sitemap, llms.txt), and API routes
components/
  public/       Public layout, Home sections, Masha AI widgets, and detail views
  admin/        Admin CMS pages, Topbar/Sidebar, custom modals, and reusable tables/forms
context/        Theme, Settings, AdminAuth, and AdminToast providers
lib/            RAG engine (rag.ts), auth/lockout helpers, Turnstile, rate limiter, and mappers
supabase/
  schema.sql    Complete PostgreSQL + pgvector schema (single clean source of truth)
utils/          Validation, cropping, slug/URL helpers, PDF/PNG exporters
```

---

### ⚙️ Environment Variables

Copy `.env.example` to `.env.local` (and configure in Vercel **Production**):

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-side Supabase admin/RAG key |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical URL (e.g. `https://preethika-poojary.vercel.app`, no trailing `/`) |
| `ADMIN_EMAIL` / `NEXT_PUBLIC_ADMIN_EMAIL` | Yes | Authorized admin email |
| `GEMINI_API_KEY` | Yes (for Masha) | Google AI Studio key for embeddings & chat |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile bot protection |
| `NEXT_PUBLIC_SUPABASE_BUCKET` | Optional | Storage bucket (defaults to `portfolio-media`) |
| `RAG_WEBHOOK_SECRET` | Optional | Extra header secret for `/api/rag/webhook` |

---

### 🚀 Local Setup

```bash
npm install
cp .env.example .env.local
# Fill in your env vars, then:
npm run dev
```

Run `supabase/schema.sql` once in **Supabase → SQL Editor** for a fresh database setup. No extra migration files are required.
