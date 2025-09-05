# Design Principles (Apple‑inspired)

## Core Tenets
- **Clarity**: content‑first, legible typography, generous whitespace.
- **Deference**: UI recedes; imagery and data shine. Subtle chrome, quiet colors.
- **Depth**: layered hierarchy, motion that reinforces spatial awareness.

## Visual System
- **Type**: SF‑like stack `ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto`.
- **Grid**: 8px spacing system (`2,4,8,12,16,24,32,48`).
- **Color**: neutral background; brand accent for primary actions; high contrast.
- **Elevation**: soft shadows on interactive cards; strong focus ring for accessibility.
- **Motion**: 150–250ms ease animations; use Framer Motion for page/card transitions.

## Interaction
- **Clickable Cards**: Whole card is tappable; cursor:pointer; hover lift; active depress.
- **Large Targets**: min 44x44pt touch area.
- **Progressive Disclosure**: show essentials; expand for details.
- **Empty States**: teach users what to do; include primary CTA.
- **Skeletons & Optimistic UI**: keep flows snappy; confirm with toasts.

## Navigation
- **Global sidebar** with key areas: Dashboard, Talent, Lightboxes, Campaigns, Bookings, Billing, Settings.
- **Breadcrumbs** show context; back gesture friendly.
- **Deep‑linkable**: every card navigates to atom pages (`/talent/{id}` etc.).

## Accessibility
- WCAG 2.1 AA. Keyboard trap free. Visible focus. ARIA where necessary only.
