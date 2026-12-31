# FIA'O

**Your credit notebook, now digital.**

FIA'O is a web app for small shops in Panama that sell on credit (*fiado*). It replaces the paper notebook: the shop owner registers customers, credits and payments, sees who owes what and who is overdue, keeps an inventory, and sends friendly payment reminders by WhatsApp.

It is a student project, built to be free to run: the whole stack below works on free plans.

> The interface is available in Spanish (default), English, Simplified Chinese and Traditional Chinese (Taiwan). Amounts are shown in balboas (`B/.`) and dates use the Panama time zone.

---

## Table of contents

- [Features](#features)
- [How the credit rules work](#how-the-credit-rules-work)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Supabase setup](#supabase-setup)
- [Environment variables](#environment-variables)
- [Deploying to Vercel](#deploying-to-vercel)
- [Project structure](#project-structure)
- [Database overview](#database-overview)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [Notes for contributors](#notes-for-contributors)

---

## Features

| Screen | What it does |
|---|---|
| **Landing page** | Public home page that explains the product. |
| **Sign up / Log in** | Email and password, with a 6-digit code sent by email to verify the account, and password reset by email. Google sign-in is available when enabled in Supabase. |
| **Setup** | First-time screen shown before the dashboard: asks for your name, store name, optional phone/RUC/address, and your credit rules. It only appears while the profile is incomplete. |
| **Dashboard** | Live numbers (outstanding debt, payments today, customers with debt, overdue accounts), who to collect first, recent activity, low-stock alert and shortcuts to record a credit or a payment. |
| **Clients** | Create, edit, search, filter (On Time / Pending / Overdue) and archive customers. Prepares a WhatsApp reminder for customers who owe. |
| **Credit** | Pick a customer, see their debt, limit and history; register new credits, partial or full payments, or mark an account as paid. Optional automatic blocking when a customer would pass their limit. |
| **Products** | Inventory with price, stock, unit and a low-stock alert. A second tab registers a credit sale straight from the inventory (the stock goes down automatically). |
| **Reports** | Choose a period and a customer or status; see cards with trends, a chart, the status of the credit issued and a paginated list of transactions. Export to **Excel** or **PDF**. |
| **Profile** | Business information, credit rules (default limit, days to pay, automatic blocking) and the notifications switch. |
| **Notifications bell** | Alerts for overdue accounts and products that are running low. Can be turned off in Profile. |
| **Contact** | FAQ and a contact form. Messages are saved in the database. |
| **Light / dark theme** | Toggle in the navigation bar; the choice is remembered on the device. |

The app is responsive and designed to be used from a phone.

## How the credit rules work

These rules live in one place, [`src/lib/credit.js`](src/lib/credit.js), so every screen shows the same numbers. The most important ones are also enforced by the database (see [`supabase/schema.sql`](supabase/schema.sql)).

- **Debt is never stored.** A customer's balance is always `credits − payments`.
- **Payments cover the oldest credit first** (first in, first out).
- **Status of a customer:**
  - `On Time` – no debt.
  - `Pending` – owes money, nothing is past its due date.
  - `Overdue` – owes money that is past its due date.
- **Each credit has a due date.** If none is chosen, it is *today + the default days to pay* from Profile (15 by default).
- **A payment can never be higher than the debt.**
- **Credit limit.** Each customer can have their own limit; otherwise the default limit from Profile applies (B/. 100 by default). With *Automatic blocking* on, a credit that would take the customer over the limit is rejected.
- **Credits and payments cannot be edited or deleted.** A mistake is fixed with a new entry, so the history stays trustworthy.
- **Customers and products with history are archived, not deleted.** A customer who still owes money cannot be archived.
- **Money is handled in cents** internally to avoid decimal errors.

## Tech stack

| Area | Technology |
|---|---|
| Front end | [React 18](https://react.dev), [Vite](https://vite.dev), [React Router 7](https://reactrouter.com) |
| Styling | [Tailwind CSS 3](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) components (Radix UI), CSS variables for the light/dark theme |
| Data fetching | [TanStack Query 5](https://tanstack.com/query) |
| Charts and icons | [Recharts](https://recharts.org), [lucide-react](https://lucide.dev) |
| Back end | [Supabase](https://supabase.com): PostgreSQL, Auth and Row Level Security |
| Exports | Excel file built in the browser (`src/lib/xlsxWriter.js`, no library) and PDF with [jsPDF](https://github.com/parallax/jsPDF) |
| Tests | Node test runner, [PGlite](https://pglite.dev) (PostgreSQL in memory), [Playwright](https://playwright.dev) and [axe-core](https://github.com/dequelabs/axe-core) |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml`) and [Vercel](https://vercel.com) (also serves `api/`) |
| Auth emails | Any SMTP provider configured in Supabase (Gmail with an app password works and is free) |

The browser talks directly to Supabase, and Row Level Security decides what each user can read or change. The only server code is `api/` (two Vercel functions for Android releases).

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 22.15 or newer (the current LTS is recommended)
- [Git](https://git-scm.com)
- A free [Supabase](https://supabase.com) account

### 1. Clone and install

```bash
git clone https://github.com/rc3dl/Fia-O.git
cd Fia-O
npm install
```

### 2. Set up Supabase

Follow [Supabase setup](#supabase-setup) below. You need the **Project URL** and the **anon / publishable key** of your project.

### 3. Create `.env.local`

Create a file named `.env.local` in the project root (next to `package.json`):

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

This file is ignored by Git. Never commit it.

### 4. Run it

```bash
npm run dev
```

Open <http://localhost:5173>. Stop and restart the command whenever you change `.env.local`.

> **Windows (PowerShell):** if you see *"running scripts is disabled on this system"*, either use `npm.cmd run dev`, or allow scripts for your user once with  
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.

### Available scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server with hot reload. |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | Run ESLint over the app, the API, the tests and the scripts. |
| `npm run typecheck` | Run the TypeScript checker over the JavaScript files. |
| `npm test` | Run the automatic tests: business rules, the real SQL of `supabase/schema.sql` in an in-memory PostgreSQL, offline sync, texts and API. No Supabase account needed. |
| `npm run test:e2e` | Run the app in a real browser against a simulated Supabase: daily flows, network failures and accessibility of every screen. The first time, install the browser with `npx playwright install chromium`. |
| `npm run dev:sandbox` | Open the app with made-up data and a simulated Supabase (nothing leaves your computer). It prints the test accounts. |

## Supabase setup

### 1. Create the project

Create a new project at [supabase.com](https://supabase.com). In **Project Settings → API** copy the **Project URL** and the **anon public** (or *publishable*) key. Use only that public key in the front end — never the `service_role` / secret key.

### 2. Create the database

> **Warning:** pasting the whole `schema.sql` is only for a **new, empty** project. For a database that already exists, do not re-run it: review the real schema and apply the numbered migrations once, in order. For the safe offline-sales and archive protections, apply `001_idempotent_fiado_sale.sql` first then `003_sync_and_archive_guards.sql` and `004_grants_and_sync_errors.sql`. Migration `003_sync_and_archive_guards.sql` also installs the safe whole-unit product guard; `002_whole_units_and_fifo_view.sql` is already included in it and can be used separately when only that guard is needed. These SQL files are prepared in the repository; they are **not** applied automatically to your Supabase project.

For a new project, open **SQL Editor → New query**, paste the whole content of [`supabase/schema.sql`](supabase/schema.sql) and press **Run**. It creates all tables, the security policies, and the database rules (see [Database overview](#database-overview)).

### 3. Configure authentication

In **Authentication**:

1. **Sign In / Providers → Email**
   - Keep the Email provider **enabled** and **Confirm email ON**.
   - Set **Email OTP Length** to **6** (the sign-up screen has six boxes for the code).
2. **Emails → SMTP Settings** — enable a custom SMTP provider. Supabase's built-in email service is meant for testing only (limited recipients and a very low hourly limit), and it does not allow editing the email templates. A free option is Gmail with an [app password](https://support.google.com/accounts/answer/185833) (requires 2-Step Verification):

   | Field | Value |
   |---|---|
   | Sender email | your Gmail address |
   | Sender name | FIA'O |
   | Host | `smtp.gmail.com` |
   | Port | `465` (use `587` if `465` fails) |
   | Username | your full Gmail address |
   | Password | the 16-letter app password, without spaces |

   The SMTP password is entered **only in the Supabase dashboard** — never in the code or in `.env.local`.
3. **Emails → Templates**
   - **Confirm signup** must show the code with `{{ .Token }}`:

     ```html
     <h2>Verify your account</h2>
     <p>Your verification code is:</p>
     <h1>{{ .Token }}</h1>
     <p>Enter it in the app to activate your account.</p>
     ```

   - **Reset Password** must keep `{{ .ConfirmationURL }}`:

     ```html
     <h2>Reset your password</h2>
     <p>Click the link to choose a new password:</p>
     <p><a href="{{ .ConfirmationURL }}">Change my password</a></p>
     ```

4. **URL Configuration**
   - **Site URL:** `http://localhost:5173` while developing (your production URL once deployed).
   - **Redirect URLs:** add `http://localhost:5173/**` and `https://YOUR-APP.vercel.app/**`.

### 4. Social sign-in (optional)

FIA'O offers Google sign-in besides email. Facebook was removed because Meta requires a verified business before customers can use it. The app reads the public `/auth/v1/settings` endpoint and shows the Google button only if it is enabled in Supabase; if it cannot be read, it uses the last known answer or offers to try again, and email sign-in always works. To enable Google:

1. Open **Authentication → Sign In / Providers** in your Supabase project.
2. Enable Google and enter its Client ID and Client Secret.
3. In Google Cloud, register Supabase's callback URL: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
4. Add the website address and `com.fiao.panama://auth` to Supabase **Authentication → URL Configuration → Redirect URLs**.

**Google on Android** uses the phone's own account picker instead of the browser (`src/native/googleAuth.js`). It needs two OAuth clients in Google Cloud: a *Web* client, whose ID is written in that file and must be the one configured in Supabase, and an *Android* client with the package name `com.fiao.panama` and the SHA-1 of the key that signs the APK. If either does not match, Google closes the picker with an error.

Google can be turned on or off in Supabase without a rebuild. Another provider must also be added to `PROVIDERS` in `src/components/OAuthOptions.jsx`. See the [Supabase social sign-in guide](https://supabase.com/docs/guides/auth/social-sign-in) for provider-specific setup.

### Quick check

Sign up with a real email address, enter the 6-digit code, complete the Setup screen, and add your first customer. In **Table Editor** you should see your rows in `profiles` and `clients`.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Project URL of your Supabase project. |
| `VITE_SUPABASE_ANON_KEY` | Yes | Public anon (or publishable) key. Safe for the browser because Row Level Security protects the data. |
| `VITE_APP_URL` | No | Public address of the web (for example `https://YOUR-USER.github.io/YOUR-REPOSITORY`). The Android app uses it for links that open outside the app, such as password reset. |
| `VITE_UPDATES_URL` | No | Address of the Vercel deployment that serves `/api/version` (Android app updates). If empty, the app reads the `app_releases` table in Supabase directly. |
| `VITE_BASE` | No | Overrides the publishing path. By default it is `/` locally and in Vercel, and `/<repository-name>/` in GitHub Pages (taken from `GITHUB_REPOSITORY`; use `VITE_BASE` for a custom domain). |

Vite only exposes variables that start with `VITE_`. They are read when the dev server or the build starts, so restart after changing them. `.env.example` lists all of them.

| Environment | Where the variables come from | Build command |
|---|---|---|
| Local (`npm run dev`) | `.env.local` | `npm run dev` |
| GitHub Pages | Repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` | automatic on every push to `main` |
| Android app | `.env.local` | `npm run android` |

GitHub Pages builds and Android builds stop with a clear message if the two Supabase variables are missing, so a broken login is never published.

## Android app (Capacitor)

The Android app wraps the same React code. Everything that is specific to Android lives in `src/native/` and only runs when `IS_NATIVE` (`src/native/useIsNative.js`) is true, so the web is never affected. What the WebView cannot do is Kotlin code in `android/app/src/main/java/com/fiao/panama/`: launch screen, home screen widget, sharing reports, haptics and the update screen (the only one built with Compose). See [the Android architecture](docs/design/ANDROID-ARQUITECTURA.md).

1. Complete `.env.local` (copy `.env.example`). `VITE_APP_URL` is optional but recommended.
2. `npm install`
3. `npm run android` (builds with `--mode android` and runs `cap sync android`).
4. `npx cap open android`, then **Build → Build APK(s)**. The test APK is `android/app/build/outputs/apk/debug/app-debug.apk`.

After adding or updating Capacitor plugins, run `npm run android` again.

**Supabase settings for the app.** In **Authentication → URL Configuration → Redirect URLs** add:

- the web address (`VITE_APP_URL`), so the password reset link works;
- `com.fiao.panama://auth`, so social sign-in providers can return to the app.

**Social sign-in on Android.** Apart from Google (see above), OAuth providers open in the system browser rather than inside the WebView, then return through `com.fiao.panama://auth` (declared in `AndroidManifest.xml` and handled in `src/native/native.js`). The return carries a single-use PKCE code, never the session: only the phone that started the sign-in can exchange it (`src/native/oauthPkce.js`). The same provider buttons and Supabase configuration are used by the web and the APK; no build-time feature flag is required.

**Notifications.** The bell is in the app's fixed top bar, next to the profile button. The app also schedules one local Android notification at 9:00 when there are overdue accounts or low-stock products (the same alerts as the bell, and only if alerts are on in Profile). It is rescheduled every time the app is opened and cancelled on sign-out. It cannot know about changes made while the app stays closed: that would need a server (push notifications with Firebase). The permission is requested only when the person turns the reminder on from the bell. The time is approximate (Android may delay it up to an hour).

**Widgets and icon shortcuts.** There are four widgets: what you're owed (outstanding and overdue totals), quick add (only the two buttons, no figures), to collect (how many customers are behind and how much) and your day (collected and given on credit). They show store totals and counts, never customer names, and the amounts can be hidden in all of them at once. They are updated when the app changes a figure and cleared on sign-out. The pictures in Android's widget picker (`drawable*-xxhdpi/muestra_*.webp`) are the real widgets drawn with made-up figures: after changing one, run `MuestrasTest` on an emulator and `scripts/muestras-widgets.py`. Their buttons and the icon shortcuts only open a screen (`com.fiao.panama://app/fiado`, `pago`, `clientes`…, listed in `src/lib/appLink.js`); nothing is recorded outside the app.

**Kotlin checks.** With `JAVA_HOME` pointing to a JDK 21 (Android Studio includes one), run `./gradlew testDebugUnitTest lintDebug` inside `android/`.

**WhatsApp reminder.** The button opens the `wa.me` link, which Android hands to the WhatsApp app with the chat and the message ready to send (same text as the web).

## Offline mode, sync and history (Android app only)

The web is not affected: everything below only runs when `IS_NATIVE` is true. Code: `src/offline/` (engine, local storage, overlay), `src/native/SyncStatus.jsx` (status and review panel).

- **Offline reading.** After the first sign-in the app keeps a local copy of customers, products, credits and settings (IndexedDB, separated by user). Without internet the screens read that copy. Signing in again offline uses the session already stored on the phone.
- **Offline writing.** Creates, edits, archives and profile/setup changes go into the local queue first and are sent when there is a connection (in order, with automatic retries). Credit sales from inventory always carry a stable idempotency key. If the safe sale RPC is missing, FIA'O rejects the sale for review instead of retrying through the old non-idempotent signature. The queue survives closing the app and rebooting.
- **Status.** A small pill in the top bar, next to the logo, shows *offline*, *syncing*, *changes to review* or *update available*. Tapping it (or **More → Sync and updates**) opens the panel: connection, last sync, pending changes, history and updates. Records not yet in the cloud show a *Pending* / *Review* tag.
- **Conflicts and rejections.** If a customer or product was changed on another device after you edited it offline, nothing is overwritten: the change waits in the panel and you choose *Keep server version* or *Use my version*. If a credit rule refuses a queued change (limit, payment higher than the debt, stock), it is kept for review with the reason. Edits made while online are applied directly (last write wins).
- **Central history.** A new Supabase project receives section 14 from `supabase/schema.sql`. On an existing project, apply migration `001_idempotent_fiado_sale.sql` and then `003_sync_and_archive_guards.sql`. The latter serializes duplicate sync requests, updates `apply_sync_op` to call the idempotent sale function, and blocks archiving a customer while a balance is still owed. Then apply `004_grants_and_sync_errors.sql`, which makes a temporary server failure stay in the queue instead of being recorded as a rejection. Without section 14, ordinary legacy writes can still work, but inventory credit sales fail safely unless the idempotent sale RPC is installed.
- **Security.** Each user's local data is stored under their own id. Signing out clears that user's local mirror and profile cache, while unresolved operations are preserved for that same user. Android's app sandbox and `allowBackup=false` limit access from other apps and backups, but FIA'O does not yet encrypt IndexedDB data at rest. Use a device lock and avoid shared or rooted devices for accounts containing sensitive customer data.
- **Tests.** `npm test` runs the sync engine and the pending-changes layer both with fakes and end to end against the real SQL functions.

## Updating the Android app

1. Run section 15 of `supabase/schema.sql` once (table `app_releases` and the public storage bucket `app-releases`).
2. Raise `version` in `package.json` (for example `1.0.1`). The Android version number is calculated from it (`1.2.3` → `10203`) and must grow with every release. Keep using the **same signing key**, otherwise Android will refuse to update without uninstalling.
3. Build the APK (`npm run android`, then **Build → Generate Signed Bundle / APK** in Android Studio) and upload it to Supabase → Storage → `app-releases`. The release API and Android app accept only HTTPS APK links from this project's public `app-releases` bucket. Before offering to install, the app checks that the APK is FIA'O's, is signed with the same key as the installed app and is newer. Optionally add the file's SHA-256 to the link, `...fiao-1.0.1.apk#sha256=<64 characters>` (PowerShell: `Get-FileHash fiao-1.0.1.apk`), and the download is compared with it too. Keep the signing key private and backed up.
4. Register the release, either with an `insert` in the SQL Editor or with the Vercel API:
   `POST https://YOUR-PROJECT.vercel.app/api/release` with header `Authorization: Bearer RELEASE_ADMIN_TOKEN` and a JSON body `{ "version_name": "1.0.1", "version_code": 10001, "apk_url": "https://...", "notes_es": "...", "notes_en": "...", "mandatory": false }`.
5. Vercel environment variables (server only, never `VITE_`): `SUPABASE_URL`, `SUPABASE_ANON_KEY` (for `/api/version`), `SUPABASE_SERVICE_ROLE_KEY` and `RELEASE_ADMIN_TOKEN` (for `/api/release`). In the app set `VITE_UPDATES_URL` to the Vercel address.

The app checks for a new version when it opens and every few hours. An optional update shows the release notes with *Later*; a mandatory one blocks the app until it is installed. *Update* opens a native screen that downloads the APK with progress, resumes if the connection drops, checks the file and hands it to Android, which always asks the person to confirm. The first time, Android also asks for permission to install apps from FIA'O. The installation keeps all data, including changes not uploaded yet.

**Tutorial.** A three-step practice with a made-up customer (`src/tour/Practice.jsx`); it only uses React state, so it never reads or saves data. It opens by itself only the first time an account signs in. That is remembered in the account (Supabase Auth user metadata, no table change) and on the device, so it does not come back on another phone or after reinstalling. When it opens by itself it also turns on five short first-use tips (`FirstTip.jsx`), shown once each on that device. The **?** button (or *More*, on a phone) opens the help for the current page: a short list of questions, and tapping one points at the part of the screen that answers it.

## Deploying to Vercel

1. Push the repository to GitHub.
2. In [Vercel](https://vercel.com) choose **Add New → Project** and import the repository.
3. Check the build settings:

   | Setting | Value |
   |---|---|
   | Framework Preset | **Vite** |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
   | Install Command | `npm install` |

4. Add the three environment variables from the table above.
5. Deploy.
6. In Supabase **Authentication → URL Configuration**, set the Site URL and add the Redirect URL for your new `*.vercel.app` address.

The app uses client-side routing, so the repository includes a `vercel.json` that sends every route to `index.html`:

```json
{ "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }] }
```

Every push to the main branch redeploys automatically. After changing environment variables in Vercel, redeploy so the new values are included in the build. Check Vercel's current terms for the free plan (it is meant for non-commercial projects).

## Project structure

```text
.
├── public/                  # Static files: logos (SVG and PNG), manifest.json
├── supabase/
│   ├── schema.sql           # Whole database for a NEW project: tables, security policies, triggers, functions
│   └── migrations/          # Changes for a database that already has data (see docs/)
├── api/                     # Vercel functions: published Android version
├── tests/                   # Unit, SQL and sync tests; e2e/ (browser); support/ (simulated Supabase)
├── docs/                    # Database compatibility, audits and visual direction
├── src/
│   ├── main.jsx             # App entry point
│   ├── App.jsx              # Providers and routes
│   ├── index.css            # Tailwind + theme colors (light and dark CSS variables)
│   ├── api/                 # Everything that talks to Supabase
│   │   ├── supabaseClient.js    # The Supabase client (reads the VITE_ variables)
│   │   ├── authClient.js        # Sign up, log in, OTP, password reset, profile (see note below)
│   │   ├── creditApi.js         # Credit screen data, settings, saving credit rules
│   │   ├── clientsApi.js        # Customers: list, create, edit, archive, reminders
│   │   ├── productsApi.js       # Products and the credit sale from inventory
│   │   ├── dashboardApi.js      # Everything the dashboard and the bell need
│   │   ├── setupApi.js          # Saves the first-time setup in one step
│   │   ├── contactApi.js        # Saves Contact messages
│   │   ├── releasesApi.js       # Latest published Android version
│   │   └── writes.js            # Safe writes: a lost response never duplicates a record
│   ├── contexts/            # Session (AuthContext), language and light / dark theme
│   ├── lib/                 # Business rules and helpers (pure functions, no UI)
│   │   ├── credit.js            # Credit rules: balances, statuses, limits, money and date helpers
│   │   ├── products.js          # Product and cart rules
│   │   ├── reports.js           # All report calculations
│   │   ├── reportExport.js      # Excel and PDF downloads
│   │   ├── xlsxWriter.js        # Minimal .xlsx file writer (no external library)
│   │   ├── alerts.js            # What appears in the notifications bell
│   │   ├── settings.js          # Profile, credit rules and setup validation
│   │   ├── contact.js           # Contact form validation
│   │   ├── env.js               # Every VITE_ variable, read in one place
│   │   ├── supabaseFetch.js     # Timeouts and expired sessions for every request
│   │   ├── apiError.js          # Technical errors turned into messages people understand
│   │   ├── useDialog.js         # Focus, Esc and scroll of every modal window
│   │   ├── translations.js      # Spanish / English texts (Chinese in translations.zh.js)
│   │   └── query-client.js      # TanStack Query configuration
│   ├── tour/                # The tutorial (practice, first-use tips, page help)
│   ├── offline/             # Android app only: local copy, queue of changes and sync engine
│   ├── native/              # Android app only (Capacitor): bottom bar, back button, mobile screens, Kotlin bridge
│   ├── pages/               # One file per screen
│   └── components/          # Navbar, Footer...; shared/ (reused pieces), ui/ (shadcn) and one folder per area
├── vercel.json              # Routing rule for Vercel
├── vite.config.js           # Vite config (includes the "@/" alias for src/)
└── tailwind.config.js
```

**How the pieces fit together:**

```text
Page (src/pages)  →  data file (src/api/*Api.js)  →  Supabase  →  Row Level Security
        ↑
  rules and calculations (src/lib/credit.js and friends) — pure functions, no UI
```

Pages never talk to Supabase directly: they call the `*Api.js` files. The calculations are pure functions, so they are easy to read and to test.

> **A note on naming:** `src/api/authClient.js` exports an object called `base44`. This is a leftover name from the first prototype (it was originally built on Base44). It keeps the same method names the pages already used, so it was left as is. It now talks to Supabase.

## Database overview

The full definition is in [`supabase/schema.sql`](supabase/schema.sql).

| Table | Purpose |
|---|---|
| `profiles` | One row per merchant: name, store, phone, address, RUC, and the credit rules (default limit, days to pay, automatic blocking, notifications). Created automatically at sign-up. |
| `clients` | The merchant's customers, with an optional own credit limit. |
| `products` | Inventory: price, stock, unit, minimum stock (for the alert), optional image link. |
| `credit_entries` | Every credit (`fiado`) and every payment (`pago`). Insert-only. |
| `credit_entry_items` | Which products were taken in each credit sale, with the price at that moment. |
| `reminders` | Log of payment reminders prepared for customers. |
| `audit_log` | Server-side history of offline operations and their applied, conflicting or rejected status (created by migration 003). |
| `contact_messages` | Messages sent from the Contact page. |

Database rules (triggers and functions):

| Name | What it enforces |
|---|---|
| `check_credit_entry` | A payment cannot exceed the debt; automatic blocking by credit limit; default due date. |
| `register_fiado_sale` | One atomic step for a credit sale from the inventory: checks stock, uses the stored prices, creates the credit and its items, and lowers the stock. If anything fails, nothing is saved. |
| `handle_new_user` | Creates the `profiles` row when someone signs up. |
| `limit_contact_messages` | One Contact message per minute per user. |

Every table has Row Level Security: a merchant only reads and changes rows where `owner_id = auth.uid()`.

## Security

- The **anon key is public by design**. What protects the data is Row Level Security, which is enabled on every table.
- Never put the `service_role` key, the SMTP/app password, or any secret in the repository or in a `VITE_` variable.
- `.env.local` is ignored by Git. The repository can be public.
- Credit rules are enforced in the database as well as on screen, so they cannot be skipped from the browser.
- Customers' names and phone numbers are personal data. Ask for permission before storing real customers' information.

## Troubleshooting

| Problem | What to check |
|---|---|
| **"Invalid API key"** when signing up | The app is not reading `.env.local`. The file must be named exactly `.env.local`, live next to `package.json`, use the exact variable names above, and the dev server must be restarted. Use the public anon/publishable key and the Project URL of the same project. |
| **"Error sending confirmation email"** | Open **Logs → Auth** in Supabase and read the exact error. `535 Username and Password not accepted` means the Gmail app password is wrong (16 letters, no spaces, from the same account, with 2-Step Verification on). A message about a domain not being verified means Supabase is still using another email provider. |
| **The email code is longer than the boxes** | Set **Email OTP Length** to 6 in **Authentication → Sign In / Providers → Email**, then request a new code. |
| **Cannot edit the email templates** | Templates can only be edited after a custom SMTP provider is enabled. |
| **Vercel shows `404: NOT_FOUND`** | Framework Preset must be **Vite** and Output Directory `dist`; then redeploy. Also make sure `vercel.json` is committed so routes like `/clients` work on refresh. |
| **Build fails on Vercel but works locally** | Vercel runs on Linux, where file names are case-sensitive. Make sure imports match the exact file names (`git ls-files` shows the names Git knows). |
| **`npm` is blocked in PowerShell** | Use `npm.cmd`, or run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once. |
| **Password reset link does not work** | Add your site URL to **Redirect URLs** (`http://localhost:5173/**` and your production URL). |
| **The page is blank after a change** | Open the browser console (F12) and the terminal running `npm run dev`; the error names the file and line. |

## Known limitations

- The web version needs an internet connection. The Android app has limited offline support (reading a local copy and a queue of changes, see *Offline mode* above); changes saved offline are **not confirmed** until they sync and can still be rejected (limit, stock, payment higher than the debt).
- If the phone cannot provide durable storage (IndexedDB), the app does not work offline: it warns and sends changes straight to the server.
- Payment reminders are not sent automatically. FIA'O prepares the WhatsApp message and opens WhatsApp with it ready; the merchant presses send. (Fully automatic messages require the paid WhatsApp Business API.)
- Customers do not have accounts and cannot pay inside the app; the merchant records the payment.
- Product images are added by link; uploading photos is not available yet.
- The *Digital Catalog* card in Products is a placeholder for a future feature.
- Notifications are the in-app bell and, on Android, one optional local reminder a day; there are no push notifications or emails.
- An amount such as `1,450` is ambiguous (1450 or 1.45), so it is rejected with an explanation. Write `1450` or `1,450.00`.

## Notes for contributors

- Put business rules in `src/lib/credit.js` (or the matching file in `src/lib/`), not inside the pages, so every screen stays consistent.
- Each area has its own `*Api.js` file for database access. After changing data, invalidate the related queries (`LEDGER_KEYS` and `PRODUCT_KEYS` are exported for that purpose).
- Colors come from CSS variables defined in `src/index.css` (`var(--text)`, `var(--surface)`, `var(--page-bg)`…), each with a light and a dark value. Use them instead of fixed colors so the dark theme keeps working.
- Imports use the `@/` alias for `src/`.
- Comments in the source are written for beginners: explain the *why*, not just the *what*.
- Before opening a pull request run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build`.

## License

No license has been chosen yet. Until one is added, all rights are reserved by the author.

## Project status and database compatibility

Before deploying against an existing Supabase project, review the migration order, which old app versions stop working, and the Android release setup in [`docs/ESTADO_Y_COMPATIBILIDAD_SUPABASE.md`](docs/ESTADO_Y_COMPATIBILIDAD_SUPABASE.md). Do not run the complete `supabase/schema.sql` against a database that already contains data; use reviewed, pending migrations only.
