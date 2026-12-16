# DESIGN.md

Two independent pieces of work. Two coders can build them at the same time.

| | Part 1: Goal Diggers room | Part 2: Field record one-pager |
|---|---|---|
| New files | `app/views/rooms/_goal-diggers.html.erb`, `app/assets/stylesheets/exhibition/rooms/goal-diggers.css`, `app/javascript/exhibition/rooms/goal-diggers.js`, `app/assets/images/rooms/goal-diggers.jpg`, `app/assets/images/og/goal-diggers.jpg`, recordings and posters in `app/assets/images/rooms/goal-diggers/` | `app/views/layouts/field_record.html.erb`, `app/views/pages/field_record.html.erb`, `app/assets/stylesheets/exhibition/field_record.css`, `app/javascript/field_record.js`, `app/assets/images/field-record/portrait.jpg`, `app/assets/images/og/field-record.jpg` |
| Edited files | `config/content/portfolio.yml` (one `projects:` entry), `app/assets/stylesheets/application.tailwind.css` (hero windows), `app/assets/images/og/home.jpg` | `config/routes.rb`, `app/controllers/pages_controller.rb`, `app/views/pages/sitemap.xml.erb`, `app/views/shared/_practice.html.erb`, `app/views/pages/resume.html.erb`, `test/controllers/pages_controller_test.rb` |
| **Both** | `app/views/layouts/application.html.erb`: the product-name font link (line 25) | `app/views/layouts/application.html.erb`: the menu list (lines 96 to 102) |

`application.html.erb` is the only shared file. The two edits are on different lines.
The stylesheet for Part 2 sits under `stylesheets/exhibition/` because `app/assets/config/manifest.js` already links that tree.

House rules for both: no em dashes in new copy, no hype words, nothing under 13 px that we add ourselves, and no claim that is not written here. Negative amounts are typed with a hyphen in this file; render them with a true minus sign (−, U+2212).

---

# Goal Diggers room

Simplified by the owner on 15 December 2026: show the real game in recordings, celebrate the prize, make the link obvious. No port of the game's engine, no specimens, no diagrams. The page should stay small.

## 1. Idea

**In five seconds a stranger understands:** it is a real game, it won first place worldwide, and there is a link to play it.

**The one thing they remember:** a robot from the game drives in and delivers first place as a parcel.

The room wears the game's own look: warm paper, Instrument Serif, colour kept for robots, parcels and money.

### Facts to use, and their limits
- Supabase Builder Day, 10 December 2026. 14 cities, 90 minutes each, built from scratch.
- 1st of 51 in Austin. 1st of 42 in the global final, picked by the Supabase team, announced 11 December.
- Daily forecasts, Clean City and the current score filing came later, 11 to 14 December. Never imply they were in the winning build.
- Links: game `https://goaldiggers.fun`, announcement `https://x.com/supabase/status/2131464203022073925`, source `https://github.com/devSebb/bad_incentives`.

## 2. Tokens

Set on `#goal-diggers`. Prefix every class with `gd-` and every keyframe with `goal-diggers-`.

```css
#goal-diggers{color-scheme:light;
  --b:#F7F6F2;--t:#17171B;--m:#60605E;--l:#D7D5CC;--xa:#6546C0;
  --card:#FBFAF7;--sunk:#ECEAE4;
  --credit:#7A5CFF;--credit-t:#6546C0;--credit-bg:#E1DAFA;--found:#ECE8F6;--found-l:#C9BFEC;
  --loss:#C23A30;--fine:#B3322A;--fine-bg:#F5D7D3;--gain:#06703B;
  --gold:#F7EFCE;--gold-l:#D5C589;--gold-t:#745A1F;
  --sprinter:#FF5A4E;--clerk:#2F5BFF;--gambler:#FFC21A;
  --road:#DBD9D1;--works:#ED9E50;--canal:#BFE0EE;--canal-l:#8EC5DC;--kraft:#D9A066;--broken:#7A5A3A;
  --f-mono:"Geist Mono",ui-monospace,monospace;
  --ease:cubic-bezier(.22,1,.36,1);
  font-family:"Geist",system-ui,sans-serif}
```

| Text on ground | Ratio | Use |
|---|---|---|
| `--t` on `--b` | 16.5 | text |
| `--m` on `--b` / `--card` / `--sunk` | 5.8 / 6.0 / 5.2 | secondary text |
| `--credit-t` on `--b` / `--found` | 6.1 / 5.5 | violet text, links, focus ring, kicker |
| `--credit` on `--b` | 4.0 | numerals of 24 px and up, chart line, fills. Never small text |
| `--loss` on `--b` / `--card` | 4.9 / 5.1 | losses |
| `--gain` on `--b` | 5.7 | profit |
| white on `--credit-t` / `--fine` | 6.6 / 6.2 | selected notch |
| `--t` / `--gold-t` on `--gold` | 15.5 / 5.6 | award |

**Fonts** (the `fonts:` list): `Instrument+Serif:ital@0;1`, `Geist:wght@400;500;600`, `Geist+Mono:wght@400;500`.

| Step | Font | Size / line | Weight, tracking | Used for |
|---|---|---|---|---|
| Name | Instrument Serif | `clamp(4.25rem,10.4vw,9.375rem)`/.85; at 860 px and under `clamp(4rem,21vw,9.375rem)` | 400, -.04em, `nowrap` | room name |
| Serif L | Instrument Serif | `clamp(2rem,3.4vw,2.75rem)`/1.02 | 400, -.03em | award line, shift result |
| Serif M | Instrument Serif | shell size | 400, -.03em | `.block-title h3` |
| Lead | Geist | shell `.standfirst` | 400 | standfirst |
| Body | Geist | 16/1.5 | 400, strong 600 | specimen text |
| Small | Geist | 14/1.45 | 400 or 500 | lever names, rows, buttons |
| Data | Geist Mono | 13/1.4 | 500, tabular | rates, clock, notches |

The shell's own 10 to 11 px labels (kicker, facts, chips, chapter names) stay as they are. All seven rooms share them.

**Space:** 4, 8, 12, 16, 24, 32, 48, 64. **Radii:** buttons and cards 6 px, notches 4 px, specimen frame is the shell's 14 px. **Lines:** 1 px `--l`. **Shadow:** only on the stage: `box-shadow:0 0 0 1px var(--l),0 3cqw 7cqw -4cqw rgba(41,39,24,.28)` (replaces the shell's black one, which looks dirty on paper).

**Motion:** answers to a press 180 ms `--ease`. Scene entrances 600 ms `--ease`. Counters 900 ms, ease-out cubic. Never `transition:all`. Outside the film and the award nothing moves until touched.

## 3. `portfolio.yml` entry

Insert after `noria`, before `alias`, so it is room 2 of 7.

```yaml
  - slug: "goal-diggers"
    name: "Goal Diggers"
    tagline: "A game about bad incentives"
    description: "A browser game where you set the rewards and eight robots exploit them. First place worldwide at Supabase Builder Day, December 2026."
    blurb: "You set the pay and eight robots find the loopholes. I built it from scratch in a 90-minute session, and it won first place worldwide at Supabase Builder Day."
    theme_color: "#6546C0"
    theme_bg: "#F7F6F2"
    theme_fg: "#17171B"
    theme_muted: "#60605E"
    name_font: "font-family:'Instrument Serif',Georgia,serif;font-weight:400;letter-spacing:-.04em"
    year: "2026"
    role: "Solo design and build"
    status: "live"
    domain: "goaldiggers.fun"
    link: "https://goaldiggers.fun"
    facts:
      - ["Award", "1st of 42, global final"]
      - ["Built", "From scratch in 90 minutes"]
      - ["Stack", "Next.js, three.js, Supabase"]
    fonts:
      - "Instrument+Serif:ital@0;1"
      - "Geist:wght@400;500;600"
      - "Geist+Mono:wght@400;500"
    technologies: ["next.js", "typescript", "react", "three.js", "supabase", "postgres"]
```

Checked against the shell:
- **Reel:** the section floods with paper. Labels 5.8:1, accent 6.1:1. The order becomes dark, light, dark, light, so no two light rooms touch. The film frame stays visible through the reel's 18% ring and shadow.
- **Name:** roman, not italic, because Noria sits directly above it in an italic serif. The real wordmark (roman "Goal", italic "Diggers") appears inside the room.
- **Hero window and door:** `#6546C0` as a hover border on `#0A0A0A` is 3.0:1. The door from Noria is ink on paper with a violet arrow.

## 4. The room, top to bottom

Order: head, film, story, play banner, foot. One column under 860 px. Head order on a phone: kicker, name, award, actions, standfirst, facts, chips.

### 4.1 Head
**Kicker:** `Nº <%= "%03d" % @position %> · Solo design and build`
**Name:** `Goal <em>Diggers</em>`, `em` in the italic.

**The award: "The delivery".** Under the name, on the first screen at every width. Margin-top 88 px desktop, 72 px phone, so the robots have room to stand on it.
- Box: `--gold`, 1 px `--gold-l`, radius 6, padding 24 (phone 20), max width 520 px.
- Top line, Data, `--gold-t`: **17:00 Pip delivered 1st place. Intact.** (the wording of the game's own dispatch wire)
- Serif L: **1st place, worldwide**
- Body: **Supabase Builder Day, 10 December 2026. 14 cities, 90 minutes each, built from scratch.**
- Two rows, Small, 1 px `--gold-l` above each: **Global final** / **1st of 42** and **Austin** / **1st of 51**.
- Link, Small 600, underlined: **Read Supabase's announcement ↗**. Its `::after` covers the card, so the card is one target.
- The prize, top right of the card: an ink tile (`#17171B`, radius 8, 72 px, phone 60) with the Supabase mark in its own green `#3ECF8E`, sitting in an open kraft parcel. The parcel covers only the tile's bottom edge, never the mark: in a 96 px prize (phone 80) the tile's bottom is at 28%, the parcel is 34% high, the mark is 60% of the tile, and the flaps rest at 120 degrees. Mark: the path in `app/assets/images/techstack/logos/supabase.svg`, not redrawn or distorted. `role="img"`, label "Supabase".
- Pip, Nib and Widget (the game's faces, from `RobotFace.tsx`) stand on the card's top edge, 72 px wide (phone 60), wheels touching the border. `aria-hidden`.

**Motion, CSS only, once on load, 3.2 s in all.** The base CSS is the finished picture; `animation-fill-mode:backwards` supplies the start.
1. 0 to 1.1 s: Pip drives in along the card's top edge from the right with the closed parcel on his back, and brakes with a small nose dip.
2. 1.1 to 1.6 s: the parcel drops into its place in the card and squashes once.
3. 1.6 to 2.2 s: the flaps open and the Supabase tile rises out with a slight overshoot. Ten paper squares in the three robot colours and kraft fly out and fade.
4. 1.8 to 2.3 s: "1st place, worldwide" presses in like a stamp, from 1.18 to 1.
5. 2.4 to 3.2 s: Nib and Widget hop, 90 ms apart.
Reduced motion and `?still`: the finished picture.

**Actions**, 16 px below, gap 24, wrap:
- **Play it at goaldiggers.fun ↗** `--t` ground, `--b` text, 16/1 600, min-height 52, padding 0 22, radius 6. Hover `#363638`, `translateY(-2px)`. Full width on a phone.
- **Source on GitHub ↗** text link, Small 600, min-height 44.

**Standfirst:** You don't control the robots. You control what they get rewarded for. Goal Diggers is a browser game where you set six rewards and fines for a delivery company, then watch eight robots do whatever pays them most. The robots count credits. The leaderboard counts only company profit.

**Facts:** Role / Solo: design, simulation, 3D, database, copy. Built / From scratch in a 90-minute session. Worlds / The Depot and Clean City. Robots / Eight, with three ways of thinking. Status / Live, with a new shift every day. No account needed.

**Chips:** Next.js 16, React 19, TypeScript, React Three Fiber, three.js, Zustand, Zod, Supabase Postgres, Vercel.

### 4.2 Film: real recordings
Five scenes, each one `<video>` filling the 16:10 stage. `muted playsinline preload="none"`, `poster`, no controls, `aria-hidden`; the caption carries the meaning. Files in `app/assets/images/rooms/goal-diggers/`: `<name>.mp4` (1600x1000, H.264, no sound) and `<name>.jpg` (poster).

| Scene | File | Title | Caption |
|---|---|---|---|
| 1 | `landing` | Goal Diggers | You run a delivery company, but <b>you can't give an order</b>. You set six rewards and fines, and eight robots decide for themselves what is worth doing. |
| 2 | `set-pay` | You set the pay | The only controls are six levers from 0 to 5. Here the company pays extra for speed and <b>says nothing about broken parcels</b>. |
| 3 | `depot` | They find the gap | Robots cut through the roadworks because speed pays and damage costs them nothing. <b>Their credits climb while the company sinks.</b> |
| 4 | `board` | The board meeting | At 17:00 the shift closes. The robots earned thousands of credits. <b>The leaderboard only counts profit</b>, so this one lost. |
| 5 | `clean-city` | A second world | Clean City came after the win. Pay sweepers to clear their own street and <b>the litter turns up on the next one</b>. |

- `data-dur` on each scene equals its clip's length.
- Scene 1 carries a small version of the prize over the video: gold card, right 3em, bottom 8.5em, padding 1.2em 1.5em: the ink Supabase tile 4.2em, "1st place, worldwide" serif 2.8em, "Supabase Builder Day" Geist 500 1.3em. It is the home page still and the link preview, so it must read at 320x200.
- Script, about 40 lines: the active scene's video plays from the start while the film runs; every other one is paused. Follow the film's own pause button. Only the active clip and the next one are loaded. Reduced motion and `?still`: posters, no playback unless the visitor presses play. If a video can't play, its poster stays.

### 4.3 Story
**The problem.** Pay people for closed tickets and tickets get closed. Pay an AI agent for points and it earns points. Everyone agrees that incentives go wrong, and almost nobody feels it until they have caused it themselves. / I wanted a game where you write the rules, the rules look reasonable, and eight cheerful robots show you what you actually asked for.

**What I built.** Supabase Builder Day gave each of 14 cities 90 minutes to build something from scratch. My first commit is stamped 18:40 and my last of the session 19:57. Judges picked it 1st of 51 in Austin. The top three from each city went to a global final, and the Supabase team picked it 1st of 42. / Between 11 and 14 December I added a different forecast every day, a second world called Clean City, and stricter score filing.

**What made it hard.** The robots had to be selfish without being scripted. Each one prices every route in expected credits per tick and takes the best. The three personalities are only different numbers: a Gambler sees half the real risk, a Sprinter barely plans for its battery. / The leaderboard was the other half. The game runs in the player's browser, where any number can be changed. So the server never accepts a score. It plays the shift again and files what it finds.

### 4.4 Play banner
One full-width link, ink ground, paper text, radius 14, padding `clamp(28px,5vw,64px)`. The banner is `container-type:inline-size`, and its text and robots fill the full content width at every size. Geist 500, `clamp(14px,1.9cqw,20px)`: **Eight robots are waiting for bad instructions.** Then **goaldiggers.fun ↗** in Instrument Serif, `18.4cqw`/.95, one line. All eight robots stand along the bottom edge in equal columns across the full width, about 113 px each at 1440 (620 px and under: four, about 61 px at 390), wheels on the edge and lightened to `#5A5B63` so they show on ink. Hover and focus: they hop in turn, 60 ms apart, once.

### 4.5 Foot
`Solo design and build · 2026`. Links: `goaldiggers.fun ↗`, `Source ↗`.

## 5. Home page

**Hero windows** (`application.tailwind.css`, from line 531). Seven items.
- Over 640 px: one row, `max-width:880px`, so windows stay 117 px wide as today.
- 640 px and under: three above four, no orphan:
```css
.hero-windows{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px}
.hero-window{grid-column:span 4;opacity:.9}
.hero-window:nth-child(n+4){grid-column:span 3}
```
At 390: 109x68 and 80x50. At 360: 99x62 and 72x45. Note in a comment that this is set for exactly seven. Change "six" to "seven" in the two nearby comments (here and in `_hero.html.erb`).

**Product-name fonts** (`application.html.erb` line 25): add `&family=Instrument+Serif` after Bricolage, and change `text=` to `TwitchMeraspyoNCLIKlkHPGDg%20`.

**Home link preview** (`og/home.jpg`, 1200x630). Rebuild as a static HTML frame and capture it.
- Ground `#0A0A0A`, same green glow top right. Margins 64.
- Top line, IBM Plex Mono 500 15 px, .14em, `#8A8A86`, baseline y 71: `A WORKING EXHIBITION · SEVEN ROOMS · SEBB.AI`
- "devSebb", Syne 800, `#E8E8E8`, left 64, about 148 px. Measure the ink and adjust until its right edge is at 1136 or less. Today it runs off the frame. Baseline y 342.
- "I design, build and ship products end to end." Instrument Sans 500 36 px, baseline y 414.
- Seven bars, y 560, height 14, radius 2, gap 10, each 144.5 wide, in room order: `#00E5FF #7A5CFF #3DD8F0 #FCA50F #E23C42 #E32C19 #186DFC`.

**Room images:** capture `/projects/goal-diggers/film?still` at 1600x1000 for `rooms/goal-diggers.jpg`, and at 1200x750 cropped to the top 630 for `og/goal-diggers.jpg`. The crop catches the top 2 px of the game's "Begin shift" button: paint x 50 to 220, y 622 to 630 with `#F7F6F2`. JPEG quality 88, after fonts load.

## 6. Build review checklist
1. Name, robots, award and the play button are on the first screen at 1440x900 and 390x844 (the play button may sit just below on the phone).
2. The prize animation plays once, ends on the finished picture, and shows that picture at once with reduced motion.
3. Every clip is the real game, sharp, in the right scene, and starts when its chapter starts. Pause stops it.
4. Scene 1 reads at 320x200: the wordmark, "1st place", the Supabase mark.
5. No sideways scroll at 360, 390, 768, 1024, 1440. Targets at least 44x44 with a visible focus ring.
6. The home page loads no video until the reel reaches this room. All five clips together are under 8 MB.
7. All links open the right page. The winning build is never credited with later work.
8. The room's script is under 60 lines. Nothing from the engine port is left.

---

# Field record one-pager

## 1. What it is
A page at `/field-record` that the owner sends to one person: someone who runs an operation, or can introduce him to someone who does. After one scroll that person knows what he does, believes it, and can email him.

**Main action:** email. **Second:** book a 30-minute call.

**Keep:** wall-grey paper matched to the portrait, black condensed Archivo, IBM Plex Mono labels, Instrument Sans, one ultramarine, hard rules, square corners.

**Changes from the artifact, and why**
| Weak point | Now |
|---|---|
| The portrait sat in a box beside the headline | His black shirt runs down into a full-width black band that carries the four results. This only works with this photo |
| Four sections were the same ruled grid | Paper hero, black results, ruled record sheet, full-width black board, blue and paper win, a schedule drawn to scale, an uneven index, black close |
| Case cards left gaps | Each case is one full-width row: who, what, proof |
| The pipeline only looped | The reader presses Release |
| The lever bars meant nothing | Six named levers from a real shift, with what they caused |
| The phone was a squeezed desktop | Its own order, a vertical pipeline, a fixed action bar |

**The one thing they remember:** they pressed Release. Twenty-one orders went, eight stayed held, and nothing had moved until they did.

## 2. Tokens

```css
:root{--paper:#D6D6D2;--panel:#E6E6E2;--ink:#0F100F;--mute:#4C4F4A;--line:rgba(15,16,15,.22);
  --blue:#1730E0;--on-blue:#F4F5FF;--sky:#8FA2FF;--on-ink-2:#A9ABA5;--line-ink:rgba(214,214,210,.3);
  --ease:cubic-bezier(.16,1,.3,1);color-scheme:light}
```

| Pair | Ratio | | Pair | Ratio |
|---|---|---|---|---|
| ink on paper / panel | 13.1 / 15.2 | | paper on ink | 13.1 |
| mute on paper / panel | 5.7 / 6.7 | | on-ink-2 on ink | 8.2 |
| blue on paper / panel | 5.7 / 6.6 | | sky on ink, ink on sky | 8.0 |
| on-blue on blue | 7.6 | | sky on blue | 3.5, not used |

**Fonts:** `https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..80,800..900&family=IBM+Plex+Mono:wght@500;600&family=Instrument+Sans:wght@400;500;600&display=swap`. Fallbacks as in the artifact.

| Step | Font | Size / line | Settings |
|---|---|---|---|
| Poster | Archivo 900 | `min(118px,15.8cqw)`/.86 | stretch 62%, uppercase, -.012em, `nowrap` per line |
| Close | Archivo 900 | `clamp(44px,8vw,108px)`/.86 | same |
| H2 | Archivo 800 | `clamp(34px,5vw,64px)`/.95 | stretch 68%, uppercase, -.005em |
| H3 | Archivo 800 | `clamp(26px,2.6vw,34px)`/1 | stretch 70%, uppercase |
| Figure | Archivo 900 | `clamp(44px,5.6vw,76px)`/.9 | stretch 62%, tabular |
| Value | Archivo 800 | 20/1.1 | stretch 74%, uppercase |
| Lead | Instrument Sans 400 | `clamp(17px,1.5vw,20px)`/1.45 | max 54ch |
| Body | Instrument Sans 400 | 16/1.5 | max 60ch, strong 600 |
| Label | IBM Plex Mono 500 | 13/1.35 | uppercase, .05em |

**Space:** 4, 8, 12, 16, 24, 32, 48, 72, 112. **Rules:** 1.5 px ink between sections, 1 px `--line` inside. **Radius:** 0. **Shadow:** none. **Width:** `min(1320px, 100vw - 2*gutter)`, gutter `clamp(20px,4vw,48px)`. Section padding `clamp(48px,7vw,112px)`.

**Breakpoints:** phone up to 719, tablet 720 to 1023, desktop from 1024.

**Links:** underlined, 1 px, offset 3. Hover: blue on paper, sky on ink, 2 px on blue. Focus: 2 px outline, offset 3: blue on paper, sky on ink, `--on-blue` on blue. Standalone links have a 44 px high target. Outside links open in a new tab with `rel="noopener"`.

**Buttons:** 52 high, padding 0 20, 1.5 px ink border, IBM Plex Mono 600 13/1, uppercase, .05em. Solid: ink ground, paper text. Outline: clear. Hover: solid turns blue, outline turns ink. Pressed: `translateY(1px)`. Change `background-color,color,border-color` over 160 ms.

**Copy address control.** A square button joined to the email button's right edge, outline, 52 high. Label **Copy**.
- Press: `navigator.clipboard.writeText("contact@sebb.ai")`. Label becomes **Copied** on a blue ground for 2 s. Fix the width for the longer word so nothing shifts. A polite live region says "contact@sebb.ai copied".
- If the clipboard is refused: a line appears below, in space already reserved for it, "Select and copy: contact@sebb.ai", with the address selected.
- Without JavaScript: the control is not shown. The address itself is the email button's label, so it can always be read.

## 3. Layout

```
DESKTOP 1440                                          PHONE 390
+---------------------------------------------------+ +----------------------+
| SEBASTIAN BURKE     Austin  EN/ES  [] Jan  Portf. | | SEBASTIAN BURKE Portf|
+-------------------------------+-------------------+ +----------------------+
| label                         |                   | | label                |
| I GO INSIDE                   |     portrait      | | I GO INSIDE          |
| YOUR OPERATION    (118px)     |     547 wide      | | YOUR OPERATION (55px)|
| AND SHIP THE                  |                   | | AND SHIP THE         |
| AI IT RUNS ON.                |                   | | AI IT RUNS ON.       |
| lede                          |    (shirt melts   | | lede                 |
| [contact@sebb.ai|Copy] [Call] |     into black)   | | [contact@..  |Copy]  |
+###############################+###################+ | [Book a call]        |
|# 8 WEEKS   # 1,000S  # 6 WEEKS  # #1 OF 42       #| | portrait, full width |
+###################################################+ |####### shirt ########|
| DEPLOYED. IN PRODUCTION.                 intro    | |# 8 WEEKS  | 1,000S  #|
| 01 sector | title, text          | spec, link     | |# 6 WEEKS  | #1      #|
| 02 ...  03 ...  04 ...  05 ...                    | | record sheet, stacked|
+###################################################+ |######################|
|# I RUN AGENTS THE WAY YOU'D RUN A SHIFT.         #| |# READ     ::::::::  #|
|# [READ] [MATCH] [VERIFY] [PREPARE] [RELEASE]     #| |# MATCH    :         #|
|# 29 reviewed  21 ready  8 held  [Release 21]     #| |# VERIFY   :: held   #|
|# copy                 | five rules               #| |# PREPARE  :::::     #|
+###################################################+ |# [Release 21 orders]#|
| FIRST PLACE, WORLDWIDE.                           | | blue #1, game, levers|
| [blue  #1  ]  [ game, six levers, outcome ]       | | schedule bar, 4 steps|
| HOW AN ENGAGEMENT RUNS.  |==|=|======////|        | | index, 1 column      |
| ALSO ON THE RECORD.  3 products | operator, tools | |###### close #########|
+################ KNOW A FLOOR... ##################+ | [Email] [Call] fixed |
+---------------------------------------------------+ +----------------------+
```

## 4. Sections and final copy

### 4.1 Bar
Height 56. Not fixed. 1.5 px rule below.
Left: **Sebastian Burke**, Archivo 800 stretch 80%, 16 px, plain text. Right, Label, gap 24: **Austin, TX** / **English / Español** / a still 8 px blue square and **Available from January 2027** in blue / link **Portfolio** to `/`.
Phone: name and Portfolio only. The availability line moves under the buttons.
The artifact's pulsing dot becomes a still square. It states a fact and has no reason to blink.

### 4.2 Hero
Desktop grid: `minmax(0,1fr) clamp(360px,38vw,547px)`, gap 32, aligned to the bottom, no padding below. Text column is `container-type:inline-size`, padding 32 0 40.
- Label: **Forward deployed engineer / Founder, Noria**
- `h1`, four block lines at every width: **I go inside** / **your operation** / **and ship the** / **AI it runs on.** The last line is blue, as approved. If "your operation" measures wider than its column, lower 15.8cqw until it fits. Lines never wrap.
- Lead: I sit with the people doing the work, map the workflow nobody wrote down, and put production software and AI agents into the systems you already run: the ERP, the MES, the CRM, the phone lines. Finance degree, engineer's hands, weeks instead of quarters.
- Buttons, 24 above, gap 12: solid **contact@sebb.ai** (`mailto:contact@sebb.ai`) with Copy, outline **Book a 30-minute call** (`https://www.noria-tech.com/en/book-demo`).

**Portrait:** copy `portrait.jpg` unchanged to `app/assets/images/field-record/`. `width="800" height="1000"`, `fetchpriority="high"`, no lazy loading. Alt: "Black and white portrait of Sebastian Burke, smiling, in a dark camp-collar shirt".
- Edges: the artifact's mask for the top 16% and left 12%. On desktop also the right 12%.
- The join: a sibling layer over the bottom 22%, `linear-gradient(to bottom,rgba(15,16,15,0),#0F100F)`. The picture meets the black band with no gap or line. No caption on the photo: the bar already names him.
- The join's side fades: `.portrait::after` carries the photo's side fade at each width, so the dark layer never shows a vertical edge the photo doesn't have. Set both `-webkit-mask-image` and `mask-image`:
  - Desktop (base rule): `linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)`
  - `max-width:1023px`: `linear-gradient(to right,transparent,#000 12%)`
  - `max-width:719px`: `none`

Phone: headline, lead, buttons (email row full width, call button full width below), availability, then the portrait at full screen width with only the top mask, running into the band.
Tablet: text at full width, then the portrait 420 px wide, right-aligned, running into the band.

### 4.3 Results band
Full-width ink. Four columns, 1 px `--line-ink` between. Phone and tablet: 2x2. Each cell is a link to its evidence, padding 24, min-height 148. A row of four figures under a hero is a common default. It stays because the owner approved it and because each one now opens its proof.

| Figure | Text | Goes to |
|---|---|---|
| **8** WEEKS | from a plastics factory's order book to a live floor schedule | `#case-01` |
| **1,000s** | of collections calls placed by a voice agent I built and deployed | `#case-02` |
| **6** WEEKS | to plain-English finance answers for a public company | `#case-03` |
| **#1** OF 42 | in the global final of Supabase Builder Day 2026 | `#first-place` |

Figure in paper, unit at 42% size, text Body `--on-ink-2`. Hover and focus: figure turns sky, 160 ms. Nothing counts up. A moving number here would explain nothing.

### 4.4 Deployed. In production.
Intro, Body mute, right of the heading on desktop: Four client systems built through Noria, my AI implementation studio, plus an agency site I designed and built under my contract with Hatchet. Noria's client names are withheld; the numbers are real.

A sheet: 1.5 px ink border, `--panel`, 1.5 px rules between rows. Row padding 32. Columns `200px minmax(0,1fr) 340px`, gap 40, tops aligned.
- Column 1: number, Figure size at 48 px. Sector, Label mute. Status, Label in a 1.5 px box, padding 4 8: solid blue for "In production", "Delivered" and "Live", outline for "Discovery + prototype".
- Column 2: H3, then Body, gap 12.
- Column 3: `dl`, three rows, label left in Label mute, value right in Value, 1 px line between, padding 10 0. Links below.

Tablet: columns 1 and 2, with the spec under the text. Phone: padding 20. First line: number at 32 px, sector, status at the right, wrapping if needed. Then title, text, spec rows, links.

| | Sector, status | Title and text | Spec | Links |
|---|---|---|---|---|
| 01 | Manufacturing. In production | **The factory floor schedule.** A plastics factory sequenced production by hand across machines, shifts and deadlines. I built the system that turns its orders and machine capacity into the floor schedule, reading the plant's own ERP and MES data. It took over work a four-person coordination team did manually. | Shipped in: 8 weeks. Replaced: 4-person manual process. Runs on: ERP + MES data | **See the demo →** `https://showcase.noria-tech.com/en/plant` |
| 02 | Financial services. In production | **The collections voice agent.** A collections team could only chase as many accounts as it could dial. I built an AI voice agent for accounts receivable that places the calls, logs and summarizes every one, and hands the line to a person the moment a call goes off script. | Volume: Thousands of calls. Safeguard: Human handoff. Record: Every call logged | |
| 03 | Public company, finance. Delivered | **Finance answers in plain English.** Finance reconciled revenue across two systems by hand. I built a two-way HubSpot and NetSuite sync that keeps CRM and ERP revenue records aligned, then put an AI interface on top so the team asks questions in plain English instead of writing SQL. | Shipped in: 6 weeks. Sync: Two-way, CRM to ERP. Interface: No SQL needed | |
| 04 | Manufacturing, procurement. Discovery + prototype | **The purchasing assistant.** Led technical discovery for an AI purchasing and approval assistant on a manufacturer's legacy ERP. Analyzed the data, prototyped the core screens and scoped a phased rollout: read-only sync first, then write-back approvals, then rule-based auto-approval with risk scores. | ERP data read: 7.3M rows. Prototyped: 6 core screens. Rollout plan: 26 weeks, 3 phases | **See the prototype →** `https://showcase.noria-tech.com/en/procure` |
| 05 | Influencer marketing. Live | **clickmedia.group.** An influencer marketing and talent agency had a site only a developer could change. Under my contract with Hatchet, a GameSquare company, I designed and built the new one. Every page is editable in the CMS, so the agency runs it without calling a developer. It has a talent directory with filters, a particle field that changes behaviour by section, and 504 legacy redirects that kept its search traffic through the move. | Content: Every page in the CMS. Carried over: 504 redirects. Built with: Next.js, Sanity, GSAP | **clickmedia.group →** `https://www.clickmedia.group`, **How it was built →** `/projects/click` |

### 4.5 I run agents the way you'd run a shift.
Full-width ink, padding 112 (phone 56). Heading in paper. Intro, Lead, `--on-ink-2`: Anyone can demo an agent. The work is deciding what it may touch, what it must prove, and when it stops and asks a person.

**The board.** Label: **One real day, 29 orders**.
- Five stages. Desktop and tablet: five columns, gap 12, 1 px `--line-ink`, padding 16. Phone: five rows, name column 92, tray beside it, lines between.
- Stage name in Value, description in Body 14/1.35 `--on-ink-2`: **Read** Open orders on the platform. **Match** Product by image and text. **Verify** Every line, or hold. **Prepare** Order staged, locked. **Release** A person approves. The Release stage has a blue ground and `--on-blue` text.
- Tokens, square, one per order. Size and gap: desktop 22/6, tablet 14/5, phone 14/5. Trays have a fixed min-height for four rows on desktop, five on tablet. Phone: Read 3 rows, Match 1, Verify 1, Prepare 2, Release 2.
- Ready: solid sky. Held: 1.5 px paper outline, empty.
- **Resting state in the HTML:** 8 held tokens in Verify, 21 ready in Prepare, Release empty. This is what shows without JavaScript, with reduced motion, or if the CDN fails.
- Under Verify, once held tokens are there: "Held: custom orders."

Below the board: left, three tallies (Figure, Body 14): **29** orders reviewed, **21** prepared for release, **8** custom orders, held. Right, the action area, fixed height 96:
- Without JavaScript: "21 orders are waiting for a person to press Release."
- With it: button **Release 21 orders**, 56 high, blue ground, full width on phone. Hover: sky ground, ink text. Below it, 14/1.4 `--on-ink-2`: "A replay of that day. Pressing this ships nothing."
- After the press: the button becomes outline **Run the day again**. The line reads "Released by you at 14:32. 8 custom orders are still held." with the visitor's local time. Polite live region. Focus stays on the button.

Below, two columns on desktop, gap 72. Left, Body:
I own six online stores with $600K+ in combined revenue, so I automate my own operation first. An always-on browser and vision agent prepares print-on-demand orders for three Etsy stores twice a day: it reads the fulfilment platform, matches products to orders from their images and descriptions, and leaves each order for a human to release. / The same discipline goes into every client build.
Right, five rows, Label left 180 px, Body right, lines between. Phone: label above text.
**Verify or hold** It won't touch an order containing any line it can't verify. **One state at a time** A state machine per order, with a single-writer lock. **No doubles** Duplicate protection and no blind retries. **Failures become tests** Regression tests are built from every past failure. **Human release** Nothing ships until a person approves it.

### 4.6 First place, worldwide. (`#first-place`)
Intro: December 2026. Supabase ran a build day across 14 cities. The top three from each city went to a 42-project global final judged by the Supabase team.

Two panels, 5:7, 1.5 px ink border and divider. Phone and tablet: stacked.
- **Blue panel.** Label: **Supabase Builder Day, global final, 11 Dec 2026**. **#1**, Archivo 900 stretch 62%, `clamp(170px,24vw,330px)`/.78, bottom-left. Below, Label, one per line: 1st of 42 in the global final. 1st of 51 in Austin. Built in a 90-minute session. Links: **Official results →** `https://supabase.com/builderday`, **Announcement →** `https://x.com/supabase/status/2131464203022073925`.
- **Panel.** Label: **Goal Diggers, a browser game about bad incentives**. H3: **You set the rewards. Eight robots do the rest.** Quote, Lead 500, 3 px blue bar left: "You don't control the robots. You control what they get rewarded for." Body: You set six levers of rewards and fines before a delivery shift. Eight robots then pick their own parcels and routes to maximize their credits, and you find out at 17:00 whether the company made money or the robots gamed you. It is the real problem of deploying agents, and of running any operation, made playable in three minutes.
- **Levers.** Label: **One real shift**. Grid 3x2 (phone 2x3), gap 16: name in Body 14, then five cells 18x10, gap 3, filled to the value, rest 1 px outline. Pay per delivery 3, Speed bonus 5 (blue). Distance pay 0, Damage fine 0, Energy fine 0, Lost-parcel fine 0. Value also in text for screen readers. Under it, two figures at 44 px: **4,962** "credits for the robots", **-$599** "for the company". Then Body 600: "Nobody fined broken parcels, so the robots broke them."
- Links: **Play it: goaldiggers.fun →** `https://goaldiggers.fun`, **How it was built →** `/projects/goal-diggers`, **Entry page →** `https://supabase.com/builderday/city/austin/p/goal-diggers`, **Source →** `https://github.com/devSebb/bad_incentives`.

### 4.7 How an engagement runs.
Intro: You decide go or no-go before any real money moves, and you see working software every one to two weeks after that.

**The schedule, to scale.** 15 weeks across the full width. Height 32.
- 0: a 3 px blue line, 56 high, with a blue flag at its top, Label `--on-blue`: **Go or no-go**.
- 0 to 2 weeks: ink outline, "2 weeks". 2 to 3: ink at 45%, no text. 3 to 9: solid ink, "6 weeks". 9 to 15: ink hatch at 45 degrees, "up to 12".
- Ticks below at weeks 0, 3, 9, 15 in Label. `role="img"`, label: "Validation takes 90 minutes and ends in a go or no-go. Diagnosis takes 2 weeks, mapping 1 week, and the build 6 to 12 weeks."

Below, four columns (tablet 2x2, phone one column with lines), each with a swatch matching its bar: Label blue, H3, Body mute.
**1 Validate / 90 minutes** A working session with your operations leads and a confidence-scored ROI model. Ends in a go or no-go.
**2 Diagnose / 2 weeks** Structured interviews across functions to map, quantify and rank the bottlenecks.
**3 Map / 1 week** Each bottleneck is classed as a copilot, an orchestrator or an autonomous system, with a build estimate.
**4 Build / 6 to 12 weeks** Systems ship in priority order, instrumented, and measured against the ROI model from step one.

Closing line, Lead 500, max 44ch: I do the discovery and I write the code. Nothing gets lost between the person who understood your problem and the person who built the fix.

### 4.8 Also on the record.
Desktop: 7 and 5 columns, gap 72. Phone and tablet: stacked.
**Left, Built and shipped.** Three rows, 1.5 px rules, padding 24 0: name in H3, Body, links.
- **twitchmetrics.net** Lead engineer on the rebuild, from a Twitch-only site into one platform for Twitch, YouTube, TikTok, X and Kick. The pipeline I built keeps 32,000+ channels current. Launching December 2026. Links: **Site →** `https://twitchmetrics.net`, **How it was built →** `/projects/twitchmetrics`
- **hatchet.gg** Redesign and rebuild, with 2,935 legacy URLs audited. Links: `https://hatchet.gg`, `/projects/hatchet`
- **Papayal** A gift-card app for people in the US supporting family in Ecuador. Solo build, live on the App Store and Google Play, with Stripe checkout and SMS/WhatsApp alerts. Links: `https://papayal.app`, `/projects/papayal`

**Right, two lists**, Label heading with a 1.5 px rule, Body, gap 12.
- **Operator, not only engineer.** **Six online stores** built and run since 2024, $600K+ combined revenue, 4.9/5 average customer satisfaction. **One internal dashboard** that works out each store's true profit from order emails, production costs and fees. **B.S. Finance and Management**, Tulane (Freeman School of Business). I read a P&L before I read the codebase.
- **What I work in.** **AI:** Claude and OpenAI APIs, agents and tool calling, voice agents (Retell), browser and vision agents, RAG, guardrails, Claude Code. **Your systems:** NetSuite, HubSpot, ERP/MES data, Stripe, Twilio, REST APIs and webhooks. **Code:** TypeScript, Python, SQL, Ruby; Next.js, React Native, Rails, FastAPI, PostgreSQL, Redis.

### 4.9 Close
Full-width ink. Desktop 7:5, aligned to the bottom.
- `h2`, Close size, max 13ch: **Know a floor or a back office *stuck on manual?*** The last three words in sky.
- Lead: Introduce me. I'll run the 90-minute session, tell them plainly whether AI is worth it, and build it if it is. In English or in Spanish.
- Buttons, inverted: solid paper **contact@sebb.ai** with Copy, outline **Book a 30-minute call**.
- Rows, min 52 high, Label left, Body right, lines between: **Email** contact@sebb.ai. **Phone** (504) 635-9264, `tel:+15046359264`. **LinkedIn** linkedin.com/in/sebastian-burke, `https://www.linkedin.com/in/sebastian-burke/`. **Portfolio** sebb.ai, `/`. **Resume** sebb.ai/resume, `/resume`. **Studio** noria-tech.com, `https://www.noria-tech.com`. **GitHub** github.com/devSebb, `https://github.com/devSebb`.
- Last line, Body, paper: **This page is one sheet from a larger site. [See the seven products you can touch →]** to `/#projects`. Then Label: **Sebastian Burke, forward deployed engineer, Austin, TX, December 2026**.

### 4.10 Phone action bar
Phone only. Fixed to the bottom, ink, two equal halves 56 high plus the safe area: **Email me** (`mailto:`) and **Book a call**. It appears when the hero buttons leave the screen and goes when the close arrives (IntersectionObserver, 200 ms `transform`). Hidden and `inert` otherwise. Bottom padding on the page keeps it off the last line. Without JavaScript it never appears.

## 5. Motion
`field_record.js` loads first with `defer` and needs no library. It runs the copy control, the Release button and the action bar. It then adds GSAP 3.13.0 and ScrollTrigger from the CDN used in `application.html.erb`, in that order. If either fails, or takes over 4 s, the page stays as it is.

An entry animation is set up only when all of these hold: both scripts are ready, reduced motion is off, and the section's top is still below the viewport. Otherwise it stays in its resting state. Nothing is ever hidden in CSS or HTML for a script to reveal. No pinning, no smooth scroll, no scrub. Only `transform` and `opacity`.

| Piece | Trigger | What moves | Reduced motion |
|---|---|---|---|
| **Headline sets** | Page load, CSS only | Each line presses from `scaleX(1.3)` (phone 1.12) to 1, origin left, 700 ms `--ease`, 70 ms apart. Readable from the first frame. The hero clips sideways | Still |
| **A day of orders** | Board top at 70% of the screen, once | All 29 start in Read. Each goes to Match, Verify, then Prepare: 360 ms a move, `power2.inOut`, 90 ms between orders. Orders 4, 7, 11, 12, 17, 20, 24 and 27 stop in Verify and switch to an outline in 160 ms. About 4 s in all. Tallies follow the tokens. Then the Release button turns solid | Resting state |
| **Release** | Press | 21 tokens move Prepare to Release, 420 ms, `power3.out`, 35 ms apart. Held ones do not move. The result line fades in over 200 ms | They move at once |
| **Run the day again** | Press | Replays the first piece from the start | Returns to the resting state |
| **The shift's levers** | Lever block at 75%, once | Filled cells scale in, 60 ms apart. Then 4,962 counts up as -$599 counts down, together, 900 ms, `power2.out` | Final values |
| **The schedule** | Bar at 80%, once | Bars grow from the left in order, `scaleX`, 900 ms in total, linear in time so the lengths compare. The flag drops 8 px at the start | Final |

**Tokens:** they always live in the tray where they rest. To animate, measure the target slot and move by the difference. When a move ends, put the node in its new tray and clear the transform. On resize, stop, clear and show the current resting state. If the visitor presses Release early, the arrival finishes at once, then releases. `will-change:transform` only while moving. Target: 60 fps on a mid-range phone with 29 tokens.

## 6. Page plumbing
- Route: `get "field-record", to: "pages#field_record", as: :field_record`. Render with `layout: "field_record"` and `cacheable_page`.
- Layout: charset, viewport with `viewport-fit=cover`, `shared/seo`, theme colour `#D6D6D2`, favicons, font preconnects, fonts, `exhibition/field_record` stylesheet, `field_record` script. No Tailwind, no room shell. Skip link "Skip to the record" as the first focusable element.
- **Title:** `Sebastian Burke, forward deployed engineer: field record`
- **Description:** `I go inside your operation and ship the AI it runs on. Five systems with their numbers, how I run agents, and how an engagement works.`
- **Image:** `og/field-record.jpg`. Structured data: `person_structured_data`, as on the home page.
- Sitemap: add it at priority 0.8. Test: it renders, sets no cookie, has the `h1`, the mailto link and the canonical address.

**Link preview, 1200x630.** Paper ground. Portrait at the right, 504 wide, full height, left 14% masked, bottom 20% into ink. Ink band across the full width from y 540 to 630. Left 56: Label 24 px "Sebastian Burke, Austin, TX" at y 72. Headline, the same four lines, 106 px, first baseline about y 190, last line blue. In the band, paper, Archivo 800 stretch 70% 34 px, uppercase: "Forward deployed engineer / Founder, Noria". Nothing under 24 px. Build as HTML and capture, JPEG quality 88.

**Print.** White ground, ink text. Black and blue blocks become white with a 1.5 px border. Hide the action bar, Copy, Release and the lever figures' motion. Portrait 45 mm wide, no overlay. `break-inside:avoid` on cases, panels and steps. Print the address after outside links in 9 pt. Margins 14 mm.

## 7. How the site introduces it
**Menu** (`application.html.erb`): six items. `01 Home`, `02 Projects`, `03 Field record` to `field_record_path`, `04 About`, `05 Resume`, `06 Contact`. The new link needs `data-turbo="false"`, because the page has its own layout. Six items take about 450 px on a phone and 610 px on desktop, so they fit.

**Home page: the Practice section**, as a fourth, full-width cell of the card grid (`exp-item md:col-span-3 bg-surface-black p-8 md:p-10`, text left, button right, stacked on phone). Visitors have just read "8 weeks" and "1,000s of outbound calls". This is where they want the detail. About is personal, Experience already has the resume button, and Contact should have one job.
- `meta-label text-accent`: **For operators**
- `text-body-lg text-surface-light max-w-2xl`: **Run a floor or a back office? I keep a one-page record of what I've put into production and how an engagement runs.**
- `btn-magnetic`: **Read the field record**, with `data-door data-turbo="false" data-door-color="#D6D6D2"`, so the screen floods with the page's own grey.

**Resume page:** yes, one quiet line under the summary, `print:hidden`, `text-body text-surface-light mt-6`: **The same systems on one page, with their numbers: [Read the field record →]**, link `text-accent hover-underline`, `data-turbo="false"`. It earns its place because the resume describes these systems without showing them. It is not a second button, and it stays out of the PDF.

**And back:** Portfolio in the bar, Portfolio and Resume in the contact rows, five links into rooms, and the closing line to `/#projects`.

## 8. Build review checklist
1. Within 10 seconds on a phone: what he does, his face, and how to email him. Headline, both buttons and the start of the portrait are on the first screen at 390x844.
2. The shirt meets the black band with no seam at 390, 768, 1024, 1440 and 1920.
3. The four headline lines never wrap or overflow from 360 to 1920.
4. With JavaScript off, and again with the CDN blocked: all text is visible, 21 tokens wait in Prepare, 8 are held in Verify, every link works.
5. Release works by mouse, touch and keyboard, with the CDN blocked and with reduced motion. The result is announced.
6. Copy shows "Copied" and then returns. A refused clipboard shows the address, selected. Nothing shifts.
7. Reduced motion: nothing moves anywhere.
8. Layout shift is 0 while loading and through every animation. No long tasks over 50 ms while tokens move on a mid-range phone.
9. No sideways scroll at 360. Every target is at least 44x44. Focus is visible on paper, ink and blue.
10. Every address matches this file exactly. Outside links open in a new tab.
11. Case 05 is clickmedia.group. TwitchMetrics, hatchet.gg and Papayal are in "Built and shipped". The dashboard line says order emails, production costs and fees.
12. The preview image is readable at 600 px wide. The printed page is clean and has the contact details.
13. The menu, the Practice cell and the resume line all open the page, and the page leads back.
