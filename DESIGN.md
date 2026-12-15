# SYN6 Electronics design system

The storefront for an Indian electronics parts shop, aimed at makers, students and engineers. It should feel **premium and technical**, like a gold-plated contact on a black PCB. Every page follows this file.

The tokens live in [frontend/src/index.css](frontend/src/index.css) (`@theme` block). Code uses the token names (`bg-card`, `text-primary`) and never raw hex values. The exceptions are SVG product drawings, which show real part colours.

> **Where the direction came from:** the owner chose black and gold, plus a bento layout. It was **not** compared with reference sites. If you connect UXKIN, check it against real premium electronics and maker stores.

## Color

Dark mode only. There is no light theme.

| Token | Value | Role |
|---|---|---|
| `bg` | `#0a0907` | Page background; text on gold buttons |
| `bg-2` | `#110f0b` | Wells (recessed panels inside tiles), inputs |
| `card` | `#17140f` | Tiles and cards |
| `card-2` | `#201b13` | Raised surfaces, skeletons, subtle button |
| `line` | `#3a3122` | Borders and dividers (decorative only, never text) |
| `fg` | `#ffffff` | Headings and body text |
| `muted` | `#b3a992` | Secondary text, labels, captions |
| `primary` | `#d4af37` | **Actions**: primary buttons, links, active tab, selected filters, chart bars |
| `primary-600` | `#e6c45a` | Hover state of primary (lighter gold) |
| `accent` | `#f7d774` | Only accent: status LEDs, focus ring, deal and discount badges, hero traces, sparks |
| `success` | `#22c55e` | In stock, paid, delivered, % off |
| `warn` | `#ff8a3d` | Pending payment, low stock, "sample price" notice. Orange, so it never reads as gold |
| `danger` | `#f0525f` | Errors, cancelled, delete |

**Contrast, measured on `card`:**
- `fg` 18.4:1, `muted` 7.9:1, `primary` 8.7:1, `danger` 5.3:1.
- Black text on gold is 9.5:1. On the dark end of the gold gradient it is 6.4:1.
- Every text pair passes AA.

**Rules:**
- Gold means "you can act on this". Don't use it for decoration.
- Use one gold button per view. Secondary actions are outlined.
- Text on gold is always `text-bg` (black), never white.

## Typography

| Family | Role |
|---|---|
| Chakra Petch (600/700) | Headings, prices, nav brand. Squared, technical shapes like PCB silkscreen |
| IBM Plex Sans (400/500/600) | Body, UI, buttons |
| IBM Plex Mono (400) | SKUs, model numbers, pin names, spec values. Only where the text is actual code-like data |

**Scale** (Tailwind steps):

| Use | Size / line height |
|---|---|
| Micro labels | `xs` 12/16 |
| UI and captions | `sm` 14/20 |
| Body copy | `base` 16/24 |
| Lead and tile titles | `lg` 18/28 |
| Section heads | `2xl` 24/32 |
| Page titles | `3xl` 30/36 |
| Large display | `4xl` 36/40 |
| Hero only | `5xl`+ via clamp |

- Headings use −0.01em tracking and 1.1 line height.
- Long-form text (`.prose-syn`) uses 1.75 line height and is capped near 70 characters.
- Known gap: some product descriptions and policy text use `sm`. They should move to `base`.

## Spacing and layout

- Tailwind's 4px scale is the only spacing scale.
- Content width is 1360px (`.container-x`), with 16px side padding (24px from `md` up).
- **Bento grid** (`.bento`): 12 columns with a 12px gap. Tiles span 3, 4, 6, 8 or 12 columns. On mobile everything stacks.
- Tile padding is 20–28px. Sections are 64–96px apart.

## Shape and depth

| Token | Value | Use |
|---|---|---|
| `radius-panel` | 26px | Tiles, hero, header bar |
| `radius-card` | 22px | Cards |
| `radius-inner` | 14px | Wells and images inside tiles (panel radius minus padding, so corners nest) |
| `radius-chip` | 999px | Pills, chips, badges, tabs |

- Mostly flat. Depth comes from the surface steps (`bg` → `card` → `well`), not from shadows.
- Shadows are limited to two places:
  - the gold glow under the primary button (`0 8px 24px -8px` gold at 60%);
  - the sign-in card's deep drop shadow with a gold under-glow.
- **Gloss**: primary buttons have a soft white shine across their top half (`.btn-gloss`). The sign-in card (`.auth-card`) has a gold gradient rim, a curved glass reflection, a highlight that follows the pointer, and inset (sunken) fields. Gloss is used only on these two things.
- The glass blur is used only on the sticky header and drawers.

## Components

- **Button** ([Button.tsx](frontend/src/components/ui/Button.tsx)):
  - `primary`: gold gradient, black semibold text, glow; hover brightens.
  - `outline`: line border; hover turns it and the text accent gold.
  - `ghost` and `subtle` are for quiet actions; `danger` is for destructive ones.
  - Every variant presses to 97% scale and drops to 50% opacity when disabled.
  - Sizes are 36, 44 and 52px high (44px is the default touch size).
- **Focus**: a 2px `accent` outline with a 2px offset on every interactive element.
- **Links**: `primary` text. In long prose they're underlined with a 3px offset.
- **Inputs** (`.field`): `bg-2` fill, `line` border, 12px radius. Focus gives a gold border and a 3px gold ring at 25%. Errors use a `danger` border with `aria-invalid`.
- **Tile** (`.tile`): `card` fill and a `line` border. Linked tiles turn their border gold on hover.
- **Badge** ([misc.tsx](frontend/src/components/ui/misc.tsx)): tones `default`, `accent`, `primary`, `success`, `warn` and `danger`. Each uses a 10–15% tint fill with a 30% border and is always text, never colour alone.
- **Nav**: a single floating rounded bar. The active link has a sliding pill (`layoutId`), and the cart is the one gold icon button.
- **Footer**: tiles on the same grid.

## Motion

- **Signature moment**: the electric spark on every click ([SparkLayer.tsx](frontend/src/components/fx/SparkLayer.tsx)). It is a flash, lightning arcs and gold sparks with gravity. It's bigger on controls and runs only while sparks are alive.
- **Ambient**: the hero signal traces and LED blink.
- **Sign-in scene** ([AuthShell.tsx](frontend/src/pages/auth/AuthShell.tsx)):
  - 12 part illustrations float at different depths: far parts are smaller, blurred and dimmer.
  - They shift with the pointer (parallax), and the card tilts up to 7°.
  - On mobile only the 4 corner parts show.
- **Liquid forms** (sign-in and sign-up, [LiquidField.tsx](frontend/src/components/auth/LiquidField.tsx)):
  - **Fill level:** each field fills with gold liquid as you use it. Empty fields stay dry, a focused field rises about a third, and a filled field is full. On sign-up the password liquid level shows its strength.
  - **Colour:** valid fields turn green with a tick that draws itself; errors turn red.
  - **Wrong password:** the typed dots fall out of the field, it shakes and empties, and focus stays in it so you can type again.
  - **Correct password:** both fields go green, the button becomes "Signed in. Taking you in…", and the page opens your account after 1.1 seconds with no extra click.
  - **No checking while typing:** the password is never sent while you type. Login is rate-limited to 10 tries per 5 minutes, so checking per keystroke would lock people out.
  - **Liquid pool:** a gooey pool around the card turns gold, red or green to match the form's state.
- **Response**: tab pill slide, drawer open, add-to-cart confirm.
- Nothing fades in on scroll.
- Everything is disabled under `prefers-reduced-motion`.

## Imagery and icons

- **Icons**: lucide-react only, default 2px stroke, sized 16–20px. No emoji.
- **Product images**, in this order:
  1. The store's own photo (uploaded in Admin → Products).
  2. A Wikimedia Commons photo, captioned "Representative photo" and credited on `/credits`.
  3. The SVG illustration (`ProductArt`), captioned as an illustration.
- Never use AI-generated product photos.
- Photos sit inside wells with `object-cover` and use the `radius-inner` radius.
- **Data**: charts use a single `primary` series. Never use dual axes.
