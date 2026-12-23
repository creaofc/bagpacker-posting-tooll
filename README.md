# BagPacker Template Studio (System 2)

**BagPacker Template Studio** is a Next.js (App Router) + TypeScript + Tailwind CSS web application that connects to Firebase Firestore (`bagpacker_generated_blogs`), parses System 1 travel guides into BagPacker's responsive HTML/CSS/JS blog template, provides a live responsive studio editor for media, tags, and global brand blocks, and either exports copy-ready HTML or publishes directly to WordPress with Elementor Canvas & Full-Width Container layout.

---

## Tech Stack

- **Framework:** Next.js `15.1.0` (App Router)
- **UI & Styling:** React `19.0.0`, Tailwind CSS `3.4.17`, `lucide-react` `0.468.0`
- **Language:** TypeScript `5.7.2`
- **Backend / Database:** `firebase-admin` `13.0.1` (server-side Firestore Admin SDK)
- **CMS Publishing:** WordPress REST API (`/wp-json/wp/v2/*`) + Elementor JSON builder (`_elementor_data`)

---

## Prerequisites

Before setting up the project, ensure you have:

1. **Node.js 20+ (LTS)** and **npm** installed (`AbortSignal.any` and `AbortSignal.timeout` used in `src/lib/wordpress.ts` require Node 20.3+).
2. **Firebase Project with Firestore** populated by System 1 under the `bagpacker_generated_blogs` collection, plus a **Firebase Service Account** private key.
3. **WordPress Site** (optional if only using **Get the Code** export, required for media upload and direct publishing):
   - WordPress REST API accessible over HTTPS.
   - An Administrator/Editor user with a generated **Application Password**.
   - **Elementor** installed & active (for `elementor_canvas` page layout, full-width flexbox container, and HTML widget rendering).

---

## Project Structure

```text
bagpacker_system2_studio/
├── .env.local                          # Server-only Firebase & WordPress credentials (gitignored)
├── next.config.ts                      # Next.js config (`serverExternalPackages: ["firebase-admin"]`, unoptimized images)
├── package.json                        # Scripts & dependencies
├── tailwind.config.ts                  # Tailwind CSS configuration
├── tsconfig.json                       # TypeScript config (`@/*` -> `./src/*`)
└── src/
    ├── app/
    │   ├── layout.tsx                  # Root layout + Plus Jakarta Sans Google Font
    │   ├── globals.css                 # Tailwind base styles
    │   ├── page.tsx                    # `/` — Home / Travel Guides Library (Server Component)
    │   ├── not-found.tsx               # 404 fallback page
    │   ├── settings/
    │   │   └── page.tsx                # `/settings` — Global Fixed & Brand Settings page
    │   ├── guides/
    │   │   └── [id]/
    │   │       └── page.tsx            # `/guides/[id]` — Split-pane Guide Template Studio
    │   └── api/
    │       ├── blogs/
    │       │   ├── route.ts            # GET `/api/blogs` — List all Firestore guides
    │       │   └── [id]/route.ts       # GET & PATCH `/api/blogs/[id]` — Fetch or save guide media/edits/tags
    │       ├── settings/
    │       │   └── route.ts            # GET & PUT `/api/settings` — Read/update `bagpacker_template_settings/global`
    │       └── wordpress/
    │           ├── upload-media/route.ts # POST `/api/wordpress/upload-media` — Upload images to WP Media Library
    │           └── publish/route.ts      # POST `/api/wordpress/publish` — Publish/update WP + Elementor post
    ├── components/
    │   ├── StudioNavbar.tsx            # Top studio navigation bar
    │   ├── GuidesLibraryClient.tsx     # Library grid, category filters, status badges, sync button
    │   ├── GlobalSettingsForm.tsx      # Editor for global CTA, authenticity note, footer, social & catalog links
    │   ├── GuideStudioClient.tsx       # Responsive split-pane studio + mobile Editor/Live Preview tabs
    │   └── GetCodeModal.tsx            # Copy-ready HTML/CSS/JS viewer, clipboard copy, and `.html` download modal
    ├── lib/
    │   ├── defaults.ts                 # Category labels, default catalog posts, default global settings
    │   ├── elementorBuilder.ts         # Builds Elementor Canvas + Full-Width container + HTML widget metadata
    │   ├── firebaseAdmin.ts            # Server-only Firebase Admin initialization (`getFirestoreDb`)
    │   ├── firestoreRepo.ts            # Firestore CRUD helpers & catalog merging
    │   ├── guideParser.ts              # Parses System 1 guide content, facts, routes, FAQs, tags, and media
    │   ├── templateCompiler.ts         # Compiles the self-contained HTML/CSS/JS blog template
    │   └── wordpress.ts                # WordPress auth/config, filename sanitization, IPv4-first `wpFetch` retry wrapper
    └── types/
        └── blog.ts                     # Shared TypeScript interfaces for Firestore docs, parsed guide, WP sync, settings
```

---

## Setup Instructions

### 1. Install Dependencies

Open a terminal inside the project directory (`bagpacker_system2_studio`) and run:

```bash
npm install
```

### 2. Configure Environment Variables (`.env.local`)

Create a `.env.local` file in the project root (`.env*` files except `.env.example` are excluded by `.gitignore`). Add all six server-side environment variables:

```env
# Firebase Admin SDK (Server-Only, Firestore read/write)
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-firebase-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_LINES_WITH_ESCAPED_NEWLINES\n-----END PRIVATE KEY-----\n"

# WordPress REST API (Server-Only, Media Library + Post Publishing)
WORDPRESS_BASE_URL=https://bagpacker.in
WORDPRESS_USERNAME=your-wp-username
WORDPRESS_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx
```

#### How to get these values:

1. **Firebase Credentials (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`):**
   - Go to **Firebase Console → Project Settings → Service Accounts → Generate new private key**.
   - Copy `project_id`, `client_email`, and `private_key` from the downloaded JSON file.
   - Keep `FIREBASE_PRIVATE_KEY` wrapped in double quotes with literal `\n` newline escapes (`src/lib/firebaseAdmin.ts` converts `\n` to actual newlines automatically).

2. **WordPress Credentials (`WORDPRESS_BASE_URL`, `WORDPRESS_USERNAME`, `WORDPRESS_APP_PASSWORD`):**
   - Set `WORDPRESS_BASE_URL` to your WordPress site origin without a trailing slash (e.g., `https://bagpacker.in`).
   - Log in to WordPress Admin → **Users → Profile → Application Passwords**.
   - Enter an application name (e.g., `BagPacker Studio`) and click **Add New Application Password**.
   - Copy the generated password into `WORDPRESS_APP_PASSWORD`.

> **Domain Portability:** Updating `WORDPRESS_BASE_URL` in `.env.local` switches all server-side WordPress media uploads, post publishing, and "Open in WP Editor" links automatically.

---

## Firestore Collections Used

1. **`bagpacker_generated_blogs`** (Populated by System 1; Read & Updated by System 2)
   - Each document (`doc.id = job_id`) contains System 1 fields (`destination`, `seo`, `article`, `research`, `routes`, `images`, `exported_at`, etc.).
   - When you save or publish from System 2, it merges:
     - `system2_status` (`"formatted"` | `"wp_draft"` | `"published"`)
     - `system2_media` (`hero_image_url`, `hero_media_id`, `gallery_range`, `gallery_images`, `formatted_html`, `formatted_at`, `overrides`)
     - `system2_tags` (`string[]`)
     - `wordpress` (`post_id`, `post_url`, `status`, `featured_media_id`, `category_id`, `tag_ids`, `tags`, `synced_at`)

2. **`bagpacker_template_settings/global`** (Single Global Configuration Document)
   - Automatically initialized with `DEFAULT_GLOBAL_SETTINGS` on first load if missing.
   - Stores editable global brand blocks managed from `/settings`:
     - `planner_cta` (Heading, subtext, button text, Trip Planner URL)
     - `authenticity_note` (Heading & body)
     - `footer_brand` (`Team BagPacker`, `Powered by `, `Creā Space`, URL)
     - `share_and_social` (Sidebar heading, Instagram, Facebook share base, YouTube, WhatsApp share base)
     - `more_guides_links` (`view_all_guides_url`, `explore_category_url`, `catalog_posts`)

---

## Running the Project

### Development Mode

Start the development server:

```bash
npm run dev
```

Or on Windows / OneDrive if you ever encounter stale `.next` cache or symlink errors (`EINVAL`), clean `.next` before starting:

```bash
npm run dev:clean
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Type-Check & Lint

```bash
npx tsc --noEmit
npm run lint
```

### Production Build & Start

```bash
npm run build
npm run start
```

---

## Application Workflow & Features

### 1. Guides Library (`/`)
- Fetches and lists all System 1 guides from `bagpacker_generated_blogs` sorted by `exported_at` (newest first).
- Filter by inferred category (`Mountains`, `Beaches`, `Road Trips`, `Hidden Places`), check QA scores & sync status (`Exported`, `Formatted`, `WP Draft`, `Published`), refresh from Firestore, and launch any guide via **Open in Template Studio →**.

### 2. Global Fixed & Brand Settings (`/settings`)
- Update shared brand sections once across all guide previews and future exports:
  - Trip Planner CTA Banner
  - Authenticity Note
  - Team Footer Credit
  - Share, Social & More Guides Links (plus editable fallback catalog)

### 3. Guide Template Studio (`/guides/[id]`)
- **Responsive Layout:** Side-by-side split pane on desktop (`lg`+); sticky **Editor** | **Live Preview** tab switcher on mobile & tablet (`< lg`).
- **Auto-Parsed Sections:** Extracts Hero title/excerpt, Category, Google Maps query (`data-map-query`), 4 Quick Trip Snapshot cards, Destination Overview, 3-card How to Reach grid, Attractions list, Day-by-Day Itinerary, Essential Travel Tip, and FAQ accordion from System 1 data (all editable via quick-edit accordions).
- **WordPress Post Tags:** Auto-suggested from `seo.keywords`, locality, and region; add/remove custom tag chips.
- **Media & WP Uploads:**
  - **Hero Cover Image:** Paste an `https://` URL or upload (`jpeg`, `png`, `webp`) directly to the WordPress Media Library (also sets WordPress `featured_media` automatically).
  - **Top Attractions Gallery:** Strictly enforces **`2-3`**, **`3-5`**, or **`5-7`** image slots with System 1 shot recommendations, SEO alt text inputs, drag-and-drop / click upload to WordPress Media Library, and slot count adjustment within the active range.
- **Live Preview:** Switch between **Desktop**, **768px** (Tablet), and **390px** (Mobile) inside a sandboxed `iframe` running the exact compiled HTML/CSS/JS.
- **Export or Publish:**
  - **Save Edits:** Persists media, tags, and field overrides to Firestore (`PATCH /api/blogs/[id]`).
  - **Save as WP Draft** / **Publish to WordPress** (changes to **Update Published Post** once synced): Compiles the template, resolves/creates the WordPress Category and Tags, wraps the untouched HTML inside an **Elementor Canvas** Full-Width Container (`margin: 0`, `padding: 0`) + **HTML Widget**, updates existing posts in place (no duplicates), and saves sync metadata to Firestore.
  - **Get the Code:** Opens the modal to copy the complete self-contained HTML + `<style>` + `<script>` or download `${slug}.html`.

---

## API Routes Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/blogs` | Lists all guides from `bagpacker_generated_blogs` with quick inferred category |
| `GET` | `/api/blogs/[id]` | Fetches a single guide, global settings, and merged discovery catalog |
| `PATCH` | `/api/blogs/[id]` | Saves `system2_media`, `system2_status`, and `system2_tags` to Firestore |
| `GET` | `/api/settings` | Fetches `bagpacker_template_settings/global` (auto-seeds defaults if absent) |
| `PUT` | `/api/settings` | Updates `bagpacker_template_settings/global` in Firestore |
| `POST` | `/api/wordpress/upload-media` | Uploads an image file (`multipart/form-data`) + `alt_text` to WP Media Library |
| `POST` | `/api/wordpress/publish` | Compiles blog HTML, resolves WP category/tags, and creates/updates Elementor post |

---

## Troubleshooting

- **Missing Firebase credentials error:** Verify `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` are set in `.env.local` and restart the server after editing `.env.local`.
- **WordPress `ConnectTimeoutError` / IPv6 timeouts on Windows:** `src/lib/wordpress.ts` enforces `dns.setDefaultResultOrder("ipv4first")` and retries transient timeouts/`502`/`503`/`504` responses up to 3 times with a 25-second timeout per attempt.
- **Image validation error on Publish:** Both Hero Cover Image and every active Top Attractions Gallery slot require valid `https://` URLs before publishing to WordPress.
- **Next.js `EINVAL` / missing chunk error in `.next` (Windows / OneDrive):** Stop any running dev server and start with `npm run dev:clean` so `.next` is rebuilt cleanly.
- **Bottom Discovery Cards (`Top Guides` & `Related Destinations`):** In compiled blogs, the bottom discovery script fetches live published posts directly from `https://bagpacker.in/wp-json/wp/v2/posts`. Ensure your WordPress REST API posts endpoint is publicly readable and allows cross-origin requests if previewing from `localhost:3000`.
