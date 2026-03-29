# Sector 416 Command — Toronto Startup Hiring Map

A desktop-first React + TypeScript web app for exploring Toronto startups that are hiring, styled as a futuristic tactical HUD interface.

## Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 3
- React Router 7
- Zustand 5

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Project Structure

```
src/
  app/           — App root and routing
  components/    — Shell components (TopNav, StatusFooter, AppShell)
  features/
    overview/    — Overview screen with abstract region map
    region/      — Region detail screen with tactical map and markers
    sidebar/     — Mission log sidebar with filters and startup list
    company/     — Right-side company detail panel
  data/          — Mock startup and region data
  store/         — Zustand state management
  types/         — TypeScript type definitions
  styles/        — Global CSS and Tailwind config
```

## Routes

- `/` — Overview sector selection screen
- `/region/:regionId` — Zoomed region view with startup markers

## Current State (Phase 1)

- App shell with top nav, sidebar, map viewport, detail panel, and status bar
- Overview screen with clickable Toronto region boxes
- Region screen with tactical placeholder map and startup markers
- Company detail panel with profile, hiring categories, and open roles
- Category filters in sidebar (Engineering, Product, Design, AI/ML, Sales, Data, Security, Operations, Marketing)
- 12 fictional startups with typed mock data
- Dark navy / cyan HUD aesthetic matching the design references
