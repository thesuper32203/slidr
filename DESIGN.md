# slidr — Landing Page Design Spec (DESIGN.md)

> TikTok slideshow automation. Structure adapted from instant.one (big statement
> headlines, single accent CTA, alternating feature blocks, logo wall). Visual
> language is our own: near-black canvas, hot-orange accents, and a constellation
> of swipeable 9:16 TikTok phone mockups as the hero centerpiece.

---

## 1. Visual Theme & Atmosphere

- **Philosophy:** "The feed, productized." A dark, cinematic stage where the only
  light comes from the phones and a single hot-orange accent. Confident,
  fast, creator-native — not corporate SaaS.
- **Atmosphere keywords:** near-black, cinematic, kinetic, punchy, editorial-bold.
- **One-line tone:** _Make a scroll-stopping TikTok slideshow before your coffee gets cold._
- **Reference mapping:** instant.one gives the **skeleton** (oversized grotesk
  headlines, generous vertical rhythm, one primary CTA, a problem-stat line, a
  logo/social-proof band, alternating feature rows). The **skin** is ours: dark +
  orange + the phone constellation from the provided image.

---

## 2. Color Palette & Roles

```css
:root {
  /* Canvas */
  --bg:            #0a0a0b;        rgb(10,10,11)
  --bg-rgb:        10,10,11;
  --surface:       #141416;        rgb(20,20,22)    /* cards, phones */
  --surface-2:     #1c1c20;        rgb(28,28,32)    /* raised / hover */
  --hairline:      #2a2a2f;        rgb(42,42,47)    /* 1px borders */

  /* Text */
  --text:          #f6f6f7;        rgb(246,246,247)
  --text-muted:    #9a9aa2;        rgb(154,154,162)
  --text-dim:      #6a6a72;        rgb(106,106,114)

  /* Accent — hot orange (from the phone caption chips) */
  --accent:        #ff6a1a;        rgb(255,106,26)
  --accent-rgb:    255,106,26;
  --accent-hot:    #ff8a3d;        rgb(255,138,61)  /* hover / glow */
  --accent-deep:   #e0530a;        rgb(224,83,10)   /* pressed */
  --on-accent:     #0a0a0b;                          /* text on orange */

  /* Per-slide phone tints (subtle, from the reference image) */
  --tint-1: #3a3f52;  --tint-2: #4a3a2a;  --tint-3: #4a3528;
  --tint-4: #3a3242;  --tint-5: #2c3a30;

  /* Feedback */
  --success: #34d27b;
  --focus-ring: rgba(255,106,26,0.55);
}
```

**Roles:** `--accent` is reserved — used for the primary CTA, caption highlight
chips, active progress bar, and a single keyword highlight per headline. Never
flood with orange; it must always read as "the one bright thing."

---

## 3. Typography Rules

```css
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&display=swap');

--font-display: 'Space Grotesk', 'Inter', system-ui, sans-serif;  /* headlines */
--font-body:    'Inter', system-ui, -apple-system, sans-serif;     /* body + phone captions */
--font-mono:    ui-monospace, 'SF Mono', Menlo, monospace;         /* @handle, slide counter, eyebrows */
```

| Token | size (clamp) | weight | line-height | use |
|-------|--------------|--------|-------------|-----|
| Display XL | `clamp(2.75rem, 7vw, 6rem)` | 700 | 0.98 | hero H1 |
| Display L  | `clamp(2rem, 4.5vw, 3.75rem)` | 700 | 1.02 | problem-stat, section H2 |
| H3         | `clamp(1.25rem, 2vw, 1.6rem)` | 600 | 1.15 | feature titles |
| Body L     | `1.125rem` | 400 | 1.6 | hero subhead, lead |
| Body       | `1rem` | 400 | 1.65 | paragraphs |
| Eyebrow    | `0.8rem` | 600 | 1 | mono, `letter-spacing:.18em`, uppercase, orange |
| Phone caption | `clamp(1rem,1.3vw,1.25rem)` | 800 | 1.2 | bold slide text (Inter) |
| Counter/handle | `0.75rem` | 500 | 1 | mono, slide `1 / 5`, `@creator` |

- **Tracking:** display headlines `-0.02em`; eyebrows `+0.18em`.
- **Forbidden:** no serifs, no script/handwritten faces, no system-default fallback
  as the *primary* (always load the @import). Phone captions stay Inter to match
  the rendered-slide look in the reference image.

---

## 4. Component Stylings

### Primary button (single accent CTA — instant.one style)
```css
.btn {
  font: 600 1rem/1 var(--font-body);
  padding: .9rem 1.5rem; border-radius: 12px; border: 1px solid transparent;
  display:inline-flex; align-items:center; gap:.5rem; cursor:pointer;
  transition: transform .18s cubic-bezier(.2,.7,.2,1), box-shadow .18s, background .18s;
}
.btn--primary { background: var(--accent); color: var(--on-accent);
  box-shadow: 0 6px 24px rgba(var(--accent-rgb), .35); }
.btn--primary:hover { background: var(--accent-hot); transform: translateY(-2px);
  box-shadow: 0 10px 32px rgba(var(--accent-rgb), .5); }
.btn--primary:active { background: var(--accent-deep); transform: translateY(0); }
.btn--primary:focus-visible { outline: none; box-shadow: 0 0 0 4px var(--focus-ring); }
.btn--primary[disabled] { opacity:.45; cursor:not-allowed; box-shadow:none; transform:none; }

.btn--ghost { background: transparent; color: var(--text); border-color: var(--hairline); }
.btn--ghost:hover { border-color: rgba(var(--accent-rgb),.6); color: var(--accent-hot); }
.btn--ghost:focus-visible { outline:none; box-shadow: 0 0 0 4px var(--focus-ring); }
```

### Card / SpotlightCard
```css
.card { background: var(--surface); border:1px solid var(--hairline);
  border-radius: 18px; padding: 1.75rem; position:relative; overflow:hidden;
  transition: transform .25s, border-color .25s; }
.card:hover { transform: translateY(-4px); border-color: rgba(var(--accent-rgb),.4); }
/* mouse-follow spotlight: --mx/--my set per-card via rAF */
.card::before { content:""; position:absolute; inset:0; opacity:0; transition:opacity .3s;
  background: radial-gradient(280px circle at var(--mx) var(--my), rgba(var(--accent-rgb),.14), transparent 60%); }
.card:hover::before { opacity:1; }
```

### Phone mockup (the centerpiece)
```css
.phone { aspect-ratio: 9/19.5; border-radius: 30px; border:1px solid var(--hairline);
  background: linear-gradient(160deg, var(--tint), var(--surface)); position:relative;
  box-shadow: 0 30px 80px rgba(0,0,0,.6); overflow:hidden; }
.phone__chip { background: var(--accent); color: var(--on-accent);   /* highlight chip */
  padding:.05em .3em; border-radius:4px; box-decoration-break:clone; }
.phone__handle-dot { width:10px;height:10px;border-radius:50%;background:var(--accent); }
.phone__progress span { height:3px; background: rgba(255,255,255,.25); border-radius:2px; }
.phone__progress span.is-active { background:#fff; }
```

### Nav / link / eyebrow / tag
```css
.nav { position:sticky; top:0; backdrop-filter: blur(12px);
  background: rgba(var(--bg-rgb),.6); border-bottom:1px solid transparent; transition:.3s; }
.nav.is-scrolled { background: rgba(var(--bg-rgb),.85); border-bottom-color: var(--hairline); }
a.link { color: var(--text-muted); transition:color .2s; }
a.link:hover { color: var(--text); }  a.link:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
.eyebrow { color: var(--accent); font:600 .8rem/1 var(--font-mono); letter-spacing:.18em; text-transform:uppercase; }
```

---

## 5. Layout Principles

- **Container:** max-width `1200px`, side padding `clamp(1.25rem, 5vw, 3rem)`.
- **Grid:** 12-col mental model; features use an asymmetric **bento** (not equal cards).
- **Spacing scale (px):** 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128.
- **Section rhythm:** vertical padding `clamp(72px, 12vh, 160px)` — generous, instant.one-like.
- **Hero:** asymmetric — copy left/top, phone constellation as the dominant visual mass.

---

## 6. Depth & Elevation

```css
--sh-1: 0 1px 2px rgba(0,0,0,.4);
--sh-2: 0 8px 24px rgba(0,0,0,.45);
--sh-3: 0 30px 80px rgba(0,0,0,.6);              /* phones, modals */
--glow: 0 0 40px rgba(var(--accent-rgb),.35);    /* accent CTA / active phone */
```
Elevation = darkness + a touch of orange glow on the focal phone only. No light-mode shadows.

---

## 7. Animation & Interaction — **L3 (immersive)**

Stack: CSS-first; IntersectionObserver for reveals; rAF-throttled pointer for
spotlight/parallax. No WebGL (keeps it 60fps on the dark canvas). `prefers-reduced-motion`
disables all motion below.

**Signature moments (6+):**
1. **Hero phone constellation** — 5 phones fan in with staggered `translateY/rotate`
   entrance on load; the center phone is elevated + glows.
2. **Auto-advancing + swipeable slides** — each phone cycles `1/5 → 5/5`, progress
   bar fills, captions cross-fade; click/drag/arrow-keys to swipe; pause on hover.
3. **Hero mouse spotlight** — radial orange light follows cursor via `--mx/--my`.
4. **Headline mask-reveal** — H1 lines clip-path reveal on load; one keyword wrapped
   in an orange chip.
5. **Manifesto marquee** — full-width horizontal scrolling band (first scroll hook).
6. **SpotlightCard bento** — feature cards track the cursor with a soft orange glow.
7. **Scroll reveals** — `fadeInUp` + `stagger` as sections enter.
8. **Sticky nav** gains background + hairline after 40px scroll.

```css
@keyframes fadeInUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:none} }
@keyframes maskReveal { from{clip-path:inset(0 0 100% 0)} to{clip-path:inset(0 0 0 0)} }
@keyframes marquee { from{transform:translateX(0)} to{transform:translateX(-50%)} }
.reveal{opacity:0} .reveal.in{animation:fadeInUp .7s cubic-bezier(.2,.7,.2,1) forwards}
@media (prefers-reduced-motion: reduce){
  *{animation:none!important;transition:none!important}
  .reveal{opacity:1} .marquee__track{transform:none}
}
```

**Delight (1 巧思):** clicking any phone "swipes" it forward with a tactile snap;
keyboard `←/→` drives the focused phone; footer shows a tiny "you swiped all the way down ✦" when you reach the bottom.

---

## 8. Do's and Don'ts

**Do**
1. Keep orange scarce — CTA, one keyword chip, active progress, focal glow only.
2. Let the phones be the hero; copy supports them.
3. Use oversized grotesk headlines with tight tracking (instant.one DNA).
4. One primary CTA per section max.
5. Generous vertical spacing — let it breathe.
6. Phone captions in Inter 800 to match real rendered slides.

**Don't**
1. ❌ No light backgrounds or gray cards — canvas stays near-black.
2. ❌ No `filter: blur()` on moving/animating elements (use opacity+scale).
3. ❌ No more than one heavy background effect; no WebGL here.
4. ❌ No emoji in headings (creator-cool, not playful-cute) — one footer ✦ is the exception.
5. ❌ No equal-size feature grid; bento must be asymmetric.
6. ❌ No rainbow of accent colors; orange is the only brand hue.
7. ❌ No serif/script fonts anywhere.

---

## 9. Responsive Behavior

- **Breakpoints:** `>1024` desktop · `640–1024` tablet · `<640` mobile.
- **Hero phones:** desktop = 5-phone fanned constellation; tablet = 3 phones; mobile =
  single centered phone (auto-advancing) with the others as peeking edges.
- **Headlines:** all type uses `clamp()` — no fixed px on display sizes.
- **Touch targets:** ≥ 44×44px; phone slides are tap/swipe enabled on touch.
- **Bento:** 3-across desktop → 2 tablet → 1 mobile stack.
- **No horizontal overflow ≤ 600px**; marquee clips, doesn't scroll the page.
- **Motion:** reduced-motion path disables marquee, auto-advance, spotlight, reveals.
