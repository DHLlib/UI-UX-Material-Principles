# UI-UX-Material-Principles

[简体中文](./README.md) · **English**

> A beginner-friendly, visually guided design assistant that helps you establish project-specific design guidelines while vibe coding.

## What is this?

`material-principles` is an Agent Skill for designing new systems and redesigning existing ones. It borrows Material Design's engineering methods without requiring a Material-looking interface.

The problem is not whether AI can write CSS. It is that AI makes disconnected local decisions across pages and components: drifting alignment, inconsistent cards, arbitrary colors, broken corner relationships, and missing states.

This Skill reduces meaningless variation through **lightweight guidance, visual comparison, and an explicit design contract**, while leaving room for brand, composition, and visual character.

## How it works

When the visual direction is unclear, the flow is:

```text
System type / primary task
  → Layout preference
  → Color direction
  → 3–5 colored wireframes
  → Select, combine, or revise
  → Create the project-specific DESIGN.md
```

- Resolve one decision at a time and never ask for information already provided.
- Offer a recommended option and a concrete tradeoff when the user is unsure.
- Use the same content, primary viewport, and level of fidelity for every candidate so the options remain comparable.
- Show layout, color, hierarchy, density, and corner relationships in actual visuals—not only written descriptions.
- **Do not create a formal DESIGN.md until the user has explicitly confirmed a visual direction.**

Candidates are exploration artifacts, not production component code. The guidance can be skipped when an approved design already exists or the user explicitly asks to keep the current visual direction.

## Three ways to use it

| Mode | Purpose | Default output |
|---|---|---|
| Establish / revise | Define shared rules for a new system or a redesign | A project-specific DESIGN.md |
| Apply | Build what the user requested under an existing contract | The requested UI and evidence from real verification |
| Audit | Check whether the implementation follows the contract | A report grouped into critical issues, deviations, and suggestions |

**Establishing the contract does not generate a component library, token code, or a target page by default.** Business code changes only when implementation is separately requested.

For a redesign, preserve product truth, business functionality, and necessary brand assets. Existing layouts, styles, and DESIGN.md files are evidence of the current system—not automatic constraints on the new direction.

## What the design contract covers

Depending on the project, it can define:

- Above-the-fold content budgets, copy reduction, and visual or interactive guidance
- Color roles, light and dark themes, state layers, and contrast
- Type scales, line heights, weights, measure, and CJK font fallbacks
- Spacing scales, density, grids, panes, and shared alignment lines
- Corner scales, component assignments, and concentric nested radii
- The respective roles of borders, shadows, and surface elevation
- Icon sizes, strokes, optical alignment, and image cropping
- Component anatomy, variants, states, and exceptional content
- Motion durations, easing, choreography, and reduced-motion behavior
- Feedback channels, empty/loading/error states, and UX copy
- Responsive behavior, keyboard and touch support, and accessibility baselines
- Exceptions, verification methods, and revision history

Each rule should include, whenever possible: **the rule, its scope, its value or relationship, and how to verify it**. The contract records decisions for this system—not a summary of Material Design.

## Installation

Use an Agent environment that supports `SKILL.md`. Place the complete repository in its skills directory, keeping `SKILL.md` at the skill root.

### DeepSeek Harness

In PowerShell:

```powershell
git clone git@github.com:DHLlib/UI-UX-Material-Principles.git "$HOME/.dsh/skills/material-principles"
```

You can also copy the repository into an existing skills directory. The recommended directory name is `material-principles`.

## Quick start

For a new system or a redesign:

```text
Use material-principles to redesign my project management dashboard.
Guide me through a few simple questions and colored wireframes first,
then create DESIGN.md after I confirm a direction.
```

To apply an existing contract:

```text
Read DESIGN.md before designing this page and follow its rules.
Do not change established design decisions without asking.
```

For an audit without code changes:

```text
Audit the current interface against DESIGN.md.
Report deviations by severity and do not modify the implementation.
```

## Included drafting and checking tools

These tools support investigation, drafting, and self-checking. They are not production component code imposed on the user's project.

| Tool | Purpose |
|---|---|
| `assets/DESIGN.template.md` | Project design contract template |
| `assets/tokens.skeleton.css` | Three-layer token skeleton with light and dark roles |
| `scripts/gen-palette.mjs` | Generate color roles from a seed using the official HCT implementation |
| `scripts/check-system.mjs` | Heuristically inspect raw colors, scales, states, motion, and basic accessibility |
| `scripts/check-links.mjs` | Validate relative paths and heading anchors across the progressive documentation |

### Palette generator

Install the dependencies in the project where you want to run the generator:

```bash
npm i -D @material/material-color-utilities tsx
npx tsx scripts/gen-palette.mjs "#6750a4" --raw
```

The internal ESM imports in `@material/material-color-utilities` omit full file extensions, so use `tsx` when running the script directly. Bundlers such as Vite and webpack normally handle this resolution for you.

### Structure checker

```bash
node scripts/check-system.mjs <directory-or-file>
```

Findings are leads, not verdicts. Inline SVG, geometric transforms, print styles, and third-party code can produce false positives; confirm each finding in the source.

## Project layout

```text
SKILL.md                    # Entry point, output boundaries, routing, and workflows
references/                # Domain rules loaded on demand
references/deep/           # Deeper material reached only through explicit references
assets/                    # Contract template and token skeleton
scripts/                   # Palette, structure-checking, and link-checking tools
selftest/                  # Positive and negative checker fixtures with expected results
```

## Development checks

```bash
node --check scripts/gen-palette.mjs
node --check scripts/check-system.mjs
node --check scripts/check-links.mjs
node scripts/check-links.mjs .
node scripts/check-system.mjs selftest/good.css
node scripts/check-system.mjs selftest/bad.css selftest/bad.html
```

The last command intentionally checks the negative fixture and should exit with **1**. The positive fixture should exit with **0**.

## Design stance

> Rules remove meaningless randomness. The contract preserves the project's identity. Visual verification checks the real result.

Constraining AI does not mean removing its taste. It means spending creative effort on the things that should actually differ.
