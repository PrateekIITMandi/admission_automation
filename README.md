# COURSES-X Student Admission System

This repository is the Milestone 1 foundation for a Next.js student admission
and onboarding MVP. Milestone 1 contains the project scaffold, Tailwind styling,
and placeholder routes only.

## Included in Milestone 1

- Next.js App Router with TypeScript
- Tailwind CSS
- ESLint
- COURSES-X landing page
- `/apply` student application placeholder
- `/admin/login` administrator login placeholder
- `/admin/dashboard` administrator dashboard placeholder

Database, authentication, application submission, payments, and Make
automation are intentionally not implemented yet.

## Prerequisites

- Node.js 20 or newer
- npm

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Optional environment setup:

   ```bash
   copy .env.local.example .env.local
   ```

   The example contains placeholders only. A `.env.local` file is not required
   for Milestone 1.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## Available checks

```bash
npm run lint
npm run build
```

## Routes

- `/` - COURSES-X landing page
- `/apply` - student application placeholder
- `/admin/login` - admin login placeholder
- `/admin/dashboard` - admin dashboard placeholder

## Project structure

```text
app/
  admin/
    login/page.tsx
    dashboard/page.tsx
  apply/page.tsx
  globals.css
  layout.tsx
  page.tsx
public/
.env.local.example
eslint.config.mjs
next.config.ts
package.json
tsconfig.json
```

## Environment and Git safety

`.env*` files are ignored by Git except `.env.local.example`, which contains
non-secret placeholders and is safe to commit.
