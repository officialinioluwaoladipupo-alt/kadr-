# Kadr — design system

Extracted from five reference images supplied by the owner. Values printed in the images are exact. Background and glow values are estimates until a pixel sampler confirms them.

## 1. Character

Dark, calm, close to black. Content sits on a soft glow. Type is large, light and quiet. Edges are round; there are no hard shadows. One line of a headline is white, the next is grey — that is the signature.

## 2. Colour

| Token | Value | Use | Confidence |
|---|---|---|---|
| `--bg` | `#050505` | Page | high |
| `--surface` | `#0D0D0D` | Cards | medium |
| `--surface-2` | `#161616` | Chips, raised cards | medium |
| `--border` | `rgba(255,255,255,0.10)` | Edges | high |
| `--glass` | `rgba(255,255,255,0.07)` | Blur panels | medium |
| `--text` | `#FFFFFF` | Headings | exact |
| `--text-muted` | `#B4B4B4` | Second line, body | exact |
| `--text-faint` | `#71717A` | Handles, timestamps | medium |
| `--accent` | `#FF7DBD` | Likes, focus | exact |
| `--accent-2` | `#B8C270` | Active nav, secondary | exact |
| `--glow-green` | `#4C5B3A` | Background glow | low |
| `--glow-blue` | `#6E8AA8` | Background glow | low |
| `--glow-red` | `#B33A22` | Background glow | low |
| `--glow-teal` | `#1E3C3E` | Background glow | low |

Rules:
- Glows are blurred radial gradients at 10–25% opacity. Never a flat colour field.
- Pink marks an action the user took: a like, a save. It is not decoration.
- White is the only heading colour. Grey is the second tone, never a third.

## 3. Type

Typeface: **Onest** (Google Fonts), weights 400, 500, 600. Fallback: system sans.

| Token | Size | Line | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `display` | 72 | 76 | 400 | −0.02em | Hero, one per page |
| `h1` | 40 | 44 | 400 | −0.02em | Page title |
| `h2` | 28 | 34 | 500 | −0.01em | Section |
| `h3` | 20 | 26 | 500 | 0 | Card title |
| `body` | 15 | 24 | 400 | 0 | Running text |
| `body-sm` | 13 | 20 | 400 | 0 | Card body |
| `label` | 11 | 14 | 500 | +0.06em | Meta labels |
| `ui` | 15 | 20 | 500 | 0 | Buttons, tabs |

Rules:
- Two-tone heading: first line `--text`, following lines `--text-muted`.
- No bold beyond 600.
- Never centre body text. Centre only the hero.
- Numbers in card corners: 12% white, same weight 400.

## 4. Shape

| Token | Value | Use |
|---|---|---|
| `r-pill` | 999 px | Buttons, chips, nav |
| `r-card` | 32 px | Large cards |
| `r-media` | 20 px | Images |
| `r-chip` | 12 px | Small tags |
| `r-sheet` | 24 px | Bottom sheets |

No drop shadows. Depth comes from the border and the glow.

## 5. Space

4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96.

| Token | Value |
|---|---|
| `gutter-mobile` | 20 |
| `gutter-desktop` | 24 |
| `card-gap` | 24 |
| `stack-sm` | 8 |
| `stack-md` | 16 |
| `stack-lg` | 32 |
| `section` | 64 |

## 6. Components

### Glass panel
Fill `--glass`, `backdrop-filter: blur(20px)`, 1 px `--border`, `--r-pill` or `--r-card`.

### Pill button
Height 36–40, padding 0 16, radius `--r-pill`, border `--border`, text `--ui`.
Primary variant: white fill, black text. Secondary: glass fill.

### Numbered card
Radius 32, fill `rgba(255,255,255,0.04)`, border `--border`, padding 24.
Top-left numeral, 56 px, 12% white. Bottom: `h3` title, then `body-sm` in `--text-muted`.

### Media card
Image 4:5, radius `--r-media`. Caption 8 px below, `body` size. Page dots for multi-image, 6 px, active white, idle 30% white.

### Update card
Author row (avatar 32, name `ui`, handle `body-sm` in `--text-faint`), media, caption two lines, action row.

### Stat pill
Border 1 px, radius pill, height 28, icon 16 in a circle, count `body-sm`. Liked state: pink icon and pink text.

### Follow button
Glass pill, height 32, label "Follow". Following state: no fill, muted text.

### Bottom nav
Floating pill, height 64, radius pill, glass fill, 4 round buttons of 40. Active item: pill with `rgba(184,194,112,0.28)` and a label. Safe-area padding at the bottom.

### Avatar
Circle, sizes 24 / 32 / 48 / 64. 1 px border `rgba(255,255,255,0.18)`. Placeholder: initials on `--surface-2`.

### Critique row
Avatar 32, name, lens pill (12 px text, `--r-chip`), body, then Reply and time. Nested reply: 40 px indent, one level only.

### Lens pill colours
| Lens | Tint |
|---|---|
| Concept | `rgba(184,194,112,0.20)` |
| Spatial Flow | `rgba(110,138,168,0.20)` |
| Massing | `rgba(255,125,189,0.18)` |
| Climate & Site | `rgba(76,91,58,0.25)` |
| Tectonics | `rgba(179,58,34,0.20)` |
| Praise | `rgba(255,255,255,0.10)` |

## 7. Background glow

One radial gradient behind the hero or the top card:

```css
background:
  radial-gradient(60% 50% at 20% 10%, rgba(76,91,58,0.55), transparent 70%),
  radial-gradient(50% 45% at 85% 30%, rgba(110,138,168,0.35), transparent 70%),
  #050505;
filter: blur(0);
```

Keep glow under content. Never under text smaller than 20 px.

## 8. Motion

Not in the source images. Proposed, keep it short:
- Duration 150 ms for taps, 240 ms for sheets.
- Ease `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- No parallax. No bounce.
- Respect `prefers-reduced-motion`.

## 9. Accessibility

- Body text on `--bg` is above 7:1. `--text-faint` is about 4.6:1: use it only for meta text of 13 px or more.
- Pink on black is about 6.5:1: safe for text.
- Focus ring: 2 px `--accent`, offset 2 px.
- Tap targets at least 44 px.
- Images need alt text from the caption or the Medium tag.

## 10. Not extracted

Icon set (use Lucide, which ships with shadcn/ui), illustrations, empty-state art, email templates, and exact glow stops. Confirm with a pixel sampler before build.
