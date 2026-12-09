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

## 2. Design system: The Sydney Folio

- The Sydney Folio is the approved direction for the public site and the Studio's interface. Gilt & Ruby
  materials are historical references, not production guidance. The November 2026 "Harbour After Dark"
  rebuild (branch `redesign/studio-2026`, commit `9aa436e`) was rejected and never merged; do not revive it.
- Palette (owner choice, 9 December 2026: "Black Cherry & Champagne"): near-black (`--ink #120C10`),
  deep wine (`--ink-soft #35121F`), ivory (`--paper #FFF6E9`), deep ivory (`--paper-deep #F5E9D8`),
  champagne for accents on dark surfaces (`--champagne #D8B77D`), and ruby for primary actions, the
  homepage ticker and accents on light surfaces (`--ruby #A91E46`). Ruby is too dark for text or focus
  rings on near-black. This is a palette change within The Sydney Folio, not a revival of Gilt & Ruby.
  Reuse the semantic surface, text, accent and rule tokens in `app/globals.css`; do not hard-code new
  colours. Keep the non-CSS counterparts in `app/folio.ts` aligned for metadata and Open Graph imagery.
- Type: locally hosted Instrument Serif (roman and italic) for display and Schibsted Grotesk for body text
  and UI. Use the system monospace token for indexes and technical captions where appropriate.
  `app/layout.tsx` wires the licensed faces from `app/fonts/`.
- Composition: use generous space, asymmetric editorial grids, fine rules and clear hierarchy. Preserve
  the supplied AB mark and show authentic Sydney imagery, portraits and client captures in full colour.
  Let the work lead; use champagne and ruby with intent, with strong contrast on both light and dark surfaces. Avoid
  generic gradients, washed-out colour, heavy overlays, needless glassmorphism, clutter and blurry imagery.

## 3. Homepage

- Sydney-led, fast, accessible and conversion-focused. Lead with responsive Harbour Bridge imagery and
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
