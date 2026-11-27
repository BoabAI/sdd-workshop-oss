# SDD Workshop

A web app for a 30-minute live demo of spec-driven development. Participants describe an app in plain English, answer a few clarifying questions, approve a generated spec, and watch a coding agent build it in a [Vercel Sandbox](https://vercel.com/docs/vercel-sandbox). Optionally the finished spec is emailed as a PDF via Resend.

## Setup

```bash
pnpm install
vercel link          # Vercel Sandbox needs a linked Vercel project
vercel env pull .env.local --yes
cp .env.example .env.local   # then fill in the remaining values
pnpm dev
```

Hint: `vercel env pull` overwrites `.env.local`; keep variables in the Vercel project settings.

## Environment variables

See `.env.example`. Required: `ANTHROPIC_API_KEY`, `ACCESS_SECRET`, `WORKSHOP_CODE`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`. Email needs `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Branding (`NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_URL`, `NEXT_PUBLIC_PRIVACY_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`) and `SITE_URL` are configurable; `public/brand/logo.svg`, `src/app/icon.svg` and `assets/email/mark.png` are generic placeholder logos to replace.

## Third-party content

- `template/.claude/skills/design-taste-frontend` is a third-party skill under its own MIT licence (see its `LICENSE`). Its `library/photos.json` references Unsplash photographs via Lorem Picsum.
- `assets/fonts/Manrope-*.ttf`: Manrope, SIL Open Font License 1.1.
- `.agents/skills/turso-cloud`: skill from `tursodatabase/agent-skills`.

## Licence

MIT, see `LICENSE`. Published by BoabAI.
