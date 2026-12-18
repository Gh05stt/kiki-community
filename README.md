# Kiki Community

An invite-only community and member profile web app for Kiki, built with React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, and Supabase.

## Features

- **Product & architecture writeup (`/`)**: Interactive walkthrough covering the product goals, Postgres schema, RPC contract, cursor-based pagination, and limitations, with direct links into the live demo.
- **Community overview (`/demo`)**: View your Kiki Club invite card, copy your invite code or shareable invite link, browse direct connections (who vouched for you and who you've vouched for) with cursor-based pagination, and explore your extended network.
- **Member profiles (`/demo/members/:memberId`, `/demo/profile`)**: Inspect a member's bio, personal details, vouch chain ("How you know ..."), reviews from the community, and room listing details.

## Getting Started

1. Use Node.js 24 (`nvm use`).
2. Install dependencies:
   ```bash
   npm ci
   ```
3. Copy `.env.example` to `.env` in the project root and fill in your Supabase credentials:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL=your-supabase-url
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```
   The app expects a read-only Supabase backend exposing the PostgREST RPCs `get_member_profile` (with a `users` table fallback on `PGRST202`), `get_vouched_members`, `get_voucher_members`, `get_member_reviews`, and `get_vouch_path`, seeded with the demo viewer ID configured in `src/lib/config.ts`.
4. Start the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start the Vite development server
- `npm test` — run the Vitest suite
- `npm run lint` — lint the codebase with Oxlint
- `npm run build` — type-check (`tsc -b`) and build into `dist/`
- `npm run preview` — serve the production build locally

See [AGENTS.md](AGENTS.md) for project structure and reuse guidelines.
