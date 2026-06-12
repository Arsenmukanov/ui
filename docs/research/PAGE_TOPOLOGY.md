# Raycast.com — Page Topology

Target: https://www.raycast.com (homepage). Dark theme. Page height ~15626px @1440.

Global:
- Background `rgb(7,8,10)`, text white. Font: **Inter** (body+headings), **Geist Mono** / mono for code/labels.
- Sticky floating navbar (rounded pill, blurred, semi-transparent) overlays all sections.
- Recurring motif: diagonal red gradient "streaks" behind hero and as section accents.

Sections (top → bottom), with interaction model:
1. **Navbar** (`Navbar_container`) — sticky/floating. Logo + links (Store, Pro, AI, iOS, Windows, Teams, Developers, Blog, Pricing) + Log in + Download. static.
2. **Hero** (`page_hero`) — title "Your shortcut to everything.", subtitle, Download for Mac / Windows buttons, version line, "Try the new Raycast" pill. Red diagonal streaks bg. static.
3. **Shortcuts / Clipboard** (`page_sectionContainer` #0) — "Take shortcuts, not detours." Large Raycast clipboard-history window mockup on a featureBackground image. static (subtitle below).
4. **GetYourTimeBack** — "It's not about saving time." text left + faded keyboard/feature-card grid right + Download button. static.
5. **ExtensionHighlight** — "There's an extension for that." Tabs (Productivity/Engineering/Design/Writing) + horizontally scrollable extension cards (Linear, Google Translate, Spotify, Arc...). click-driven tabs + carousel.
6. **AI** (`page_sectionContainer` #1) — "Your Mac just got smarter." AI window mockup over isolatedCube glow + 3 feature columns + "More about AI". static.
7. **Professionals** (`page_sectionContainer` #2) — "Built for professionals like you." testimonial avatars carousel + favorite feature/extension + big quote. carousel (auto/scroll).
8. **Automate** (`page_sectionContainer` #3) — "Don't repeat yourself." Snippets card (blue glass bg) + Quicklinks card + Hotkeys/Aliases card. static.
9. **WhatElse** (`page_sectionContainer` #4) — "What else can Raycast do?" big wrapping paragraph left + rotating FeatureWall product image right (Raycast Notes etc). time/scroll.
10. **Community** (`CommunitySection`) — "Stay in the loop." Slack + X/Twitter cards + YouTube video carousel + YouTube CTA. carousel.
11. **API** (`page_sectionContainer` #5) — "Build the perfect tools." isometric blue illustrations with labels (React to macOS, Built-in UI, Batteries included, Publish to the Store) + Read the docs / Get started. static/scroll.
12. **CommandYourTime** — large dim keyboard + "Take the short way." + Download buttons. static.
13. **Footer** (`Footer_container`) — 6 link columns + newsletter subscribe + isolatedCube glow bg.
