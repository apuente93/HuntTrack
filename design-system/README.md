# HuntTrack Design System

HuntTrack is a local job-search workspace. The visual direction is graphite, paper, and lime with a restrained target icon, Geist for interface text, and Geist Mono for dates, counts, and system labels.

- `tokens.css` defines palette primitives and semantic tokens for surfaces, text, borders, states, geometry, and motion.
- `app/globals.css` exposes semantic Tailwind utilities such as `bg-surface`, `text-muted`, and `border-line`. Existing slate classes remain compatible during migration.
- `components/ui` contains shared button, card, badge, and input primitives. `components/workspace` contains the shell, palette, page headings, and panels.
- The theme defaults to dark. Settings and the command palette offer dark, light, and system settings stored in the current browser.
- Use accent for selection or a primary action, warning for missing or time-sensitive information, and critical only for an explicitly negative state. Always pair color with a text label.
- Prefer recorded timestamps and counts. Distinguish unknown, not recorded, and zero; none means the others.
- When capturing screenshots for documentation, use an isolated database with synthetic data. Do not publish personal application rows or résumé PDFs.
