# Slidr Onboarding Flow

> Status: Draft (pages-only, no code yet)
> Flow: 6 pages — 5 single-question screens + 1 personalized recommendation.

---

## Layout (all pages)

Two-column, dark theme.

**Left column** — interactive content:
- Step indicator at top: "Step X of N" + a row of segmented progress bars (filled = completed/current).
- Question heading (large).
- Helper line: "Select all that apply" (multi-select) or "Select one" (single-select).
- Options as full-width stacked rows, each with a leading icon + label. Selected rows are highlighted.
- "Next" button bottom-right.

**Right column** — graphic / visual:
- A large illustration or visual tied to the step.
- **Blank placeholder for now** (no assets yet) — reserve the space and fill later.

---

## Page 1: Goal Identification

**Question:** What are you trying to accomplish right now?
**Selection:** Multi-select

**Options:**
- Validate an idea
- Get my first users
- Grow an existing product
- Build an audience
- Generate leads

---

## Page 2: Current Stage

**Question:** Which best describes your current situation?
**Selection:** Single-select

**Options:**
- I only have an idea
- I'm building an MVP
- I've launched but have few users
- I have active users/customers
- I'm running multiple products

---

## Page 3: Current Marketing Activity

**Question:** How are you currently getting your product in front of people?
**Selection:** Multi-select

**Options:**
- Posting on X
- Posting on LinkedIn
- Posting on Reddit
- Posting on multiple platforms
- Mostly word of mouth
- I'm not marketing yet

---

## Page 4: Posting Frequency

**Question:** How often are you posting content?
**Selection:** Single-select

**Options:**
- Multiple times per day
- Daily
- A few times per week
- Rarely
- I don't post at all

---

## Page 5: Biggest Bottleneck

**Question:** What's stopping you from posting more consistently?
**Selection:** Multi-select

**Options:**
- Creating content takes too long
- Designing slides is annoying
- I run out of ideas
- I'm focused on building
- I don't know what to post
- Managing multiple platforms is difficult

---

## Page 6: Personalized Recommendation

> Note: same copy for everyone for now (not yet personalized by answers).

Slidr helps founders automate slide creation and publishing so they can stay
visible online without spending hours creating content.

**CTA:** Create Your First Automated Content Workflow

**Start button flow:**
- Page 6 has a **Start** button.
- Clicking **Start** → prompts the sign-in / auth flow.
- After the user fully signs in → redirect to `/dashboard/collections`.

---

## Entry point
"Get started" / "Start free" buttons route to **Page 1**. Buttons live in:
Navbar, Hero, CTAStrip, Pricing (x3), Footer.
