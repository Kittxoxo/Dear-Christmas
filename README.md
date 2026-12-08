# 🎄 Project: Unsent Letters: The School of Computing Christmas Ornament Project

*A little letter, a little light, a lot of love.*

An official Christmas initiative of the **HAU School of Computing College Student Council (CSC-SOC)**. Students write anonymous Christmas letters to people in the SoC community. Once the council approves a letter, it becomes an ornament on that person's own Christmas tree, which they can find by name and share.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS 3 · Supabase (Postgres) · Vercel

---

## How it works

```
Student writes a letter → saved as PENDING → council reviews in /admin
→ APPROVED → ornament appears on /tree/<name> → recipient shares their tree
```

- **Pending, rejected and archived letters can never appear publicly.** Every public page and API reads only from the `public_ornaments` / `public_trees` database views, which contain approved letters only.
- **One approved letter = one ornament.** Ornament positions are fixed slots, ordered by approval time, so a tree never reshuffles as it grows.
- **Anonymity:** no sender name, account, IP or device info is stored with a letter. Rate limiting uses salted one-way hashes in a separate table. They are never linked to letters and are deleted after 2 days. The submit API doesn't even return the new letter's id.

## Features

| Area | What's included |
|---|---|
| **Home** | Animated tree, snowfall, fairy lights, intro, Write button, tree search with autocomplete, live community counter (refreshes every 20s), How it works, Christmas message of the day, "A Little Christmas Surprise" random letter |
| **Write** | Recipient autocomplete + "Did you mean…?" for near-duplicate names, optional categories, lined stationery writing area, live 0/1000 counter, gentle warnings for personal info or harsh words, honeypot + timing bot checks, double-submit protection, envelope-sending animation, a preview of *their* unique ornament |
| **Find** | Name search (handles capitals, accents, extra spaces and typos via trigram matching), recently decorated trees |
| **Tree `/tree/<slug>`** | Personal tree that gets more decorated with more letters (garlands, lights and gifts appear), 9 ornament shapes × 8 palettes × seeded patterns, hover/tap swing, drop-in animation, "new" sparkle for the last 48h, keyboard accessible, letter modal with unfold animation and previous/next, empty-tree message, soft music-box "Silent Night" toggle (public domain), auto-refresh |
| **Sharing** | Stable URL per recipient, "Share Your Tree" with Copy link, Facebook, Messenger, native Web Share; dynamic link-preview image showing the name + tree; merged profiles' old links redirect |
| **Admin `/admin`** | Password login (bcrypt), Pending/Approved/Rejected/Archived/All filters, flagged-only filter, recipient search, full letter preview with **flagged words highlighted**, approve / reject / archive (remove from tree) / back to pending / permanent delete, internal notes, per-letter history + global moderation log, stats |
| **Recipients `/admin/recipients`** | All recipients with counts, rename display name (URL never changes), merge duplicates (with automatic "possible duplicates" suggestions), delete empty profiles |

---

## Setup (about 15 minutes)

### 1. Create the database
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. Create your first council admin (pick your own username and a strong password, at least 10 characters):
   ```sql
   select public.create_admin('csc-admin', 'your-long-strong-password');
   ```
   Repeat for each council moderator. To change a password later:
   ```sql
   select public.set_admin_password('csc-admin', 'a-new-long-password');
   ```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill it in:

| Variable | Where to get it |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page, `service_role` key. **Server-only. Never share or commit it.** |
| `ADMIN_SESSION_SECRET` | Any random string of 32+ characters (`openssl rand -base64 48`) |
| `RATE_LIMIT_SALT` | Another random string |
| `NEXT_PUBLIC_SITE_URL` | Your final URL, e.g. `https://dearchristmas-hau.vercel.app` |
| `NEXT_PUBLIC_FB_APP_ID` | *Optional.* Enables the desktop Messenger share dialog |
| `RANDOM_LETTER_SHOW_RECIPIENT` | `false` (default) keeps surprise letters fully anonymous; `true` shows whose tree it's from |

### 3. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000. The council dashboard is at http://localhost:3000/admin.

### 4. Deploy to Vercel
1. Push this folder to a GitHub repository.
2. On [vercel.com](https://vercel.com): **Add New → Project →** import the repo.
3. Add the same environment variables under **Settings → Environment Variables**.
4. Deploy, then set `NEXT_PUBLIC_SITE_URL` to the real domain and redeploy so share links and previews use it.

---

## Sender safety (anonymous tags + encrypted network records)
Run **`supabase/migration-002-sender-safety.sql`** once in the Supabase SQL Editor (new projects get it from `schema.sql`).

- Every letter gets an anonymous **Sender #XXXXXX** tag in the dashboard: a one-way code of the sender's network + device. Click it to see all letters from that sender, or **Block sender** to auto-reject their future letters.
- The IP address and device info are stored **encrypted** (AES-256-GCM; the key lives in the website's settings, not the database). **Network info** opens it for one letter only after an admin writes a reason, and every view is saved in the moderation history.
- **Device #XXXXXX** tag: a random ID saved in the sender's browser, so letters from the same phone are linked even when they switch networks (`supabase/migration-003-device-and-location.sql`). Blocking a sender blocks their device too.
- **Rough location** (city/region from Vercel's network headers) is stored encrypted and shown in **Network info**.
- Everything is deleted automatically after **45 days** (and immediately when a letter is deleted).
- Optional: set `SENDER_ENCRYPTION_KEY` in Vercel to a long random string. If you change it later, older records can no longer be opened.
- The Write page tells students exactly what is kept. Keep that text accurate if you change any of this.

## Moderation guide for council admins
- New letters land in **Pending**. Letters marked ⚠ were auto-flagged (possible threats, harassment, profanity in English/Filipino/Kapampangan, phone numbers, emails, @handles, addresses, ID numbers, links or spam). Flagged words are highlighted. The screen only flags letters; a person always makes the decision.
- **Approve** hangs the ornament immediately. **Archive** takes an approved ornament back off the tree without deleting it. **Reject** keeps it private forever unless restored. **Delete** removes it permanently, but a record stays in the history.
- Use **notes** to explain decisions to fellow moderators. Notes are never public.
- If "Alex Cruz" and "Alex Dela Cruz" are the same person, **merge** them under Recipients. All letters move to one tree and the old link redirects.

## Security notes
- Row Level Security is enabled on all tables, with no public policies, and all privileges are revoked from Supabase's `anon` and `authenticated` roles. The browser never talks to the database.
- Admin sessions are HMAC-signed, `httpOnly`, `SameSite=Strict` cookies (12h). Admin write endpoints also verify the request `Origin` (CSRF protection). Login attempts are rate-limited (10 per 15 min).
- Letter submissions are limited per device (5 per 10 minutes, 30 per day), with a much higher per-network cap (150 per 10 minutes, 2,000 per day) so students on the same campus Wi-Fi never block each other. Inputs are validated in the browser **and** again on the server and in the database (`CHECK` constraints).

## Project structure
```
app/
  page.tsx                 Home
  write/page.tsx           Write a letter
  find/page.tsx            Find your tree
  tree/[slug]/             Personal tree + dynamic link-preview image
  admin/login/             Council sign-in
  admin/(panel)/           Protected dashboard + recipients manager
  api/                     Public API (approved-only) + admin API
components/                Tree, ornaments, letter card/modal, share, music, snow…
lib/                       Name normalization, moderation screen, ornament + tree layout, auth, db
supabase/schema.sql        Tables, views, functions, security
```

## Customizing
- **Daily messages:** `lib/quotes.ts`
- **Moderation word lists:** `lib/moderation.ts`
- **Colors / fonts:** `tailwind.config.ts`, `app/layout.tsx`
- **Letter length / categories:** `lib/constants.ts` (also update the `CHECK` constraints in `schema.sql` if you change them)

---
Made with warmth by the School of Computing College Student Council, Holy Angel University. 🎁
