# SECTOR 416 COMMAND — Architecture & Technical Reference

## Project Overview

**Sector 416 Command** is a desktop-first interactive web application for exploring Toronto startups that are actively hiring. It is styled as a futuristic tactical HUD ("heads-up display") interface, similar to military command software. The user can view a geographic overview of Toronto, zoom into regions, filter companies by hiring category, and inspect individual company profiles.

**Current status:** Phase 1 MVP with mock data - no backend, no auth, no database.

## Recent Cleanup (2026-03-29)

- RegionScreen selection lifecycle was simplified:
  - Selection is now cleared only when it falls out of the filtered list.
  - Unmount cleanup is handled in a dedicated effect.
- InteractiveMap bounds logic now merges region bounds with startup coordinates so markers remain reachable.
- MapMarkerLayer now properly unmounts popup React roots when popups close (prevents hidden root leaks).
- Sidebar category counts are precomputed via useMemo and clearFilters is read directly from the store selector.
- App routes are now lazy-loaded with React Suspense to split Overview and Region bundles.
- RegionMap overview loading was simplified and made lighter:
  - Removed the toronto-secondary-roads.geojson layer from rendering.
  - Added module-level GeoJSON caching to avoid re-fetch/re-parse when returning to overview.
- Removed unused helper companiesByRegion from src/data/companies.ts.

---

## Tech Stack
| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| UI Framework | React | 19.2.4 | Component rendering |
| Language | TypeScript | 6.0.2 | Type safety |
| Build Tool | Vite | 6.4.1 | Bundling, dev server, HMR |
| Routing | React Router DOM | 7.13.2 | Client-side navigation |
| State | Zustand | 5.0.12 | Global app state |
| Geo Projections | D3-Geo | 3.1.1 | SVG map rendering |
| Map Tiles | MapLibre GL | 5.21.1 | Interactive tile-based map |
| CSS | Tailwind CSS | 3.4.19 | Utility-first styling |
| CSS Processing | PostCSS + Autoprefixer | — | Vendor prefixes |
| Testing | Playwright | 1.58.2 | (installed, no tests yet) |

**Module system:** ES Modules (`"type": "module"` in package.json)

**Fonts:** JetBrains Mono (monospace UI), Inter (sans-serif) — loaded from Google Fonts

---

## Project Structure

```
src/
├── app/
│   └── App.tsx                     # Root component, Router setup, route definitions
├── components/
│   ├── AppShell.tsx                # Full-page layout: TopNav + Sidebar + main content
│   ├── TopNav.tsx                  # Fixed header bar with logo and region breadcrumb
│   └── StatusFooter.tsx            # (present but minimal) bottom status bar
├── constants/
│   └── industryColors.ts           # Map of industry name → hex color
├── data/
│   ├── companies.ts                # 12 mock startup companies with roles
│   └── regions.ts                  # 5 Toronto region configs (coords, zoom, bounds)
├── features/
│   ├── overview/
│   │   ├── OverviewScreen.tsx      # Landing page — renders RegionMap + StatsPanel
│   │   ├── RegionMap.tsx           # SVG interactive map with D3-Geo + pan/zoom
│   │   └── StatsPanel.tsx          # Bottom-right HUD: total hiring stats
│   ├── region/
│   │   ├── RegionScreen.tsx        # Region detail page — hosts map + stats
│   │   └── RegionStats.tsx         # Bottom-left HUD: region entity + role counts
│   ├── sidebar/
│   │   ├── Sidebar.tsx             # Left panel shell; adapts between overview/region views
│   │   ├── FilterList.tsx          # Category filter toggle buttons with counts
│   │   └── SidebarStartupList.tsx  # Company list for active region, filtered
│   ├── company/
│   │   └── CompanyDetailPanel.tsx  # Right panel: company profile, roles, CTA
│   └── map/
│       ├── InteractiveMap.tsx      # MapLibre GL map initialization + config
│       ├── MapMarkerLayer.tsx      # SVG diamond markers rendered on map
│       ├── MapPopup.tsx            # Hover popup shown over a marker
│       └── useFilteredCompanies.ts # useMemo hook: filter companies by active categories
├── store/
│   └── useAppStore.ts              # Zustand store: filters, selected company
├── types/
│   └── index.ts                    # All TypeScript interfaces and union types
├── utils/
│   └── format.ts                   # formatRegionLabel (kebab-case → Title Case)
├── styles/
│   └── index.css                   # Global CSS, animations, HUD theme, scrollbar
├── main.tsx                        # ReactDOM.createRoot entry point
└── vite-env.d.ts                  # Vite client type declarations

public/
└── geo/
    ├── toronto-neighbourhoods-simplified.geojson  # 158KB — neighbourhood outlines
    ├── toronto-major-roads.geojson                # 6.7MB — primary road network
    ├── toronto-secondary-roads.geojson            # 19MB  - legacy file, not used in overview render
    └── toronto_product_zones.geojson              # 4.8KB — 5 startup zone polygons
```

---

## Routes

| Path | Component | Description |
|------|-----------|-------------|
| `/` | `OverviewScreen` | Landing — SVG Toronto map, region selector |
| `/region/:regionId` | `RegionScreen` | Region detail — MapLibre map, company list, filters |

`regionId` is one of: `downtown`, `midtown`, `west-end`, `east-end`, `toronto-islands`

---

## Data Flow

```
companies.ts (mock data)
       │
       ▼
useFilteredCompanies (hook)
    applies activeFilters from Zustand store
       │
       ├──► SidebarStartupList (left panel list)
       └──► MapMarkerLayer (dots on map)
                   │
                   ▼ click
            useAppStore.selectStartup()
                   │
                   ▼
            CompanyDetailPanel (right panel)
```

```
FilterList
    │ toggle click
    ▼
useAppStore.toggleFilter()
    │ triggers re-render via Zustand subscription
    ▼
useFilteredCompanies re-memos
    │
    ▼
SidebarStartupList + MapMarkerLayer update
```

---

## State Management (Zustand)

File: `src/store/useAppStore.ts`

```typescript
interface AppStore {
  activeFilters: HiringCategory[]   // currently selected filter categories
  selectedStartup: Company | null   // company shown in detail panel

  toggleFilter(category: HiringCategory): void
  selectStartup(startup: Company | null): void
  clearFilters(): void
}
```

- No persistence (resets on page refresh)
- No async — all data is static
- Minimal: no reducers, no slices, no devtools required
- Components consume selectors directly: `useAppStore(s => s.selectedStartup)`

---

## Type System

File: `src/types/index.ts`

```typescript
type HiringCategory =
  | 'Engineering' | 'Product' | 'Design' | 'AI/ML' | 'Sales'
  | 'Data' | 'Security' | 'Operations' | 'Marketing'

type Region =
  | 'downtown' | 'midtown' | 'west-end' | 'east-end' | 'toronto-islands'

interface RegionConfig {
  id: Region
  label: string
  description: string
  center: [lng, lat]
  zoom: number
  bounds?: [[sw_lng, sw_lat], [ne_lng, ne_lat]]
  bearing?: number
  pitch?: number
}

interface Company {
  id: string
  name: string
  regionId: Region
  industry: string
  hiringCategories: HiringCategory[]
  openRoles: OpenRole[]
  openRolesCount: number       // auto-calculated from openRoles.length
  shortSummary: string
  lat: number
  lng: number
  locationLabel: string
  mapsUrl?: string
  sourceUrls: string[]
  lastCheckedAt: string        // ISO date string
}

interface OpenRole {
  title: string
  category: HiringCategory
  locationType?: 'Remote' | 'Hybrid' | 'Onsite'
  url?: string
}
```

---

## The Two Maps Explained

The app uses two completely different mapping technologies for two different screens.

### 1. Overview Map — SVG + D3-Geo (`RegionMap.tsx`)

**Where:** `/` overview screen

**Approach:** A custom SVG element (780×520 viewBox) that renders GeoJSON data as SVG paths using D3's `geoMercator` projection. No external map tile service.

**Why this approach:**
- Full visual control (the HUD aesthetic requires custom layer ordering and effects)
- No tile loading latency on the overview — it's a stylized selector, not a navigation tool
- Enables SVG-native effects: `feGaussianBlur` filters, animated `<clipPath>` scans, counter-scaling labels

**GeoJSON layers rendered (bottom to top):**
1. Neighbourhood outlines - defines the land mass shape
2. Major roads - brighter primary network
3. Harbour water cutout - background color painted over water areas
4. Mainland border mesh - deduplicated shared edges (prevents double-brightness on zone borders)
5. Zone overlays - interactive hit targets with hover glow, region labels, pulsing dots
6. Toronto Islands - rendered in a separate transform group with a soft blur mask to visually separate them from the mainland

**Projection config:**
- `geoMercator` with `-16.3°` longitude rotation to tilt Toronto regions into a more horizontal layout
- `fitExtent` auto-scales to fill the SVG viewport
- `geoPath` converts GeoJSON features to SVG `d` strings

**Pan/zoom implementation:**
- State: `zoom` (1.05–6x) and `translate` (x, y) stored in `useRef` (not useState) to avoid React batching overhead during drag
- Mouse wheel: updates zoom around cursor position (cursor-centric scaling)
- Drag: updates translate, clamped to prevent empty space
- Both use `requestAnimationFrame` + direct `setAttribute('transform', ...)` on the SVG group for 60fps without React re-renders
- Smooth CSS `transition` applied only for button-triggered zoom, removed during wheel/drag for instant response
- Labels and dots use counter-scaling (`scale(1/zoom)`) to maintain constant screen size as user zooms in

**Special effects:**
- Scan line sweep: an animated `<clipPath>` that moves a rectangle across the land geometry, revealing a cyan stroke
- Region pulse dots: CSS `region-pulse` animation (3s opacity cycle)
- Border glow: `feGaussianBlur` SVG filter on zone borders
- Island fill mask: soft blur applied to the island group for visual separation

---

### 2. Region Map — MapLibre GL (`InteractiveMap.tsx`)

**Where:** `/region/:regionId` detail screen

**Approach:** Full MapLibre GL vector tile map with OpenFreeMap Positron as the basemap.

**Why this approach:**
- Region view needs real navigable geography (street labels, building context)
- MapLibre handles tile streaming, WebGL rendering, and marker placement
- Built-in navigation controls, smooth camera transitions

**Dark theme:** The MapLibre canvas element is inverted and hue-rotated via CSS (`filter: invert(1) hue-rotate(180deg)`) to achieve the dark HUD look without a custom dark tile style.

**Per-region config** (from `regions.ts`):
- `center`, `zoom`, `bearing` (-16° to match overview tilt), `pitch`, `bounds`
- Camera transitions use 1200ms ease on region change

**Markers (`MapMarkerLayer.tsx`):**
- Implemented as **custom HTML elements** containing SVG diamond shapes
- Each marker is a `MapLibre Marker` with a React-rendered SVG
- Diamond shape: 20×20px unselected, 28×28px selected (filled with pulsing ring)
- Color: from `INDUSTRY_COLORS` constant based on company industry
- Hover → `MapPopup` (React component rendered into MapLibre popup container)
- Click → `useAppStore.selectStartup(company)` → `CompanyDetailPanel` opens

---

## Component Responsibilities

### `AppShell.tsx`
Renders the persistent shell: `TopNav` (top) + `Sidebar` (left, fixed 224px) + the routed page content. The shell is always mounted; only the center content changes per route.

### `Sidebar.tsx`
Adapts its content based on current route:
- **Overview route:** Shows filters only + "CLEAR FILTERS" button
- **Region route:** Shows filters + `SidebarStartupList` for region companies + "HIRING OVERVIEW" back button

### `FilterList.tsx`
Renders 9 category buttons (Engineering, Product, Design, AI/ML, Sales, Data, Security, Operations, Marketing). Each button shows a custom symbol + count of companies in that category. Clicking toggles the filter in Zustand store. Active filters display with cyan highlight.

### `CompanyDetailPanel.tsx`
Right-side drawer (320px fixed width) that appears when a company is selected. Contains:
1. Header: name, industry badge, close (×) button
2. Stats grid: sector / open roles count / location
3. About: short summary
4. Hiring In: category badge list
5. Open Roles: role cards with title, category, location type
6. CTA: "VIEW ALL JOBS" link
7. Updated timestamp

### `useFilteredCompanies.ts`
```typescript
function useFilteredCompanies(regionId: Region): Company[]
```
Returns companies in the given region filtered by `activeFilters` from the store. Uses `useMemo` — re-runs only when `activeFilters` or `regionId` changes.

---

## Mock Data

### Companies (`src/data/companies.ts`)

12 startups, spread across 5 regions, 32 total open roles:

| Company | Region | Industry | Roles |
|---------|--------|----------|-------|
| Aether AI | Downtown | Healthcare Tech | 3 |
| Synapse Lab | Downtown | Fintech | 2 |
| NorthBeam Analytics | Midtown | Marketing Tech | 3 |
| Vaultik | Downtown | Cybersecurity | 2 |
| GreenLine Logistics | East End | Supply Chain | 2 |
| Cortex Robotics | Midtown | Robotics | 3 |
| PixelShift | Downtown | Creative Tech | 2 |
| FinHub | West End | Fintech | 3 |
| MediSync | Midtown | Healthcare Tech | 2 |
| UrbanFlow | Midtown | PropTech | 2 |
| Formatic | West End | Manufacturing Tech | 2 |
| ClearScope Security | West End | Cybersecurity | 3 |

### Regions (`src/data/regions.ts`)

5 regions, each with MapLibre camera config:

| Region | Label | Center Area |
|--------|-------|-------------|
| `downtown` | Downtown | King West / Financial District |
| `midtown` | Midtown | Yonge & Eglinton |
| `west-end` | West End | Liberty Village / King West corridor |
| `east-end` | East End | Leslieville / Riverside |
| `toronto-islands` | Toronto Islands | Island ferry terminal area |

---

## Styling System

### Tailwind Custom Colors

Defined in `tailwind.config.js`:

```
navy-800:  #111827    — primary dark background
navy-900:  #0a0f1a    — darker panel background
navy-950:  #060a12    — deepest background

hud-cyan:  #00e5ff    — primary accent, borders, highlights
hud-teal:  #00bcd4    — secondary accent
hud-dim:   #0a3d4a    — muted cyan background
hud-glow:  rgba(0,229,255,0.15)   — subtle glow fill
hud-border: rgba(0,229,255,0.25)  — standard border
hud-border-bright: rgba(0,229,255,0.50)  — active/hover border

panel-bg:  rgba(6,10,18,0.85)     — panel backdrop
panel-surface: rgba(17,24,39,0.60)

status-active: #00e676  — green "live" indicator
```

### Key CSS Animations (`src/styles/index.css`)

| Class | Effect | Duration |
|-------|--------|---------|
| `.scanlines` | Horizontal scan line overlay | Static (CSS bg-image) |
| `.grid-overlay` | Faint 60×60px grid | Static |
| `.hud-pulse` | Opacity 1 → 0.5 → 1 | 2s ease-in-out infinite |
| `.region-pulse` | Opacity 0.8 → 0.4 → 0.8 | 3s ease-in-out infinite |
| `.marker-ping` | Expanding ring (opacity + scale) | 2s ease-out infinite |
| `.map-popup-hud` | Fade + translate-Y entrance | 200ms ease-out |
| `.coord-tick` | Blinking cursor on coordinates | 1s step-start infinite |
| `.text-glow` | Text shadow with cyan bloom | Static |
| `.hud-border` | Box shadow glow + border | Static |

---

## Performance Approach

### SVG Map Pan/Zoom
The overview map bypasses React state for drag/wheel events. Zoom and translate are stored in `useRef` and applied directly via `svgGroupRef.current.setAttribute('transform', ...)` inside a `requestAnimationFrame` callback. This means the DOM updates at 60fps without triggering React reconciliation. React state is only updated at gesture end (for clamping logic).

### GeoJSON Loading
Three GeoJSON files are fetched for the overview map (neighbourhoods, major roads, product zones). Results are cached at module scope, so returning to overview does not refetch/reparse. The legacy 19MB secondary-roads file is no longer part of the render path.

### Filter Memoization
`useFilteredCompanies` uses `useMemo` to cache the filtered array. Since the dataset is 12 companies, this is precautionary but sets up a scalable pattern.

### MapLibre Markers
`MapMarkerLayer` currently recreates all markers when `startups` or `selectedStartup` changes. The marker elements are cheap SVG strings, so this is fine at 12 items. At scale this would need diffing/reuse.

---

## Thought Process & Design Decisions

### Why SVG for overview, MapLibre for detail?

The overview screen is a **selector**, not a navigation tool. The user needs to click a zone, not explore the city. SVG gives total control over the visual: layer ordering, custom filters, CSS animations, and performance at fixed zoom levels. MapLibre's overhead (WebGL context, tile loading) is unnecessary here.

The region screen is a **navigation tool**. Users need real street context to understand where companies are. MapLibre's WebGL renderer handles this efficiently with smooth panning and proper geographic rendering.

### Why Zustand over Redux?

The app state is minimal: one array (active filters) and one nullable object (selected company). Redux's reducer/action overhead would be boilerplate with no benefit here. Zustand's direct mutation pattern (`set(state => ...)`) is simpler and produces the same result.

### Why feature-driven folder structure?

Each feature directory (`overview/`, `region/`, `sidebar/`, `company/`, `map/`) contains all components and hooks for that feature. This makes it easy to find related code and delete a feature without hunting across multiple directories. Shared code (types, store, utils, constants) lives at the top level.

### Why mock data in TypeScript files instead of JSON?

The `company()` builder function auto-calculates `openRolesCount` from the `openRoles` array length. This prevents data inconsistencies during development. The TypeScript interfaces enforce shape at compile time. Moving to a database later is straightforward: replace the import with an API call.

### Why counter-scale labels during zoom?

In the SVG overview map, as the user zooms in, the region labels and dots would grow proportionally. Counter-scaling keeps them at a constant pixel size, which is the expected UX behavior for map labels (they stay readable at any zoom level).

---

## What's Missing (Phase 2 Work)

| Feature | Status | Notes |
|---------|--------|-------|
| Real company data | Not started | Needs scraping / API integration |
| Backend API | Not started | No server exists |
| Database | Not started | No schema defined |
| Authentication | Not started | App is fully public |
| Search | Not started | Only category filter exists |
| Mobile layout | Not started | Desktop-first only |
| Tests | Not started | Playwright installed, no test files |
| Environment config | Not started | No .env files |
| Production GeoJSON | Not started | Product zones manually defined |
| Pagination | Not started | 12 companies listed without pagination |

---

## Build & Development

```bash
npm install         # install dependencies
npm run dev         # start Vite dev server (localhost:5173)
npm run build       # TypeScript compile + Vite bundle → dist/
npm run preview     # serve dist/ locally to preview build
```

Output: `dist/` — static files deployable to any CDN/static host. No server-side requirements.

---

## Key Files Quick Reference

| File | What to look at |
|------|----------------|
| `src/features/overview/RegionMap.tsx` | Pan/zoom logic, D3-Geo projection, SVG layer system |
| `src/features/map/InteractiveMap.tsx` | MapLibre initialization, dark theme filter, camera config |
| `src/features/map/MapMarkerLayer.tsx` | Custom SVG markers, hover/click wiring |
| `src/store/useAppStore.ts` | Full state definition |
| `src/types/index.ts` | All TypeScript interfaces |
| `src/data/companies.ts` | All mock company data |
| `src/data/regions.ts` | All region configs with MapLibre camera params |
| `tailwind.config.js` | Full HUD color palette |
| `src/styles/index.css` | All custom animations and global theme |






