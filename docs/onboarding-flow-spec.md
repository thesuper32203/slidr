# Slidr Onboarding Flow — Spec

> Status: Draft (pages-only, no code yet)
> Audience: both solo TikTok creators **and** agencies/teams
> Goal: get a new account from sign-up to a personalized, ready-to-create state, anchored on understanding their **goals / niche**.

---

## Design principles
- **Fast to value.** Every step must either be required for account creation or directly improve the first slideshow. Anything else is deferred to in-app settings.
- **One decision per screen.** Reduces drop-off and keeps each page focused.
- **Skippable where safe.** Personalization steps can be skipped; auth steps cannot.
- **Branch on account type early.** Solo vs. team changes copy, defaults, and later steps.
- **Resumable.** If a user drops off, returning sends them to the first incomplete step.

---

## Flow overview

```
1. Sign up  →  2. Verify  →  3. Account type  →  4. Goals / niche
                                                      │
                                                      ▼
5. Personalize preferences  →  6. Connect TikTok  →  7. First slideshow prompt  →  Dashboard
```

Steps 4–5 are the personalization core. Steps 6–7 are activation. Steps 6 and 7 are skippable.

---

## Pages

### 1. Sign Up
- **Purpose:** create the account.
- **Fields:** email, password (or Google / TikTok OAuth), display name.
- **Primary action:** Create account.
- **Secondary:** "Already have an account? Log in."
- **Notes:** OAuth bypasses step 2 (verification).

### 2. Verify Email
- **Purpose:** confirm a real address.
- **Content:** "We sent a code/link to {email}." Resend + change-email options.
- **Primary action:** Continue (after verification).
- **Edge cases:** code expired, wrong email, already verified.

### 3. Account Type
- **Purpose:** branch solo vs. team — drives later copy and defaults.
- **Choice:**
  - **Creator** — "I post for my own account."
  - **Agency / Team** — "I manage multiple accounts or clients."
- **Primary action:** Continue.
- **Team branch adds (later):** workspace name, invite teammates (deferred to step 5b or settings — see Open Questions).

### 4. Goals / Niche  *(core personalization step)*
- **Purpose:** understand what the user makes so we can tailor templates, image searches, and example content.
- **Inputs:**
  - **Primary goal** (single-select): Grow a following · Drive traffic/sales · Build a brand · Just experimenting.
  - **Niche** (multi-select chips + free text): e.g. Fashion, Fitness, Food, Travel, Beauty, Finance, Gaming, Pets, Motivation/Quotes, Other.
  - **Posting cadence** (single-select): Daily · A few times a week · Weekly · Not sure yet.
- **Primary action:** Continue.
- **Secondary:** Skip for now (uses generic defaults).
- **Why it matters:** seeds default image-search topics, template suggestions, and the example in step 7.

### 5. Personalize Preferences
- **Purpose:** turn the niche answers into concrete defaults the user can confirm.
- **Content:** "Based on {niche}, here's what we'll start you with" — suggested template style, default caption tone, sample topics.
- **Primary action:** Looks good, continue.
- **Secondary:** Edit / Skip.
- **(Team variant 5b):** invite teammates by email, assign roles. Skippable.

### 6. Connect TikTok
- **Purpose:** enable direct publishing (paid feature); optional at onboarding.
- **Content:** explain benefit (publish straight from Slidr vs. manual download). Connect button → OAuth.
- **Primary action:** Connect TikTok.
- **Secondary:** Skip — "I'll download and post manually."
- **Notes:** publishing requires a paid plan; show a soft note, don't block.

### 7. First Slideshow Prompt
- **Purpose:** drive immediate activation.
- **Content:** pre-filled prompt using their niche ("Make a slideshow about {niche topic}"). One-click generate or customize.
- **Primary action:** Create my first slideshow → lands in editor/dashboard.
- **Secondary:** Go to dashboard.

---

## State / progress model
- Persist an `onboarding_step` per user (or completed-steps set).
- Returning incomplete users resume at first incomplete required step.
- Skipped optional steps are marked skipped, surfaced later as dashboard nudges.

## Required vs. optional
| Step | Required |
|------|----------|
| 1. Sign up | ✅ |
| 2. Verify email | ✅ (unless OAuth) |
| 3. Account type | ✅ |
| 4. Goals / niche | ⬜ skippable |
| 5. Personalize | ⬜ skippable |
| 6. Connect TikTok | ⬜ skippable |
| 7. First slideshow | ⬜ skippable |

---

## Open questions
1. **Team invites** — during onboarding (step 5b) or deferred to workspace settings?
2. **Plan selection** — you didn't include it as a step. Add a plan/trial screen before TikTok connect, or handle billing only when a paid action is attempted (e.g. publish)?
3. **OAuth on sign-up** — offer TikTok login at step 1, or keep TikTok strictly as a step-6 publishing connection?
4. **Niche taxonomy** — is there a fixed list to match existing image-search categories, or fully free-form?
