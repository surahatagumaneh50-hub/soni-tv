# Add a "Modern" design users can pick in Settings

## What users get
- Settings gets a new **Design** option with two picture cards: **Classic** (today's look) and **Modern**.
- Tapping one switches the whole app instantly. The choice is remembered on that phone/computer.
- Works together with the existing Dark mode switch (Modern has both a dark and light version).
- Default stays **Classic**, so nobody's app changes unless they choose.

## What "Modern" looks like
- Clean and calm: softer near-black (or off-white in light mode) background, fewer glows and gradients.
- One sky-blue accent, pink used only for small highlights like the LIVE badge.
- Modern rounded font, more spacing, larger rounded corners, flat cards with thin borders and gentle shadows.
- Cleaner bottom navigation (frosted bar) and simpler headers.
- Same pages, same buttons, same features — only the look changes.

## Technical details
- Extend `useTheme` with `design: "classic" | "modern"` stored in localStorage (`sonitv-design`), toggling a `design-modern` class on `<html>`.
- In `index.css`, add `.design-modern` and `.design-modern.light` blocks overriding the semantic tokens (background, card, primary, accent, border, radius, shadows, gradients) plus a font-family override; load the font in `index.html`.
- Small token-based tweaks for BottomNav/header (blur + border) scoped under `.design-modern`.
- Settings page: new "Design" section with two preview cards and a toast on change.
- Admin pages inherit the chosen design automatically.
