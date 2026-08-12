# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-08-12

### Added
- **NPM distribution**: publish workflow on tag `v*` with `--provenance` and artifact validation
- **IIFE bundle**: format `ds-onebox.iife.js` for no-build tools (Claude Design, Figma plugins)
- **Tokens-only CSS**: `tokens.css` + `theme-{onebox,fintech,ecommerce}.css` as standalone CSS
- **`dist/manifest.json`**: machine-readable manifest with props, variants, defaults, examples (generated from source)
- **`dist/components-index.json`**: lightweight RAG index with name + category + tags + doc reference
- **`public/docs/components/*.md`**: per-component Markdown docs (1 file per component, ~2-5 KB each)
- **Fragmented `llms.txt`**: from 453 KB monolithic to ~20-30 KB index + modular docs
- **Bundle budget lock** via `.size-limit.json` (CI-enforced)
- **Smoke test** for IIFE bundle via Puppeteer (CI-enforced)
- **ESLint custom rule** `ds/no-hardcoded-colors` blocking hardcoded Tailwind colors at lint time
- **MCP server tools for codegen**: `get_component_props`, `get_usage_example`, `compose_screen` (5 templates: login, dashboard, listing, detail, wizard)
- **Husky + lint-staged**: pre-commit hook that runs lint + regenerates manifest on `src/components/` changes
- **Screen stories** (Storybook `Screens/` category): Login, Dashboard, Listing (with empty state), Detail (with drawer), Wizard
- **`RELEASING.md`**: release checklist with SemVer rules, rollback procedures, and communication SLA
- **`CONSUMPTION.md`**: channel guide (NPM, IIFE, MCP, tokens-only) with version pinning strategy
- **Library barrel completion**: added 16 missing exports to `src/index.ts` (AspectRatio, AvatarGroup, Combobox, CommandPalette, ContextMenu, DatePicker, DragDrop, Form, OTPInput, PasswordStrength, Resizable, Timeline, VirtualList, ExpandableRadioItem, LoadingButton, MarketingBanner)

### Changed
- **`react-is` version**: 19.2.6 → 18.3.1 (aligned with React 18 peer dependency)
- **`vite.config.js`**: externals limited to React + react-dom + react-dom/client + jsx-runtime; added `iife` format; added `copyStaticAssets` plugin for CSS+index
- **`package.json` exports**: added `tokens.css`, `theme-*.css`, `manifest.json`, `components-index.json`, `iife.js`; `publishConfig` with provenance
- **`generate-llms.js`**: now a thin orchestrator delegating to `generate-manifest.js`; removes obsolete `llm-docs.md` duplicate
- **`.github/workflows/deploy.yml`**: removed `--legacy-peer-deps` (after react-is fix); added lint step
- **`.github/workflows/ds-intelligence.yml`**: removed stale `USAGE_TELEMETRY.json` reference; added lint step
- **`.github/workflows/publish.yml`**: new workflow with artifact validation, size-limit, and smoke test

### Removed
- **24 legacy files from repo root**: 16 obsolete scripts (`apply-*.cjs`, `fix_*.cjs`, `run-blocks*.cjs`, `inspect_figma.*`, `patch-intro.*`, `refactor-typography.cjs`, `build-llms.cjs`, `find-hardcoded*.cjs`) + 8 dump files (`all_files.txt`, `files.txt`, `git_files.txt`, `git_sorted.txt`, `fs_sorted.txt`, `DESIGN_GRAPH.json`, `figma_nodes.json`, `USAGE_TELEMETRY.json`)
- **Duplicate `public/llm-docs.md`** (was byte-identical to `public/llms.txt`)
- **`--legacy-peer-deps` band-aid** from CI workflows

### Fixed
- **`react-is` peer dependency mismatch**: was `^19.2.6` with React 18, causing peer warnings in CI
- **`lucide-react` as UMD external** in vite.config.js: `lucide-react` does not publish UMD, so the IIFE bundle would have broken at runtime. Now fully embedded.
- **Incomplete `src/index.ts` barrel**: 16 components were missing from the public exports, causing `import { X } from 'ds-onebox'` to fail
- **Library drift risk**: `manifest.json` and `design-graph.json` are now auto-generated from source instead of hand-written

### Migration Guide
This release is **not** a breaking change in terms of public API (no exports removed). However:

- If you were consuming from a `dist/` branch or from the source directly, switch to NPM (`npm install ds-onebox@0.1.0`)
- If you pinned a specific commit before, use the new SemVer tags (`v0.1.0`)
- If you need the IIFE bundle for Claude Design, use `https://unpkg.com/ds-onebox@0.1.0/dist/ds-onebox.iife.js`

---

## [1.0.0] - 2025-XX-XX

### Added

#### Design Tokens
- **Color System**: Full 3-layer architecture (Primitives → Semantic → Component) inspired by Material Design and Atlassian
- **Light/Dark Mode**: CSS Custom Properties for automatic theme switching via `.dark` class
- **Extended Color Scales**: Primary, Neutral, Success, Warning, Destructive, Info — each with 50–950 spectrum
- **Indigo, Purple, Pink Scales**: Additional brand color palettes for marketing and promotions
- **Semantic Typography**: Display, Heading, Body, Label, and Code categories with semantic tokens (`text-h1`, `text-body-md`, `text-label-sm`)
- **Typography Font Override**: Inter font family with full semantic scale via Tailwind V4 `@utility`

#### Components (Shadcn)
- **Accordion**: Collapsible content sections with Radix UI (now with smooth expansion animation)
- **Alert**: Informational, success, warning, destructive, and default variants
- **Avatar**: User profile images with fallback initials
- **Badge**: Solid, soft, outline variants across 9 color options (static indicator without hover states to avoid button confusion)
- **Breadcrumb**: Navigation path indicator with auto-generated separators
- **Button**: Variants and sizes (now with micro-interactions: scale up on hover, scale down on press, shadow elevation)
- **Calendar**: Date selection powered by react-day-picker v9
- **Card**: Flexible content containers (now with lift effect on hover)
- **Carousel**: Image/content slider using Embla Carousel
- **Chart**: 10+ Recharts-based visualizations including Radar, Gauge (space-optimized 2:1), Area, Funnel, and Skill Bars
- **Checkbox**: Form control with Radix UI (now with bounce check animation)
- **Command**: Searchable command menu palette (KBar-style)
- **ContextMenu**: Right-click context menus with submenus and keyboard shortcuts
- **DataTable**: Advanced table with sorting, filtering, column visibility
- **DatePicker**: Calendar-based date selection
- **Dialog**: Modal overlays with Radix UI
- **DropdownMenu**: Context menus and button dropdowns
- **Form**: Full integration with react-hook-form and Zod schemas
- **HoverCard**: Preview cards on hover (HoverCard pattern)
- **Input**: Text input fields with label and helper text (now with softer opacity-based focus ring)
- **Label**: Accessible form labels
- **NavigationMenu**: Full navigation system with dropdowns
- **Pagination**: Table/page navigation
- **Popover**: Floating content panels
- **Progress**: Task completion indicator with gradient variant for risk levels
- **RadioGroup**: Exclusive option selection (now with bounce animation)
- **ScrollArea**: Custom styled scrollbars (horizontal and vertical)
- **Select**: Dropdown selection with Radix UI (now with scale-in animation)
- **Separator**: Visual dividers (horizontal and vertical)
- **Sheet**: Slide-in panels (top, bottom, left, right)
- **Skeleton**: Loading state placeholders (now with shimmer gradient animation)
- **Slider**: Range selection controls
- **Switch**: Toggle controls (now with slide transition and thumb shadow)
- **Tabs**: Panel navigation (now with fade-in-up animation on content)
- **Textarea**: Multi-line text input
- **Toast**: Toast notifications with Sonner (now with scale-in entry animation)
- **Toggle**: Binary on/off buttons
- **Tooltip**: Hover information tooltips

#### Blocks (Composite Components)
- **ActivityTimeline**: Vertical event stream with icons, timestamps, and descriptions
- **AdvancedFilter**: Multi-criteria search/filter panel with collapsible sections
- **CreationWizard**: Multi-step form with progress indicator
- **DashboardCharts**: Recharts-based visualization components (Area, Bar, Pie, Line)
- **DashboardMetrics**: KPI card grid with trend indicators
- **DataCard**: Flexible metric display cards
- **DetailDrawer**: Slide-in detail panel
- **EmptyState**: Placeholder for empty lists/tables
- **FileUploader**: Drag-and-drop file upload zone
- **GlobalBanner**: Site-wide announcement banners
- **Kanban**: Drag-and-drop task board with columns and cards
- **LoginForm / RegisterForm**: Pre-built authentication forms
- **MarketingBanner**: Promotional banners in 4 variants (hero, split, gradient, floating)
- **NotificationCenter**: Notification list with unread badges
- **PricingCards**: Pricing table layout
- **RoleManager**: User role/permission management UI
- **ScoreDistribution**: Histogram/chart for score visualization
- **SettingsLayout**: Admin settings page layout
- **Sidebar**: Collapsible sidebar navigation with nested items
- **Stepper**: Horizontal/vertical step indicator
- **Topbar**: Application top bar with actions
- **UserSettings**: User profile and settings interface

#### Theming (White-Label)
- **tokens-manifest.css**: Complete reference of all available CSS tokens for AI agents
- **theme-onebox.css**: Default DS theme reference
- **theme-fintech.css**: Example white-label theme (green palette)
- **theme-ecommerce.css**: Example white-label theme (orange palette)
- **CSS Custom Property Override Pattern**: Theme switching via `[data-theme]` selectors

#### Infrastructure
- **CLAUDE.md**: AI agent instructions and workflow guidelines
- **llms.txt**: Full component documentation for LLM consumption (auto-generated)
- **llm-docs.md**: Markdown version of LLM documentation
- **GettingStarted.mdx**: Developer onboarding guide
- **Introduction.mdx**: Storybook welcome page with download button
- **Colors.mdx**: Color system documentation
- **Typography.mdx**: Typography token documentation
- **Tokens.stories.tsx**: Interactive token playground

#### NPM Distribution
- **Vite Library Build**: Outputs `dist/index.es.js`, `dist/index.umd.js`, `dist/style.css`
- **Tailwind V4 Integration**: Preset exported as `ds-onebox/tailwind-preset`
- **TypeScript Declarations**: Full type definitions in `dist/index.d.ts`
- **Peer Dependencies**: React 18 only

### Fixed
- **tailwind-merge conflict**: Custom typography tokens (`text-label-sm`, `text-body-md`) no longer override button text colors when combined in compound variants
- **Stepper alignment**: Horizontal stepper lines and text labels now properly centered under indicator circles regardless of label length
- **Dark mode colors**: Badge soft variants now correctly use inverted scale values in dark mode
- **Badge typography**: Removed redundant `font-medium` hardcoded class from Badge component (now fully token-driven)

### Changed
- **Button**: Added `success` variant to match Alert component semantics
- **ScrollArea**: Added horizontal scroll support via `orientation` prop
- **Sidebar**: Full desktop-optimized layout with proper flex structure and dark mode
- **ScrollArea**: Adopted as default scrollbar solution across all blocks (Kanban, Command, Sidebar, etc.)

### Dependencies
- React 18.3+
- Tailwind CSS v4.2+
- Radix UI primitives
- Lucide React icons
- Recharts
- date-fns
- react-day-picker v9
- Embla Carousel
- Sonner (toast notifications)

---

## [0.0.1] - 2025-01-01

### Added
- Initial project setup with Storybook
- Basic Shadcn components (Button, Input, Label, Card)
