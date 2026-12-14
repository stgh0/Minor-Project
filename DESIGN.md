---
name: SalesVision
description: Connected sales forecasting with the evidence in view.
colors:
  navy: "#0a2f46"
  deep: "#062436"
  body: "#365363"
  muted: "#4e6878"
  orange: "#ef8b42"
  purple: "#8067b8"
  line: "#dbe3e6"
  surface: "#f4f6f6"
  white: "#ffffff"
  warm-base: "#f3f2ef"
  workspace-bg: "#f4f7f7"
  workspace-line: "#dce5e8"
  focus: "#147f9e"
  observed: "#0b6b85"
  forecast: "#ed8540"
  uncertainty: "#c6bae8"
  model-arima: "#0a657e"
  model-sarima: "#f18c45"
  model-prophet: "#7962b5"
typography:
  hero-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "clamp(48px, 4.7vw, 64px)"
    fontWeight: 500
    lineHeight: 1.17
    letterSpacing: "-0.035em"
  section-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "44px"
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: "-0.032em"
  card-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Inter Variable', Inter, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.65
  hero-body:
    fontFamily: "'Inter Variable', Inter, Arial, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
  button-label:
    fontFamily: "'Inter Variable', Inter, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.4
  workspace-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "36px"
    fontWeight: 550
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  workspace-description:
    fontFamily: "'Inter Variable', Inter, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.7
  panel-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "24px"
    fontWeight: 550
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  metric-value:
    fontFamily: "'Inter Variable', Inter, Arial, sans-serif"
    fontSize: "27px"
    fontWeight: 550
    lineHeight: 1.3
    letterSpacing: "-0.025em"
  field:
    fontFamily: "'Inter Variable', Inter, Arial, sans-serif"
    fontSize: "12px"
    lineHeight: 1.6
  mobile-hero-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "43px"
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: "-0.035em"
  mobile-section-heading:
    fontFamily: "'Playfair Display Variable', 'Playfair Display', Georgia, serif"
    fontSize: "33px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.032em"
rounded:
  pill: "999px"
  panel: "11px"
  metric: "10px"
  preview: "8px"
  field: "6px"
  state: "5px"
  dialog: "12px"
spacing:
  action-x: "24px"
  action-y: "12px"
  public-section: "104px"
  public-gutter: "56px"
  workspace-gutter: "35px"
  workspace-panel: "27px"
  mobile-public-gutter: "20px"
  mobile-workspace-gutter: "16px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
    typography: "{typography.button-label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "#16465e"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    typography: "{typography.button-label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  button-light:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    typography: "{typography.button-label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    typography: "{typography.button-label}"
    rounded: "0px"
    padding: "9px 0px"
  field:
    backgroundColor: "{colors.white}"
    textColor: "#193d52"
    typography: "{typography.field}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
  public-navigation:
    backgroundColor: "{colors.warm-base}"
    textColor: "{colors.navy}"
    padding: "0px 30px"
    height: "76px"
  filter-chip:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    rounded: "30px"
    padding: "9px 18px"
  filter-chip-active:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
  workspace-panel:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.panel}"
    padding: "27px"
  metric-card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.metric}"
    padding: "22px 20px"
  product-preview:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.preview}"
  workspace-navigation:
    backgroundColor: '#f9f9f5'
    textColor: '{colors.navy}'
    borderRadius: '100px'
    borderColor: '#c8d1d4'
    minHeight: '68px'

---

# Design System: SalesVision

## Overview

**Creative North Star: "Evidence in view"**

SalesVision presents measured sales forecasting through spacious, product-led public pages and a denser working interface. The visual authority is the user's pinned Anaplan reference: large navy typography, warm orange and purple atmospheric fields, pill actions, full-width navigation menus, product views, and a navy footer. The user’s subsequent typography request pins Playfair Display for headings and branding, while Inter Variable carries body copy, controls, metrics, tables, and the compact product preview. This is a code-led translation of that reference, with SalesVision's own content and evidence.

The public site invites exploration through open sections, readable headlines, workflow tabs, and real product charts. The workspace shifts to white, bordered panels on a cool canvas, a floating text-only capsule navbar, compact forms, and tabular numbers. Native SVG and CSS supply the mark and actual charts. Resource covers use typography; decorative feature glyphs, sparkle ornaments, and preview icon strips are absent. Both variable font families are self-hosted. Existing documentation images outside the website scope remain unchanged. The recorded UCI example stays visibly labelled, and numerical claims retain their source and limitations.

**Key Characteristics:**

- Navy structure with orange and purple atmosphere.
- Playfair Display headings and branding, paired with Inter for dense reading and controls.
- Spacious public storytelling; compact, explicit workspace controls.
- Native product evidence, text navigation, and restrained depth; glyphs are reserved for useful control and status affordances.
- Useful motion, visible keyboard focus, and reduced-motion support.

## Colors

The palette combines a deep structural navy with warm atmosphere and cool working surfaces.

### Primary

- **Navy** (`navy`): Headings, primary actions, announcement strip, footer, and workspace navigation text.
- **Deep navy** (`deep`): Dark evidence sections; white panels and pale text sit above it.
- **Body blue** (`body`): Public body copy and table values.
- **Muted blue** (`muted`): Secondary text, placeholders, metric details, and chart labels on light surfaces. Pale foregrounds on navy use their separate existing literals.

### Secondary

- **Warm orange** (`orange`): Primary-action arrows, the brand accent, and selected-state accents. Primary button fills remain navy.
- **Atmospheric purple** (`purple`): The brand's secondary hue, expressed through the hero field, floating forecast panel, resource artwork, and uncertainty graphics.

The hero's warm base carries two CSS radial gradients: orange at the lower left using `rgba(237,143,72,.94)` through a `.17` stop, and purple at the lower right using `rgba(123,92,169,.8)` through `rgba(142,112,176,.12)`. The CTA uses the same composition with `#efac75` and `#8d77b2`. Keep the central reading area light.

### Neutral

- **White** (`white`): Main pages, product views, dialogs, and working panels.
- **Warm base** (`warm-base`): Initial navigation and atmospheric sections.
- **Surface** (`surface`): The shared cool neutral; section variants also use the existing `#f2f4f4` and `#f3f5f5` values.
- **Workspace canvas** (`workspace-bg`): The operational page background.
- **Line** (`line`) and **workspace line** (`workspace-line`): Quiet separators and panel boundaries.

### Evidence and state

Observed sales use `observed`; model forecasts use a dashed `forecast` line. Period uncertainty uses a violet fill from `#8d7ac9` at `.32` to `.03` opacity and the `uncertainty` legend swatch. Model comparison bars use `model-arima`, `model-sarima`, and `model-prophet` in their displayed order. Always keep text labels and the legend alongside color.

Readiness labels are green (`#e6f3eb` / `#26684d`); attention labels are warm (`#fff0df` / `#805225`). Messages use distinct success (`#eaf5ef` / `#28634b`), warning (`#fff4e7` / `#82572b`), and error (`#fff1f0` / `#98433d`) surfaces and text. The error text used beside forms is `#a43c3c`.

**The Evidence Color Rule.** Keep observed sales, model forecasts, and period uncertainty visually distinct and named; preserve gaps for unknown observations.

## Typography

**Display:** `'Playfair Display Variable', 'Playfair Display', Georgia, serif`, loaded from `@fontsource-variable/playfair-display`. Headings and the SalesVision brand use it. **Body / Labels / Data:** `'Inter Variable', Inter, Arial, sans-serif`, loaded from `@fontsource-variable/inter`. Dense controls, metrics, tables, and mini product-preview headings retain Inter. Generic monospace appears only for provenance hashes and diagnostic blocks.

### Hierarchy

- **Hero heading** (`hero-heading`): Main public display. It becomes 68px at 1500px and above, 52px at 1200px and below, 58px at 960px and below, and the `mobile-hero-heading` role at 640px and below. Inner page heroes use their observed 52px desktop / 42px mobile variant.
- **Section heading** (`section-heading`): Public narrative hierarchy; 39px at 960px and below and `mobile-section-heading` at 640px and below. Specific workflow, evidence, and CTA headings retain their local 38–48px desktop sizes.
- **Card heading** (`card-heading`): Resource cards and supporting feature titles.
- **Body** (`body`) and **hero body** (`hero-body`): Public explanations, with hero copy usually limited to 520px. Article body uses 16px / 1.8 and an 800px maximum measure.
- **Button label** (`button-label`): Sentence-case actions, with lighter density than headings.
- **Workspace heading** (`workspace-heading`): Operational page title; 28px at 1200px and below and 27px at 480px and below.
- **Workspace description**, **panel heading**, **field**, and **metric value**: Compact hierarchy for tasks, controls, and results. Metric values and table numerals use `font-variant-numeric: tabular-nums`.

Weights are usually 400 for prose, 450–500 for public labels and headings, 550 for workspace headings and values, and 600–680 for selected brand or compact preview emphasis. There is no separate display font or rigid mathematical type ratio.

## Layout

Public content uses a centered container with a 1240px maximum and 56px side gutters. At 1500px and above it expands to 1360px with 80px gutters. Gutters become 40px below 1200px, 28px below 960px, and 20px below 640px. Public sections use 104px vertical padding, reducing to 75px below 960px and 60px below 640px. The system uses observed component spacing rather than a strict global grid unit.

The home hero is a `1fr / 1.08fr` composition with a 42px gap; below 960px, copy precedes the product view in a single column. Supporting public grids use four capabilities, three resource cards, and two-column split sections; they collapse in stages. Workflow tabs change from a vertical list to a horizontal strip below 960px. The initial public navigation is 76px tall, then 72px below 960px and 67px below 640px. Desktop menus become a right-side native dialog drawer below 960px. At mobile size the header action is removed from the bar while the hero and drawer retain the workspace entry.

The workspace uses the personal portfolio’s floating capsule navigation pattern, translated to navy and warm white. The fixed navbar sits 22px from the top, is at most 1260px wide, has a 100px radius, and uses text links with an outlined active pill. It becomes a two-column disclosure menu at 900px; Menu / Close, Escape, outside click, and route selection control it. At 640px, the outer navbar inset is 14px. Main content is at most 1240px, with 56px desktop and 18px phone side insets. Breadcrumb, real status, Refresh, Guide, and active dataset context sit below the navbar. No sidebar or body offset remains. Four metric cards still become two columns below 760px; operational panels and forms preserve their existing responsive stacking. Tables remain internally scrollable.

**The Two Densities Rule.** Keep open, large-scale composition on public pages and compact bordered task groups in the workspace; preserve the same navy, font, actions, and evidence language across both.

## Elevation & Depth

Depth is selective. Public product views float over atmosphere, menus and dialogs rise above the page, and workspace panels rely on tonal contrast and thin borders. Ordinary workspace cards have no shadow.

**Shadow Vocabulary:**

- **Product view:** `0 13px 38px rgba(23,35,70,.13)` for the signature preview.
- **Workflow preview:** `0 10px 30px rgba(10,47,70,.1)` for the tabbed product view.
- **Mega-menu:** `0 18px 30px rgba(4,31,46,.13)` beneath full-width navigation.
- **Floating question:** `0 6px 24px rgba(30,28,71,.1)`; the forecast tile uses `0 9px 22px rgba(46,34,104,.1)`.
- **CTA product sheet:** `0 10px 45px rgba(26,39,64,.1)`, with a gentle `rotate(-3deg)` desktop tilt.
- **Dialog:** `0 25px 100px rgba(2,26,44,.2)` with a `rgba(4,30,47,.55)` backdrop and 5px backdrop blur.

Reveals move content 24px into place over 650ms with `cubic-bezier(.16,1,.3,1)`, once per view. Product entry uses 1s; chart paths draw over 1.5s; model bars enter over 800ms. Buttons use 200ms feedback and 250ms arrow travel of 3px. The hero's ambient field drifts over 14s, stars turn over 10–12s, and small floating panels move 6px over 7–8s. Menus enter over 220ms and workflow content changes over 250ms. These transitions express entrance, selection, or the reference's atmosphere; pending work reports the real task and elapsed seconds.

The application sets `MotionConfig reducedMotion="user"`. Reveals, product entry, floating motion, and chart drawing also consult `useReducedMotion`. Under `prefers-reduced-motion: reduce`, CSS disables smooth scrolling and reduces animations and transitions to `.01ms` with one iteration. Preserve both layers when adding motion.

## Shapes

Actions use full pills. Product previews use an 8px curve, workspace panels 11px, metric cards 10px, form fields 6px, state labels 5px, and dialogs 12px. Resource artwork uses 6px corners. Borders are usually 1px. Charts retain slim strokes, square-ended data bars with a 2px track radius, and thin gridlines. The brand retains its native SVG angled navy and orange strokes. Navigation has no icon list; ordinary arrows, upload/search controls, and real status symbols remain functional affordances.

Pills are for actions and filters; panels use modest rectangular curves so tables, forms, and charts remain orderly. The mobile public navigation is a square-edged full-height drawer; the mobile workspace navigation expands within the floating capsule.

## Components

**Buttons — calm pills with a directional cue.** Primary actions have a navy fill, white label, and orange arrow; hover fill is `#16465e`. Outline actions use a 1px navy boundary and gain `rgba(10,47,70,.06)` on hover. Light actions sit on dark sections and hover to `#f6e4d5`. Text actions use no fill or rounded container and hover to `#a24e1b`. Public actions use 12px / 24px padding and a 46px minimum height; workspace actions use 11px / 19px and a 43px minimum. Arrows travel right on hover. Disabled native buttons use `.45` opacity and a not-allowed cursor. No additional custom pressed treatment is defined.

**Navigation — broad public exploration, persistent workspace context.** The sticky public header changes from warm base to white after 24px of scroll or while a menu is open. Desktop menu triggers use an orange underline and rotating chevron; menus contain a tonal rail, useful links, and a product-evidence panel. Escape and backdrop close menus. Search and mobile navigation use native dialogs. The workspace capsule is warm white with a 1px #c8d1d4 outline, a subtle downward shadow, and navy text. Its active link has a navy outline and #fff8ef fill. The mobile open menu has an opaque #f9f9f5 surface. The active dataset stays visible below the navbar.

**Tabs and chips — explicit selection.** Public workflow tabs use a warm selected label and a 2px orange rule. Workspace tabs use a navy selected label and a 2px `#df7e3a` rule. Both support arrow keys, Home, and End. Resource filter chips have a 1px `#bdcbd1` border, 30px radius, 9px / 18px padding, and a navy selected fill. Readiness chips are informational labels, not buttons.

**Cards and panels — content has clear boundaries.** Public resource cards remain open beneath native CSS/SVG gradient artwork; the artwork moves gently on hover and the outbound arrow shifts diagonally. Workspace panels have a white fill, 1px workspace line, 27px padding, and compact title and description. Metric cards use 22px / 20px padding, an 11px label, a tabular value, and a smaller source or unit detail. White panels stay flat in the workspace.

**Inputs — label, control, explanation.** Fields use a 1px `#bdcdd6` border, white fill, 6px radius, and 10px / 12px padding with a 43px minimum height, rising to 44px at 480px and below. Labels and helper copy remain adjacent. Native select, checkbox, file input, and details controls provide the interaction; selected model choices use `#f2f8f9` with a `#8aaebf` border. The upload zone uses a dashed border and changes to `#edf6f7` with `#14718f` while dragging. Errors and warnings appear as explicit messages, with failures retaining their model or task name.

**Product preview and evidence charts — actual data, visible boundaries.** The signature product view combines a compact top bar with text navigation, three metrics, a native SVG sales chart or comparison, and an evidence sidebar. Floating panels use the archived UCI example and keep the “Recorded example” label. The quality calendar is explicitly illustrative. Unknown observations break the line, forecasts are dashed, and period uncertainty remains distinct. Chart axes and tables use source units; en-GB formatting supplies dates and numbers, with up to two decimal places for metrics, percentage suffixes for MAPE and sMAPE, and an em dash for absent values. Baseline limitations stay beside comparative claims.

**Dialogs, messages, and empty states — name the next useful step.** Native dialogs constrain height, scroll internally, support Escape and backdrop dismissal, and restore focus on close. Search filters real routes. Guided walkthrough steps, resource filters, and FAQ accordions keep their plain interaction names. Empty states describe what data or evaluation is missing and provide a route to the next task. Loading states show a skeleton or the real pending task with elapsed seconds. Notices are dismissible; errors use `role="alert"`, and work and success use status announcements.

Keyboard focus uses a 2px `focus` outline: 4px offset on buttons, links, and summaries, 2px on fields, and 3px around table scrollers. Workspace navigation uses the same 2px blue focus ring on its light surface; menu links keep visible text labels. Keep the skip links, semantic controls, selected-state attributes, and dialog focus behavior. Icon-only controls require an accessible name.

**The Visible Assumptions Rule.** Keep source, observed-versus-unknown status, units, evaluation context, and baseline limitations attached to results; action labels name the task in sentence case.

## Do's and Don'ts

### Do:

- **Do** retain navy `#0a2f46`, Playfair Display headings, Inter reading text, warm orange/purple fields, and pill actions as the pinned visual direction.
- **Do** use `#4e6878` for secondary text on light surfaces and preserve the 2px visible focus outline.
- **Do** use the public container and section spacing, then the compact bordered workspace grammar for operational tasks.
- **Do** distinguish observed data, dashed model forecasts, period uncertainty, and unknown calendar gaps with labels as well as color.
- **Do** label archived UCI evidence, source units, illustrative keys, and baseline limitations where those results appear.
- **Do** honor reduced motion and use native SVG, CSS, and self-hosted fonts for website visuals.

### Don't:

- **Don't** replace the pinned navy, Playfair Display, and Inter system with an unrelated palette, display face, or visual-world concept.
- **Don't** give every workspace panel a floating shadow or every public section a boxed-card treatment.
- **Don't** present archived example values as a newly computed workspace result or a promise of future accuracy.
- **Don't** invent customer logos, testimonials, pricing, company news, or unsupported product capabilities.
- **Don't** hide missing observations, units, uncertainty, simple baselines, or explicit preparation choices behind decorative charts.
- **Don't** use raster screenshots as live controls, unlabeled icon buttons, or motion that ignores the user's preference.

## Navigation and typography update

The 14 December 2026 request replaces the sidebar with the floating capsule used by the user’s personal portfolio and explicitly selects Playfair Display. Reference source: `C:/Users/shiv/Documents/ChatGPT/personal website/github-portfolio/assets/site.css` and `motion.css`. Their rounded container, text-link spacing, outlined active state, and two-column mobile disclosure inform the workspace. The SalesVision home page supplies navy, warm white, orange, and purple. Dense data stays in Inter; decorative sparkle and feature icon strips are removed. `web/src/refinements.css` owns the current typography and shell layout.
