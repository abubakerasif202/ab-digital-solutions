# AB Web Studio | Build the animated Sydney homepage

Act as the lead front-end engineer, motion designer and creative director for my existing AB Web Studio website at https://www.abwebstudio.com.au/. Work in the real project. Inspect it, make a short plan, implement it, run it, watch the motion, fix problems and show me the result. A plan alone is incomplete.

Open the attached **AB Web Studio premium portfolio homepage.png** before coding. This is the art direction for the resting page. The correct version has the Sydney dusk skyline, a gold italic headline, a laptop and phone, a green Fresh Stop phone surrounded by strawberries and blueberries, two stacked client previews and a dark enquiry area. If the image is unavailable, use the written direction below and flag that you could not compare pixels. Never use a flattened screenshot as the site.

## The creative idea

Make the site feel like a beautifully shot short film about an independent Sydney web developer. The first screen should sell my work in seconds. The second should make someone smile enough to replay it. Give every section a distinct interaction, with one standout animated sequence and smaller discoveries for people who explore. I want an ambitious, funny and genuinely interactive build. A page of generic fade-ups will fail the brief.

The central joke is **The smallest move in Adelaide**. A blueberry escapes from the Fresh Stop website. An absurdly professional miniature removals truck turns up to move exactly one berry. The truck gets a little too much suspension travel for such a small job. A tyre helps finish the delivery. The whole thing plays straight. The humour comes from timing, scale and the connection between three real projects.

Keep the main copy in natural Australian English, first person singular. People should understand what I build, see the work, check prices and request a quote without playing anything. Keep all important controls still and usable through every scene.

## 1. Work safely in the current project

- Find the actual homepage route, instructions, design tokens, components, package manager, lockfile, media assets, font licences, existing motion utilities, tests and build commands. Check the working tree and preserve unrelated changes. If several sites are present, confirm the project from its domain and page content.
- Run the existing site first. Record baseline screenshots, main bundle size and performance under stated conditions. Trace the quote form from its fields through validation to the existing submit handler. Identify deep links, phone links, project routes, trusted review data, portfolio data, analytics and the existing motion preference.
- Reuse the framework and design system. If available, use design-system and 21st UI tools for a focused audit. Continue with the repo's patterns if those tools are unavailable. No framework migration, paid generation, unnecessary dependencies or global redesign of unrelated routes.
- Preserve all useful existing homepage content and behaviour, including interactive demos, Virtual Studio, portfolio filtering, reviews, process, pricing detail, FAQ, contact options, mobile menu and deep links. The picture compresses a long page. Retain sections it omits in a sensible order or keep an equally direct route to them. Keep the current SEO metadata, structured data, consent and tracking behaviour intact. No duplicate events.
- Use verified current project data for all prices, review counts, phone numbers, email addresses, project counts and claims. Report discrepancies with the picture. Don't hardcode stale information. Keep the existing form endpoint, required fields, error handling, spam protection and confirmation flow. Never send real test leads or contact customers.
- Work locally. Do not commit, push, deploy, change DNS, touch ads, publish a preview externally or change production services unless I separately authorise it.

## 2. Lock the visual system before animating

Build a complete, responsive static page first. Compare it to the reference at desktop and mobile widths, then layer the animation over it. The page should also look finished when motion is off.

- Match the reference's gold AB monogram, charcoal backgrounds, natural dusk light, ivory paper and warm neutral dividers. Starting colours are charcoal #141413, ivory #FAF9F6, stone #F1EEE9, champagne #EFD5A1, ink #191918 and muted ink #595650. Adjust to meet contrast. Use dark text on pale gold. No electric blue UI, purple glow or orange wash.
- Pair a tight contemporary sans serif with a refined italic serif for “more enquiries.” and “your project.” Use existing licensed fonts where possible. Keep body copy easy to read, with responsive type, balanced line breaks and no clipped descenders. No dependence on newly downloaded fonts for layout.
- Use a shared 12-column desktop grid with about 6% gutters, a maximum content width around 1320px and a consistent spacing scale. On mobile use 20–24px gutters where practical. Keep project radii, stroke weights, button heights, forms and focus rings consistent. Avoid unnecessary panels, pills, shadows and decoration.
- Use the genuine logo and approved client assets. Prefer accurate screenshots of owned public work with safe sample data. The attached concept contains illustrative images. Do not invent client interfaces, testimonials, metrics or endorsements and present them as shipped work. Never expose customer, inventory, staff or credentials data. If an asset is missing, create a tasteful original decorative illustration or use an approved project image. Flag any substitutions.
- Fresh Stop must use **red strawberries, blueberries, green leaves and a sage background**. Fruit shows berries. Vegetables shows broccoli or leafy greens. No oranges, citrus slices, juice, orange packaging or citrus on the phone, desktop, thumbnails or animation sprites. Use another approved crop if a live preview contains citrus.

## 3. Direct the motion like a film

Create reusable motion timings and one coordinator for the homepage. Use quick feedback around 120–180ms, standard changes around 240–360ms and scene transitions around 600–900ms. Start with cubic-bezier(0.22, 1, 0.36, 1) for entrances. Reserve spring overshoot for the blueberry and physical objects. Use movement to bring attention to one thing at a time. Avoid making the whole viewport move.

### A. Header and Sydney opening shot

The hero must be clear and clickable at first paint. Keep “Websites built to generate more enquiries.” visible immediately. Give the italic line a delicate light pass, as if the harbour reflected across the letters. Keep the supporting copy, “Get a free quote” and “View work” available immediately. No preloader or forced intro.

- In the first 1.2 seconds, let a narrow glint trace the existing AB mark, then have a short row of bridge lights warm up in sequence. Use aligned masks or original SVG layers. Make the water reflection respond a fraction later. Preserve clean contrast behind the headline.
- Set the laptop and phone in a believable scene. Let the laptop settle by 10–16px, then have the phone land gently beside it 120ms later. Match contact shadows. Keep the screen content aligned to the device edges. Animate separate layers rather than distorting one photograph. The finished state should precisely match the reference composition.
- On a fine pointer, make the device group respond with at most 2–3 degrees of perspective and a subtle edge reflection. The skyline moves only a few pixels in the opposite direction. Ease to rest on exit. Do not move typography, links or click targets. No device permission requests.
- One little Sydney ferry crosses a short visible stretch of water, leaves a fine wake and disappears behind the laptop. This happens once. If someone activates a separate accessible “Replay harbour” control, the ferry returns with a tiny crate bearing the AB mark. No sound.
- As the visitor scrolls down, let the masthead settle into a compact, opaque charcoal bar. The header must leave anchor targets and focused elements visible. The quote button stays in reach. Preserve native scrolling and the normal browser Back button.
- In the trust row, light the five stars in a short left-to-right ripple. Display real values from the first frame. No counting up from zero, invented counters or fake activity.

### B. Selected work and the signature comedy sequence

Keep the large Fresh Stop project on the left with MRK Removals Adelaide above Adelaide Wholesale Tyres on the right. Retain a real link for each case study and a clear “View all projects” route. Keep the artwork, captions and project links separate from the animation controls.

Add a tasteful little play icon and **“Play the tiny move”** beside the section title or gallery footer. It must work by touch, mouse and keyboard. On capable devices with full motion, tease a single 4px berry wobble when the gallery enters view. Save the full joke for deliberate activation so visitors can watch the whole thing. Use a transparent, clipped, pointer-events-none SVG stage positioned inside the gallery. Keep action in the picture area and gutters, away from labels. Use real measured anchors, not hardcoded viewport coordinates.

Storyboard a polished, replayable 6.4-second sequence.

| Time | Action |
| --- | --- |
| 0.00–0.60s | A single little blueberry behind the phone edge rocks twice, pauses as if checking the coast is clear, then pops free. The other berries stay still. |
| 0.60–1.35s | It follows a short gravity-driven arc, lands in the gap beside the phone and bounces twice with diminishing height. Its contact shadow tightens at impact. |
| 1.35–2.20s | A tiny illustrated white MRK truck reverses out of its project preview. Two amber reversing lights blink gently. The driver overshoots by a few pixels, waits, then corrects. |
| 2.20–3.10s | The tail lift lowers with ridiculous care. The berry rolls aboard, the suspension sinks under its “enormous” weight, and a tiny discreet caption reads “One berry. Full service.” |
| 3.10–4.30s | The truck drives along the gallery edge. Rotate the wheels in proportion to distance travelled. At the tyre preview, a small spare tyre rolls out and becomes a bumper at the loading dock. |
| 4.30–5.30s | The truck brakes, noses down and unloads. The berry bounces off the rubber bumper and lands neatly in a little produce punnet. One leaf flutters down a beat late. |
| 5.30–6.40s | A tiny “Delivered.” stamp lands on the punnet. Hold for readability, then restore the original gallery without layout shift. Change the control to “Replay the tiny move”. |

Use a coherent miniature illustration style, grounded shadows and believable motion. Draw original SVG assets for the truck, wheels, lift, berry, tyre and punnet. Do not slide the full client screenshots around. Do not create an endless loop. If the joke runs over the controls, simplify its path.

- Offer Stop while playing. Stopping, leaving the section, switching motion off, route changes, resizing mid-scene and repeated activations must cleanly restore the resting state. Never stack timelines. A project click navigates immediately even during the gag.
- On narrow screens, use a self-contained horizontal stage within the Fresh Stop artwork with miniature truck, tyre and punnet visible together. No page jump, cross-screen chase or forced scrolling. In reduced motion, the same control reveals a static three-panel mini comic with a short accessible description. Provide a text equivalent without announcing each frame.
- Outside the main sequence, use different quiet hover or keyboard-focus details for each project. Fresh Stop lifts a leaf, MRK switches its lights on, and a reflection passes once over the tyre tread. Suspend these details while the main sequence runs. On touch, a single tap always opens the project.

### C. Services that show what they do

Keep “What I build” on the left with accessible accordion rows on the right. Only the open row animates. Create compact original vector demonstrations, each lasting roughly one second. Keep the service text and links in the DOM.

- **Custom websites** — a wireframe snaps to a neat desktop layout and folds into a phone layout.
- **Online stores** — a strawberry lands in a shopping basket, which tilts once under the weight.
- **Booking systems** — two overlapping calendar tiles politely shuffle into separate slots.
- **Business software** — a crooked stack of invoices aligns itself. The last one arrives late and slips into place.
- **SEO and website care** — a magnifying glass finds one loose pixel and nudges it back into the grid. Never imply a guaranteed ranking.

Use the real service taxonomy. Keep existing extra services available. Animate expansion without clipping wrapped text. Inputs and keyboard focus must never wait for decorative motion.

### D. The studio, process and reviews

Keep the “Work directly with your developer” panel and the actual Virtual Studio link. Give the architectural workspace subtle layered depth. Add a small separate lamp control labelled “Switch studio lighting”. It toggles between warm daylight and after-hours lighting with a matching shadow and monitor reflection. After dark, a tiny illustrated rubber duck appears beside the keyboard as a developer joke. Give it one quiet nod when discovered. The lamp control must work without hover. Never load the real 3D tour on the homepage just to produce this effect.

For process steps, let a thin line connect the existing steps as they enter view. Keep all copy visible and stop the effect when offscreen. Reviews use real quotes, optional manual next/previous controls and a short crossfade. No autoplay carousel that interrupts reading.

### E. Pricing, questions and the final enquiry

- Pricing stays easy to compare. Use four aligned columns on wide screens and a comfortable stacked layout on small screens. Highlight one thin gold rule on focus or hover. Show all prices and meaningful inclusions immediately. Keep the full pricing guide. Only preselect a service if supported by the real form and never overwrite user-entered choices.
- FAQ plus signs rotate cleanly into a minus, with visible keyboard focus and correct expanded state. Do not apply typewriter effects to answers.
- End with “Let’s talk about your project.” and the gold italic finish. Keep existing contact methods and every required field. Use a calm field focus ring, persistent labels and helpful inline validation. Preserve entered data on errors.
- Make the submit arrow fold into a small paper plane only after a real successful server response. Let it fly into a small harbour silhouette, with a readable confirmation independent of the animation. Keep a polite live status and prevent duplicate submissions. On failure, preserve the form and show a useful retry message. No jokes about lost enquiries, fake success or deliberately evasive buttons.
- “Back to top” works immediately. Its little arrow can briefly become a ferry pennant. No long animated journey back to the hero.

## 4. Implementation and performance requirements

- Prefer the repo's existing motion tools. CSS transitions, Web Animations API and SVG are enough for most details. If GSAP is present, use a scoped timeline for the tiny move. Otherwise implement it with the existing library or a small native timeline. Add at most one justified motion dependency if essential. No duplicate animation engines, global scroll replacement or heavy 3D runtime for this homepage.
- Respect the existing Pause motion control. If missing, provide a discreet, keyboard-operable Motion on/off preference near the header, with a saved choice. Honour prefers-reduced-motion on first render and changes. In reduced mode, remove parallax, autoplay, bouncing, scroll-linked motion and smooth scrolling. Keep interactions available with immediate state changes and static alternatives.
- Keep the main content and quote flow independent of animation JavaScript. Render useful markup with real links and reserve media dimensions. Never leave text hidden if scripts fail. Use appropriately sized responsive images. Prioritise the genuine hero LCP image, then lazy-load below-fold art and the signature stage as it approaches. No autoplay background video.
- Use transforms and opacity where practical. Scope observers, cache geometry, batch reads and writes, update pointer effects at most once per animation frame and stop work when idle. Clean up animation frames, observers, event listeners, timers, media queries and timelines on unmount or route change. Do not leave permanent GPU layers or an idle render loop.
- On mobile, stack hero text before devices, preserve the skyline, avoid clipped artwork and make primary controls at least 44px where practical. No pointer-only functionality. On slower devices simplify decorative layers first. Keep the signature story available by request. Support low bandwidth without sacrificing form access.
- Target smooth 60fps on a capable device. Aim for LCP at or below 2.5s, CLS at or below 0.1 and field INP at or below 200ms. Report lab measurements separately from field data. Treat a visibly responsive quote form within 1.5 seconds on a throttled direct enquiry visit as an engineering target. Measure time to actual typing or selection, not just a painted button. Explain misses and optimise. Never claim field performance from Lighthouse alone.

## 5. Verify before handing back

1. Run the actual package scripts for lint, types, tests and production build. Fix issues introduced by the work. Distinguish pre-existing failures and blocked checks.
2. Start the production build locally. Use Playwright or the available browser tools at 360, 390, 768, 1024, 1440 and 1920px widths. Check mobile landscape and 200% zoom. Compare a full-page desktop screenshot to the reference, fix spacing and inspect again.
3. Watch a complete run at normal speed on desktop and phone. Capture key frames at launch, truck arrival, suspension dip, delivery and reset. Check masks, wheel movement, collision timing, shadows and readability. Fix any object crossing copy or jumping on resize. Play it repeatedly, stop halfway, scroll away and return. Confirm only one scene exists.
4. Test direct hash navigation, normal scrolling, keyboard-only use, focus order, mobile menu, project links, service controls, pricing links, lamp, FAQ, motion preference persistence, reduced motion, page reload and browser Back. Check narrow widths for overflow and hidden CTAs.
5. Use intercepted requests or a local test endpoint to verify invalid fields, slow response, duplicate-click prevention, server failure, retry and success. Block external submissions and analytics during test runs. Check that failure never shows the success animation.
6. Compare before and after using the same production configuration, network and CPU settings. Run three cold loads and report medians where possible. Inspect console errors, bundle changes, long tasks and dropped frames during the signature scene. Check for idle CPU work and listener growth after several navigations.
7. Give me a concise handover with the working local preview address, files changed, where to trigger each surprise, desktop and mobile screenshots and a short video of the animation if capture is available. Include a test table with actual results, measured performance, remaining issues and any illustrative asset substitutions. State explicitly what you could not verify. Leave the changes local for review.

Start now. Preserve what works, make the motion memorable and keep the shortest path from first impression to a genuine enquiry fast and obvious.
