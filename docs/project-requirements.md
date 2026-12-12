# Permanent project requirements

Shared by Claude Code and Codex. `AGENTS.md` is the single entry point for both agents (`CLAUDE.md` imports it);
this file holds the detail. Change it only when the owner confirms a permanent requirement, and keep the summary
in `AGENTS.md` in step. Where this file and the owner's latest explicit instruction differ, the instruction wins:
record the change here.

## 1. Business and content integrity

- Brand: AB Web Studio / AB Digital Solutions, Sydney NSW. Canonical origin and contact details live in
  `app/site-config.ts`. Write Australian English.
- Existing phone, WhatsApp and email details are correct. Never change them on an assumption or an automated
  recommendation.
- Never invent testimonials, clients, reviews, statistics, awards, licences, years of experience, project
  outcomes or service areas. Missing information stays neutral or is flagged for the owner.
- Pricing: do not invent or change prices. Keep promotional starting prices, packages, custom quotes, hosting,
  retainers and SEO packages distinct. Flag conflicting historical prices instead of choosing one
  (see `docs/commercial-pricing-review.md`).
- Portfolio: preserve existing projects, slugs and verified URLs; verify a new client site before publishing it.
- Enquiries: keep validation, success and error states working. Never trigger real customer notifications
  during testing (contact tests intercept `/api/contact`; see `docs/gilt-ruby-restoration-qa.md`).

## 2. Design system: Teal & Champagne, Gilt & Ruby homepage

- Owner revision, 10 December 2026 (supplied as an AI Studio export): the homepage hero drops the console
  extras (waterways map, scope estimator, build log) for a direct headline, "Custom websites, online stores and
  AI apps.", set in Bodoni Moda (loaded on the homepage only, `display: swap`). Ruby (`--ruby #B3122E`, hover
  `--ruby-hover #CC1939`, text `--on-ruby #FFF8F4`, 6.6:1 and 5.3:1) is the project CTA colour in the header,
  hero and mobile menu; the header sits on the Gilt ink (`--gilt-ink #090808`). Everything below the hero keeps
  the Teal & Champagne system described next. The hero headline renders at full opacity on first paint (it is
  the LCP element), so it carries no arrival animation.

- Owner choice, 10 December 2026, from the owner's homepage reference video: a dark "engineering console"
  look across the whole public site. It replaces the 9 December "Black Cherry & Champagne" palette and the
  Instrument Serif display face. Gilt & Ruby and The Sydney Folio palettes are historical references. The
  November 2026 "Harbour After Dark" Studio rebuild (branch `redesign/studio-2026`, commit `9aa436e`) remains
  rejected; do not revive it.
- Palette: teal-black grounds (`--ink #061416`, `--ink-soft #0C2226`, `--panel #122C31`), light text
  (`--paper #EAF2EF`, muted `--ink-muted #A8BEBA`), champagne gold for eyebrows, headings accents, numbers and
  fine details (`--champagne #D8B77D`; homepage `--gold #C9A45C`), and electric teal for primary actions,
  live states and the hero currents (`--teal #2BD3C6` with dark `--on-teal #03201E` text; text-on-dark
  `--teal-text-dark #4FDDD2`). The site runs dark end to end: the `.paper` class now lifts a band one step
  (`--ink-soft`) instead of switching to a light page. Every text and fill pair meets WCAG AA; the pairs are
  pinned in `tests/buyer-journey.test.mjs` and `tests/source-guards.test.mjs`. Reuse the semantic tokens in
  `app/globals.css`; keep `app/folio.ts` aligned for metadata and Open Graph imagery.
- Type: locally hosted Schibsted Grotesk (variable 400–700) for display (bold, tight tracking) and body;
  `--font-display` aliases `--font-sans` outside the homepage hero (see the owner revision above). IBM Plex Mono is loaded on the homepage
  only (not preloaded) for console details; elsewhere use the system monospace token.
- Composition: rounded console panels (14px; 8px for controls), faint teal edges and a blueprint grid.
  Preserve the supplied gold AB mark and authentic client captures. Avoid washed-out
  colour, clutter and decorative claims: console panels show only true facts (build log lines describe the
  real stack; project cards show no invented metrics).

## 3. Homepage

- Sydney-led, fast, accessible and conversion-focused. Lead with an interactive blueprint reveal over real portfolio captures and
  clear enquiry and portfolio links. Prefer cinematic imagery or video over heavy real-time 3D on marketing
  pages; any homepage enhancement is optional and must retain a readable, responsive static first paint.
- Preserve working animations, the services ticker, navigation and announcement elements. Do not remove a
  working component without a stated reason.

## 4. 3D Studio (`/studio`): 100% immersive, non-negotiable

- The Studio stays a fully immersive real-time 3D experience. Never turn it into a mostly conventional page with
  some 3D. This rule applies to the Studio only, not the homepage or client sites.
- Stack in use: Three.js, React Three Fiber, Drei. Inspect what exists before adding dependencies.
- Required: adaptive quality tiers, accessible controls, context-loss recovery, renderer release on exit,
  reduced-motion support and compatibility fallbacks. Fallbacks must not replace the primary experience.
- Audio: user-controlled, never forced.
- Keep heavy Studio assets isolated from marketing routes. Versioned asset bytes need `STUDIO_ASSET_REV` bumped
  in both `app/studio/studio-assets.ts` and `next.config.ts`.
- GPU evidence: Codespaces and cloud containers render WebGL in software (SwiftShader). Label those results as
  software-rendered; never present them as device performance. Status and open items:
  `docs/studio-gpu-phase4-report.md`, `docs/studio-gpu-optimisation-backlog.md`.

## 5. Motion

- Purposeful motion only. Respect `prefers-reduced-motion` with all content still visible. Touch must work
  without hover. No layout shift, leaked animation loops or effects that block navigation.

## 6. Quality targets

- Core Web Vitals at p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. These are goals; report measured values only.
- Accessibility: WCAG 2.2 AA (keyboard, focus, contrast, semantics, labels, alt text, touch targets).
- SEO: titles, descriptions, canonicals, robots, sitemap, structured data, Open Graph, internal links, alt text.
  No keyword stuffing, misleading location pages or accidental production `noindex`.
- Review widths: 360, 390, 430, 768, 1024, 1440, 1920 px. Never claim visual verification without a real
  browser render.
- Report each check as passed, failed, skipped or unavailable.

## 7. Agents: Claude Code and Codex

- Before editing: confirm the repo and branch, read `AGENTS.md`, check `git status`, recent commits and other
  agents' uncommitted work. Never discard, reset or overwrite work you did not make.
- Use a separate branch or worktree per concurrent task; never edit the same files as another agent at the same
  time. Claude cloud sessions use `claude/*` branches.
- Never claim another agent's work is done without verifying it in git.
- Handover notes (PR body or `odd/tasks/`): branch, changed files, completed work, test results, blockers,
  risks and exact next steps.
- Claude-only workflow (slash commands, subagents) stays in `CLAUDE.md` and `.claude/`; Codex hooks in
  `.codex/`. Shared rules belong here or in `AGENTS.md`, not duplicated.

## 8. Environments, cost and deployment

- Local machine: Windows PowerShell with limited memory. Prefer GitHub Codespaces for installs, builds,
  Playwright and large analysis. Check for an existing Codespace before creating one; creating one, changing
  its machine type or anything billable needs owner approval. Keep forwarded ports private.
- AWS GPU pilot (owner-approved limits): ap-southeast-2, g6.2xlarge (NVIDIA L4), Windows, maximum 25 cumulative
  hours, pilot spend limit US$55.50 within the existing US$75 budget. Launch only after quota approval is
  confirmed; no substitute instances or extra chargeable services; idle shutdown and billing guards verified
  before GPU testing.
- Production: deploy only with explicit owner approval, after diff review, tests, build and a verified preview.
  Keep a rollback path (the previous known-good deployment). Never change domains, DNS, billing, secrets or
  integrations without approval. A push or a green build does not verify the live site.
- Never commit, log, screenshot or store secrets.
