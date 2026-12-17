# Closer — implementation plan for Codex

## 1. Product definition

Build a mobile-first, bilingual conversation game for couples and groups. One shared phone is placed between the players. Answers are spoken aloud and are never typed or stored.

The first release has two connected experiences:

1. **Classic mode** — general conversation starters that gradually move from fun topics into personal connection and attraction.
2. **After Dark mode** — an optional 18+ continuation with bolder questions, followed gradually by animated couple challenges.

The experience must feel like one continuous conversation. Users should not select visible levels or repeatedly confirm progression.

### Non-negotiable UX rules

- One primary action is always in the same position: the large next button.
- The active player is shown using only their name, for example `NINA`, not a sentence such as “Nina answers”.
- A two-person action is labelled `NINA → MARKO`.
- Every card can be skipped.
- Questions are spoken aloud. Do not add text fields for answers.
- No scoring, accounts, timers, punishment system or backend in V1.
- After Dark is optional and can be ended at any time.
- No question or challenge repeats during one session.
- All content is available in English and Slovenian from the first implementation.

## 2. User flow

### Setup

Keep setup to one screen:

- language: `SL / EN`
- group size: `2 / 3 / 4 / 5+`
- optional player names
- relationship type when relevant: couple, friends or mixed group
- `After Dark available` toggle
- `Start`

If two players skip names, use localized defaults:

- English: `HER`, `HIM`, or neutral `PLAYER 1`, `PLAYER 2`
- Slovenian: `ONA`, `ON`, or neutral `IGRALEC 1`, `IGRALEC 2`

The initial implementation should optimize the complete experience for one adult male/female couple while keeping roles generic enough to support other pairings later.

### Classic progression

The engine moves through hidden intensity levels:

| Internal level | Content | Visible to user |
|---|---|---|
| 0 | fun and popular social questions | no |
| 1 | personality, habits and memories | no |
| 2 | relationships and connection | no |
| 3 | attraction and dating memories | no |

Do not display level numbers. Change intensity gradually through content selection.

### After Dark gate

Show the gate only after all of these are true:

- After Dark was allowed in setup.
- At least 15 Classic cards have been shown.
- At least three level-3 attraction cards have been shown.
- Neither player previously declined After Dark in this session.

Gate copy:

**English**

```text
AFTER DARK?
Bolder questions. Playful challenges.
[ NOT NOW ] [ I'M IN ]
```

**Slovenian**

```text
AFTER DARK?
Drznejša vprašanja. Igrivi izzivi.
[ NE ] [ GREMO ]
```

The right side of the gate contains a small looping animation of a portrait phone rotating to landscape with a curved arrow.

- `Not now / Ne` permanently declines After Dark for the current session and immediately shows the next Classic card.
- `I'm in / Gremo` changes the visual theme and enters After Dark.
- Do not show additional consent gates. Skip and Exit After Dark remain available at all times.

### Orientation behaviour

- Classic mode is portrait-first.
- After Dark is landscape-first.
- In portrait After Dark, show a rotation overlay with a small `Continue portrait / Nadaljuj pokončno` button.
- Landscape layout uses 40% text and 60% animation.
- Portrait fallback uses two rows, approximately 52% text and 48% animation.
- Use CSS orientation media queries as the reliable implementation.
- Orientation lock is a best-effort enhancement only. Never block the experience if the API is unsupported.

### After Dark progression

After the one-time gate, continue through hidden levels:

| Internal level | Content mix |
|---|---|
| 4 | 100% bolder questions |
| 5 | 85% intimate questions, 15% micro-actions |
| 6 | 65% questions, 35% light actions |
| 7 | 40% questions, 60% physical challenges |
| 8 | 25% questions, 75% bolder challenges |

Rules:

- Show at least five level-4/5 questions before the first physical action.
- Do not increase more than one level within three cards.
- After an action, prefer a question before another action until level 7.
- Do not show the same action tag, position or body-area tag in the last three cards.
- Alternate performer roles. Do not assign the same performer more than twice in a row.
- The Exit After Dark control immediately returns to Classic without resetting the session.

## 3. Technical architecture

### Stack

- React with TypeScript
- Vite
- Three.js
- `@react-three/fiber` for React integration
- `@react-three/drei` only for `useGLTF`, animation helpers and loading utilities
- CSS Modules or one global token file plus component-scoped CSS
- React Context plus `useReducer` for session state
- localStorage for settings, language and current session recovery
- Vitest and React Testing Library
- Playwright for responsive end-to-end tests
- GitHub Actions for GitHub Pages deployment

Do not add React Router, Redux, a database, authentication, a server API or a CSS framework in V1.

### Repository structure

```text
/
├─ .github/
│  └─ workflows/
│     ├─ ci.yml
│     └─ deploy-pages.yml
├─ blender/
│  ├─ master/
│  │  └─ closer-characters.blend
│  ├─ packs/
│  │  ├─ standing.blend
│  │  ├─ seated.blend
│  │  └─ lying.blend
│  ├─ scripts/
│  │  ├─ validate_scene.py
│  │  └─ export_glb.py
│  └─ README.md
├─ public/
│  └─ models/
│     ├─ standing-pack.glb
│     ├─ seated-pack.glb
│     └─ lying-pack.glb
├─ src/
│  ├─ app/
│  │  ├─ App.tsx
│  │  ├─ GameProvider.tsx
│  │  └─ gameReducer.ts
│  ├─ components/
│  │  ├─ SetupScreen/
│  │  ├─ QuestionCard/
│  │  ├─ ActionCard/
│  │  ├─ AfterDarkGate/
│  │  ├─ RotatePhoneHint/
│  │  ├─ AnimationStage/
│  │  └─ GameControls/
│  ├─ content/
│  │  ├─ questions.ts
│  │  ├─ actions.ts
│  │  ├─ categories.ts
│  │  └─ validateContent.ts
│  ├─ engine/
│  │  ├─ selectNextCard.ts
│  │  ├─ progression.ts
│  │  ├─ substitutions.ts
│  │  └─ session.ts
│  ├─ i18n/
│  │  ├─ en.ts
│  │  └─ sl.ts
│  ├─ three/
│  │  ├─ CoupleScene.tsx
│  │  ├─ AnimationController.tsx
│  │  ├─ modelManifest.ts
│  │  └─ preload.ts
│  ├─ styles/
│  │  ├─ tokens.css
│  │  ├─ global.css
│  │  └─ motion.css
│  ├─ types/
│  │  └─ game.ts
│  └─ main.tsx
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

## 4. GitHub Pages from the first commit

### Vite base path

The deployment target must be known in configuration from the beginning.

For `https://USERNAME.github.io/REPOSITORY_NAME/`, use:

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH ?? '/',
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
```

Set `VITE_BASE_PATH=/<REPOSITORY_NAME>/` in the deployment workflow. If a custom domain or `USERNAME.github.io` root site is used, set it to `/`.

### GitHub Pages workflow

Create `.github/workflows/deploy-pages.yml`:

```yaml
name: Deploy GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run test -- --run
      - run: npm run build
        env:
          VITE_BASE_PATH: /REPOSITORY_NAME/
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

Repository setup:

1. Push the first commit.
2. Open GitHub repository Settings → Pages.
3. Set Source to GitHub Actions.
4. Replace `REPOSITORY_NAME` in the workflow.
5. Confirm that `dist/index.html` exists in the uploaded artifact.

### Static-site constraints

- All questions and actions ship with the application.
- All GLB files are read-only assets under `public/models`.
- Do not use absolute `/models/...` paths. Build model URLs with `import.meta.env.BASE_URL`.
- Do not add client-side routes in V1, avoiding GitHub Pages refresh/404 issues.
- Lazy-load After Dark GLB assets only after the user accepts After Dark.

## 5. Data model

```ts
type Language = 'en' | 'sl';
type CardType = 'question' | 'action' | 'gate';
type PlayerTarget = 'current' | 'next' | 'both' | 'all';
type Role = 'male' | 'female' | 'any';

interface LocalizedText {
  en: string;
  sl: string;
}

interface GameCard {
  id: string;
  type: CardType;
  category: string;
  intensity: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  text: LocalizedText;
  target: PlayerTarget;
  performerRole?: Role;
  receiverRole?: Role;
  afterDark: boolean;
  animationId?: string;
  tags: string[];
  relatedCardIds?: string[];
  incompatibleWith?: string[];
  groupSizes: number[];
  coupleOnly?: boolean;
  enabled: boolean;
}

interface SessionState {
  language: Language;
  players: Array<{ id: string; name: string; role: Role }>;
  currentPlayerIndex: number;
  currentIntensity: number;
  afterDarkAvailable: boolean;
  afterDarkAccepted: boolean;
  afterDarkDeclined: boolean;
  seenCardIds: string[];
  recentTags: string[];
  cardsAtCurrentIntensity: number;
  currentCardId: string | null;
}
```

### Animation manifest

```ts
interface AnimationDefinition {
  id: string;
  file: string;
  clip: string;
  pack: 'standing' | 'seated' | 'lying';
  durationSeconds: number;
  loop: boolean;
  cameraPreset: 'wide' | 'medium' | 'close';
  prop?: 'chair' | 'couch-edge' | 'bed-edge' | 'wall';
  performerRole: Role;
  receiverRole: Role;
}
```

## 6. Card selection engine

Implement `selectNextCard(state, content)` as a pure function.

Selection order:

1. Remove disabled cards.
2. Remove seen cards.
3. Remove cards outside the group size.
4. Remove couple-only cards for non-couples.
5. Remove After Dark cards before acceptance.
6. Remove cards above the currently allowed intensity.
7. Remove cards sharing a position/action tag with the last three cards.
8. Prefer the player who has answered or performed fewer recent cards.
9. Prefer a related follow-up card when the previous card defines `relatedCardIds`.
10. Otherwise select with weighted randomness by category and target intensity.

Progression:

- Begin at level 0.
- Move to level 1 after 5–8 cards.
- Move to level 2 after another 4–6 cards.
- Move to level 3 after another 4–6 cards.
- Offer After Dark only after its gate requirements are met.
- After acceptance, show 4–6 level-4 questions.
- Move to level 5 for 3–5 cards.
- Introduce micro-actions at level 5/6.
- Progress further every 4–7 cards with a small random variation.
- Never decrease intensity unless After Dark is exited.
- Exiting After Dark returns to Classic level 2, not level 0.

Use a seeded pseudo-random generator stored in the session so a restored session continues consistently.

## 7. Visual design specification

### Classic palette

| Token | Value |
|---|---|
| page background | `#E9EDFF` |
| background glow violet | `rgba(123,112,255,0.24)` |
| background glow mint | `rgba(75,214,199,0.18)` |
| surface | `#FFFFFF` at 92% opacity |
| primary text | `#17192A` |
| secondary text | `#777B91` |
| primary violet | `#625CF6` |
| primary pressed | `#4A43DC` |
| subtle violet | `rgba(98,92,246,0.09)` |
| border | `rgba(32,34,63,0.09)` |
| shadow | `0 30px 80px rgba(62,59,132,0.18)` |

### After Dark palette

| Token | Value |
|---|---|
| page background | `#09070B` |
| main surface | `#100A12` |
| text panel | `#171019` |
| header | `#151018` |
| primary text | `#FFF7FB` |
| secondary text | `#BDAEB8` |
| accent pink | `#EC6E9A` |
| accent glow | `rgba(171,36,90,0.25)` |
| violet glow | `rgba(87,58,150,0.22)` |
| female character | gradient `#FF6B9F` → `#BC315F` |
| male character | gradient `#708CFF` → `#3F4DBD` |
| divider | `rgba(255,255,255,0.06)` |

### Typography

- Font stack: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- Question text: 31–44 px portrait, 34–48 px landscape, weight 680–720, line height 1.06–1.10.
- Player label: 13–14 px, weight 800, uppercase, tracking 0.10–0.12 em.
- Category: 12 px, weight 800, uppercase.
- Minimum body text: 16 px.
- Minimum touch target: 44 × 44 px.

### Layout

Classic portrait:

- maximum game shell width 420 px
- shell uses nearly full device height
- top bar: brand, language and moon control
- question vertically centred
- skip/new-topic lower left
- primary next control lower right

After Dark landscape:

- maximum shell width 1000 px
- maximum shell height 620 px
- 40/60 text-to-animation split
- animation canvas background transparent
- fixed camera, no user orbit controls in V1
- question and action text left, animation right

After Dark portrait fallback:

- text above animation
- 52/48 vertical split
- keep the next control in the same lower-right position

### Motion

- Classic → gate: 300 ms cross-fade.
- Gate → After Dark: 700–900 ms background and shell transformation.
- Card text changes: 180 ms fade/translate by 8 px.
- Do not animate every decorative element.
- Respect `prefers-reduced-motion`.

## 8. Three.js implementation

### Renderer

```ts
const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true,
  powerPreference: 'high-performance',
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
```

Performance requirements:

- Transparent canvas.
- No environment map in V1.
- One hemisphere light and one soft directional light.
- Cap DPR at 1.75.
- Pause the render loop when the document is hidden.
- Dispose geometries, materials and textures when unloading packs.
- Preload only the first required pack after After Dark acceptance.
- Show a simple coloured silhouette fallback if WebGL or the GLB fails.

### Animation playback

- Use one `AnimationMixer` for the two-character scene root.
- Retrieve clips by exact manifest name.
- Cross-fade between idle and action over 0.25–0.4 seconds.
- Use `LoopRepeat` for instruction loops.
- Keep the last frame visually identical to the first, or exclude the duplicated final frame from export.
- Reset to the pack idle clip when the next card is a question.

## 9. Blender production specification

Use Blender 4.3.2 for the initial asset pipeline so local and automated exports are reproducible.

### Character direction

- Premium stylized mannequin aesthetic.
- Faceless heads with a subtle jaw/chin shape.
- Clear adult proportions.
- Close-fitting neutral bodysuit geometry.
- No explicit anatomical details.
- Female material uses the After Dark pink gradient.
- Male material uses the After Dark blue gradient.
- Characters must also remain identifiable using labels and silhouette, not colour alone.

### Geometry budget

- Maximum 25,000 triangles per character before compression.
- Maximum two materials per character.
- Props maximum 5,000 triangles each.
- Avoid hair cards, cloth simulation, subdivision at runtime and high-resolution textures.
- Prefer procedural material colours. If textures are needed, maximum 1024 × 1024.

### Scene conventions

- Units: metric, 1 Blender unit = 1 metre.
- Apply object scale and rotation before rigging/export.
- Character origins at ground level beneath the hips.
- Male and female use the same deform-bone hierarchy and bone names.
- IK controls are allowed for authoring but must not be exported.
- Bake all constraints to deform bones before export.
- Keep root motion inside a small fixed stage; the web camera does not follow characters.

### Required bone names

```text
Root
Hips
Spine
Spine1
Chest
Neck
Head
Clavicle.L / Clavicle.R
UpperArm.L / UpperArm.R
LowerArm.L / LowerArm.R
Hand.L / Hand.R
UpperLeg.L / UpperLeg.R
LowerLeg.L / LowerLeg.R
Foot.L / Foot.R
Toe.L / Toe.R
```

Add finger bones only if hand contact cannot be communicated without them. Keep the same hierarchy for both characters.

### Animation rules

- 30 fps.
- Typical clip duration 6–10 seconds.
- Animate both characters in the same Blender scene and action pack so contact stays synchronized.
- Begin with a readable neutral pose for 10–15 frames.
- Perform the action slowly enough to understand on a phone.
- Hold the final pose for 15–25 frames.
- Return smoothly to the initial pose.
- First and last pose must match for a seamless loop.
- Hands should make visible contact without penetrating the body mesh.
- Feet must remain grounded unless the challenge explicitly includes lifting.
- Avoid pressure around the throat or restricted breathing animations.
- Test every clip from the fixed web camera before approval.

### Animation clip naming

```text
IDLE_COUPLE_STAND_01
IDLE_COUPLE_SEATED_01
IDLE_COUPLE_LYING_01
STAND_APPROACH_FM_01
STAND_APPROACH_MF_01
STAND_HUG_FRONT_01
STAND_HUG_BEHIND_MF_01
STAND_HUG_BEHIND_FM_01
STAND_SLOW_DANCE_01
STAND_KISS_01
STAND_NECK_KISS_MF_01
STAND_NECK_KISS_FM_01
SEATED_SIDE_LAP_FM_01
SEATED_FACE_LAP_FM_01
SEATED_PULL_CLOSER_MF_01
SEATED_SLOW_DANCE_FM_01
SEATED_ROLE_SWAP_01
LYING_SIDE_BY_SIDE_01
LYING_MOVE_CLOSER_FM_01
LYING_MOVE_CLOSER_MF_01
TRANSITION_STAND_TO_SEAT_01
TRANSITION_SEAT_TO_LAP_FM_01
```

`FM` means female performer, male receiver. `MF` means male performer, female receiver.

### MVP animation list

| Animation | Duration | Purpose |
|---|---:|---|
| standing idle | 8 s | After Dark question cards |
| seated idle | 8 s | seated question/action setup |
| approach, female performer | 7 s | “move closer” |
| approach, male performer | 7 s | reversed role |
| front embrace | 8 s | general embrace |
| embrace from behind, both roles | 8 s each | standing action |
| slow dance | 10 s | early physical action |
| slow kiss | 8 s | early kiss action |
| neck kiss, both roles | 8 s each | role-specific instruction |
| sit sideways on lap | 9 s | seated action |
| sit facing partner on lap | 9 s | later seated action |
| pull partner closer while seated | 8 s | seated role-specific action |
| light lap-dance motion | 10 s | later challenge |
| lie side by side | 9 s | lying setup |
| move closer while lying, both roles | 9 s each | later challenge |
| stand-to-seat transition | 7 s | position change |
| seat-to-lap transition | 8 s | position change |

Create these first. Do not create clothing-removal or complex cloth animations until the base rigs and contact quality are approved.

### Props

- `PROP_CHAIR_01`: minimal upholstered chair, charcoal, semi-matte.
- `PROP_COUCH_EDGE_01`: only the visible seat and back edge.
- `PROP_BED_EDGE_01`: low rectangular mattress edge.
- `PROP_WALL_MARKER_01`: translucent vertical plane used only when position needs clarification.

Props should be light grey/charcoal so the two characters remain the focus.

### Export settings

- Format: glTF 2.0 Binary `.glb`.
- Export selected objects only.
- Apply modifiers.
- Export skinning and animations.
- Bake animation at sampling rate 1.
- Export NLA tracks/actions using exact clip names.
- Do not export cameras or lights.
- Export materials, but keep them simple and unlit-looking enough for readability.
- Validate the exported GLB by importing it into a clean Blender file and loading it in the web prototype.

Pack strategy:

- `standing-pack.glb`: both characters, standing prop marker and all standing clips.
- `seated-pack.glb`: both characters, chair/couch props and seated clips.
- `lying-pack.glb`: both characters, bed-edge prop and lying clips.

Target compressed size:

- under 5 MB per pack preferred
- under 8 MB maximum per pack
- under 20 MB for all V1 animation assets combined

## 10. Initial content pack

All questions below are spoken aloud. Alternate named players automatically unless the target is `both`.

### Level 0 — Fun and popular topics

| ID | English | Slovenian |
|---|---|---|
| Q0001 | What is something popular you just do not understand? | Katere popularne stvari preprosto ne razumeš? |
| Q0002 | What is the most overrated food? | Katera hrana je najbolj precenjena? |
| Q0003 | Which trend should never come back? | Kateri trend se ne bi smel nikoli vrniti? |
| Q0004 | What small purchase improved your life the most? | Kateri majhen nakup ti je najbolj izboljšal življenje? |
| Q0005 | Would you rather know your future or change your past? | Bi raje poznal prihodnost ali spremenil preteklost? |
| Q0006 | What would your warning label say? | Kaj bi pisalo na tvoji opozorilni nalepki? |
| Q0007 | Which fictional world would you live in for one year? | V katerem izmišljenem svetu bi živel eno leto? |
| Q0008 | What is a harmless hill you are willing to die on? | Pri katerem nepomembnem mnenju nikoli ne popustiš? |
| Q0009 | Which app could you delete without missing it? | Katero aplikacijo bi lahko izbrisal, ne da bi jo pogrešal? |
| Q0010 | What is the worst fashion trend you have followed? | Kateremu slabemu modnemu trendu si sledil? |
| Q0011 | If money did not matter, where would you live for a year? | Kje bi živel eno leto, če denar ne bi bil pomemben? |
| Q0012 | What is your most irrational everyday fear? | Kateri je tvoj najbolj neracionalen vsakdanji strah? |

### Level 1 — Personal

| ID | English | Slovenian |
|---|---|---|
| Q0101 | What do people often misunderstand about you? | Kaj ljudje o tebi pogosto napačno razumejo? |
| Q0102 | When do you feel most confident? | Kdaj se počutiš najbolj samozavestno? |
| Q0103 | Which part of your personality has changed the most? | Kateri del tvoje osebnosti se je najbolj spremenil? |
| Q0104 | What instantly puts you in a better mood? | Kaj te takoj spravi v boljšo voljo? |
| Q0105 | What compliment do you still remember? | Katerega komplimenta se še vedno spomniš? |
| Q0106 | What do you wish you were naturally better at? | V čem si želiš, da bi bil naravno boljši? |
| Q0107 | What is something you need more time for? | Za kaj potrebuješ več časa? |
| Q0108 | Which childhood memory always makes you smile? | Kateri spomin iz otroštva te vedno nasmeji? |
| Q0109 | What do you do when you need to reset? | Kaj narediš, ko potrebuješ nov začetek? |
| Q0110 | What is one boundary you learned to set? | Katero mejo si se moral naučiti postaviti? |
| Q0111 | What would your ideal ordinary day look like? | Kako bi izgledal tvoj idealen običajen dan? |
| Q0112 | What are you proud of that people rarely notice? | Na kaj si ponosen, pa drugi tega redko opazijo? |

### Level 2 — Connection and relationships

| ID | English | Slovenian |
|---|---|---|
| Q0201 | What was your first impression of me? | Kakšen je bil tvoj prvi vtis o meni? |
| Q0202 | What surprised you most after getting to know me? | Kaj te je najbolj presenetilo, ko si me bolje spoznal? |
| Q0203 | When do you feel most relaxed around me? | Kdaj se ob meni počutiš najbolj sproščeno? |
| Q0204 | Which of my qualities do you value most? | Katero mojo lastnost najbolj ceniš? |
| Q0205 | What do you think I value most about you? | Kaj misliš, da pri tebi najbolj cenim jaz? |
| Q0206 | Which moment made you trust me more? | Zaradi katerega trenutka si mi začel bolj zaupati? |
| Q0207 | What should we do together more often? | Kaj bi morala pogosteje početi skupaj? |
| Q0208 | What is one memory of us you would relive? | Kateri najin spomin bi želel ponovno doživeti? |
| Q0209 | What is something we are unexpectedly good at together? | V čem sva skupaj nepričakovano dobra? |
| Q0210 | When have you felt most supported by me? | Kdaj si se ob meni počutil najbolj podprtega? |
| Q0211 | What tiny thing I do makes a difference to you? | Katera moja majhna stvar ti veliko pomeni? |
| Q0212 | What would make our next date feel special? | Zaradi česa bi bil najin naslednji zmenek poseben? |

### Level 3 — Attraction

| ID | English | Slovenian |
|---|---|---|
| Q0301 | What did you physically notice first about me? | Kaj si najprej fizično opazil na meni? |
| Q0302 | When did you first find me genuinely attractive? | Kdaj sem se ti prvič zdel res privlačen? |
| Q0303 | Which outfit of mine do you remember best? | Kateri moj outfit si si najbolj zapomnil? |
| Q0304 | What do I wear that you find most attractive? | V katerih oblačilih se ti zdim najbolj privlačen? |
| Q0305 | When did you first want to kiss me? | Kdaj si me prvič želel poljubiti? |
| Q0306 | What do you remember about our first kiss? | Česa se spomniš glede najinega prvega poljuba? |
| Q0307 | Which of my unconscious gestures attracts you? | Katera moja nezavedna gesta te privlači? |
| Q0308 | When did I last catch you looking at me? | Kdaj sem te nazadnje zalotil, da me gledaš? |
| Q0309 | What colour underwear do you think I wore on our first date? | Kakšne barve spodnje perilo misliš, da sem imel na prvem zmenku? |
| Q0310 | What did you hope would happen after our first date? | Kaj si upal, da se bo zgodilo po najinem prvem zmenku? |

### Level 4 — After Dark questions

| ID | English | Slovenian |
|---|---|---|
| Q0401 | Where do you most like being kissed? | Kje se najraje poljubljaš? |
| Q0402 | What kind of kiss gets your attention immediately? | Kakšen poljub takoj pritegne tvojo pozornost? |
| Q0403 | Which part of me is hardest for you to ignore? | Kateri del mene najtežje ignoriraš? |
| Q0404 | What do I do that you find unexpectedly attractive? | Kaj naredim, kar se ti zdi nepričakovano privlačno? |
| Q0405 | Which look of mine would you like to see more often? | V katerem videzu bi me rad pogosteje videl? |
| Q0406 | Do you prefer making the first move or being surprised? | Raje narediš prvi korak ali te raje presenetijo? |
| Q0407 | What is the most attractive way someone can approach you? | Kateri način približevanja se ti zdi najbolj privlačen? |
| Q0408 | What would make a kiss feel unforgettable? | Zaradi česa bi bil poljub nepozaben? |
| Q0409 | Where would you want me to kiss you right now? | Kje bi želel, da te zdaj poljubim? |
| Q0410 | What would you like me to whisper to you? | Kaj bi želel, da ti zašepetam? |

### Level 5 — More intimate questions

| ID | English | Slovenian |
|---|---|---|
| Q0501 | How would you want me to hold you during a kiss? | Kako želiš, da te držim med poljubom? |
| Q0502 | Would you rather lead or follow tonight? | Bi nocoj raje vodil ali sledil? |
| Q0503 | Which touch makes it hardest to focus on anything else? | Zaradi katerega dotika se najtežje osredotočiš na kaj drugega? |
| Q0504 | What would you want me to do more slowly? | Kaj želiš, da naredim bolj počasi? |
| Q0505 | Which piece of my clothing would you choose first? | Kateri kos mojih oblačil bi najprej izbral? |
| Q0506 | What is one thing you have wanted to ask for but have not? | Kaj si želiš prositi, pa še nisi? |
| Q0507 | Which moment between us had the strongest chemistry? | V katerem najinem trenutku je bilo največ kemije? |
| Q0508 | What would make you feel completely desired? | Zaradi česa bi se počutil popolnoma zaželenega? |
| Q0509 | Which position feels closest without saying anything? | V katerem položaju se počutiš najbližje brez besed? |
| Q0510 | What should I choose for our next challenge: a kiss, a touch or a position? | Kaj naj izberem za naslednji izziv: poljub, dotik ali položaj? |

### Initial action cards

| ID | Performer | English | Slovenian | Animation |
|---|---|---|---|---|
| A0601 | current | Move closer and hold eye contact for ten seconds. | Približaj se in deset sekund ohrani očesni stik. | `STAND_APPROACH_*` |
| A0602 | current | Whisper what attracts you most about your partner. | Zašepetaj, kaj te na partnerju najbolj privlači. | standing idle |
| A0603 | current | Show your partner where you would like one slow kiss. | Pokaži partnerju, kje želiš en počasen poljub. | standing idle |
| A0604 | female | Move closer and give him one slow kiss. | Približaj se in mu daj en počasen poljub. | `STAND_KISS_01` |
| A0605 | male | Stand behind her, hold her waist and kiss her neck. | Stopi za njo, primi jo okoli pasu in jo poljubi po vratu. | `STAND_NECK_KISS_MF_01` |
| A0606 | female | Stand behind him, embrace him and kiss his neck. | Stopi za njega, objemi ga in ga poljubi po vratu. | `STAND_NECK_KISS_FM_01` |
| A0607 | both | Dance slowly and let one person lead. | Plešita počasi in pustita, da eden vodi. | `STAND_SLOW_DANCE_01` |
| A0608 | female | Sit sideways on his lap and move closer. | Usedi se mu bočno v naročje in se približaj. | `SEATED_SIDE_LAP_FM_01` |
| A0609 | male | Sit beside her, hold her waist and pull her closer. | Usedi se poleg nje, primi jo okoli pasu in jo povleci bližje. | `SEATED_PULL_CLOSER_MF_01` |
| A0610 | female | Sit facing him and lead the next kiss. | Usedi se obrnjena proti njemu in vodi naslednji poljub. | `SEATED_FACE_LAP_FM_01` |
| A0611 | both | Lie side by side and stay close without speaking. | Ulezita se drug ob drugega in ostanita blizu brez govorjenja. | `LYING_SIDE_BY_SIDE_01` |
| A0612 | current | Choose the position you liked most and return to it. | Izberi položaj, ki ti je bil najbolj všeč, in se vrni vanj. | contextual previous clip |

Every action card must expose Skip. No penalty or explanation is required.

## 11. Localization requirements

- Content IDs are language-independent.
- Store both languages in the same card object during V1 to prevent missing translations.
- Do not generate Slovenian text by translating at runtime.
- Keep names and player arrows outside translated sentences.
- Use grammatical neutral phrasing where practical.
- Validate that every enabled card has both `en` and `sl` text.
- Add a content test that fails if translations are blank or IDs are duplicated.

## 12. Accessibility and safety

- Keep labels in addition to pink/blue character colours.
- All controls need accessible names.
- Maintain WCAG AA text contrast.
- Respect reduced motion.
- Add keyboard activation for desktop testing.
- Do not include challenges involving pressure on the throat, restricted breathing, forced restraint or unsafe lifting.
- Skip is always available.
- After Dark is labelled 18+ in setup information, without repeatedly interrupting play.

## 13. Testing checklist

### Unit tests

- no card repeats in one session
- correct language returned for every card
- player alternation works
- After Dark never appears when disabled
- declined gate does not reappear
- action cards never appear before acceptance
- no action appears in the first five After Dark cards
- recent tags prevent near-duplicate actions
- session restores correctly from localStorage

### Responsive tests

- iPhone-size portrait Classic
- iPhone-size portrait After Dark overlay
- portrait fallback after `Continue portrait`
- phone landscape After Dark
- tablet portrait and landscape
- desktop preview

### Performance targets

- Classic initial bundle under 250 KB compressed, excluding fonts.
- No GLB downloaded before After Dark acceptance.
- First After Dark pack starts rendering within two seconds on a typical modern phone after cache warm-up.
- Maintain 45–60 fps on a mid-range phone.
- Total V1 GLB assets under 20 MB.

## 14. Implementation order and acceptance criteria

### Phase 1 — Repository and deployment

1. Create Vite React TypeScript project.
2. Add lint, tests and build scripts.
3. Add GitHub Pages workflow and correct base path.
4. Deploy a blank branded shell.

Done when the production GitHub Pages URL loads directly and after refresh.

### Phase 2 — Classic UI

1. Implement tokens and responsive shell.
2. Add setup screen.
3. Add Classic question card and fixed controls.
4. Add SL/EN switch.
5. Add first 46 Classic questions.

Done when two users can start, alternate questions and finish all initial content without repeats.

### Phase 3 — Content engine

1. Implement reducer and seeded selection.
2. Add hidden intensity progression.
3. Add follow-up relationships.
4. Persist and restore sessions.
5. Add engine tests.

Done when automated tests prove progression, alternation and no repeats.

### Phase 4 — After Dark UI

1. Add gate trigger rules.
2. Build gate screen and phone-rotation mini animation.
3. Add After Dark visual tokens and layout transformation.
4. Add orientation overlay and portrait fallback.
5. Add Exit After Dark.

Done when the mode can be entered, skipped, exited and used in both orientations.

### Phase 5 — Three.js runtime

1. Add transparent animation canvas.
2. Add GLB manifest and lazy loading.
3. Implement idle/action switching and cross-fades.
4. Add fallback visual and error handling.
5. Verify asset paths on GitHub Pages.

Done when a temporary GLB loop plays correctly from the deployed Pages URL.

### Phase 6 — Blender MVP pack

1. Create and approve character models.
2. Rig both characters using identical deform hierarchy.
3. Create standing idle and approach clips.
4. Export and test the standing pack.
5. Complete the remaining standing clips.
6. Complete seated and lying packs.
7. Run Blender validation/export scripts.

Done when all listed clips loop cleanly, match their instruction and stay within the file-size budget.

### Phase 7 — Content expansion and QA

1. Add all starter questions and actions.
2. Review English and Slovenian wording manually.
3. Test real sessions on iPhone and Android.
4. Fix font wrapping and animation framing.
5. Add loading and offline-error states.

Done when a complete 30–45 minute session can be played without repetition, broken layout or unclear turn ownership.

## 15. First Codex task

Send Codex this instruction together with this document:

```text
Implement Phase 1 and Phase 2 of the attached Closer implementation plan in my GitHub repository.

Before editing, inspect the repository and preserve existing files that are still useful. Use React, TypeScript and Vite. Configure GitHub Pages from the first commit, using the actual repository name for VITE_BASE_PATH. Do not add a backend, router, authentication, database or CSS framework.

Implement the complete responsive Classic mode, setup screen, SL/EN localization, fixed next/skip controls and the initial level 0–3 question content. Add unit tests for content validity, player alternation and no-repeat selection. Run tests and production build before completing the task.

Do not implement Blender or Three.js assets yet, but preserve the exact folder structure and data interfaces required by later phases.
```

Then give Codex Phase 3 and Phase 4 as a separate task after reviewing the deployed Classic experience. Do not ask it to build the full application and all Blender animations in one pass.

## 16. Official technical references

- Vite static deployment and GitHub Pages: https://vite.dev/guide/static-deploy
- GitHub Actions: https://docs.github.com/actions
- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Three.js GLTFLoader: https://threejs.org/docs/pages/GLTFLoader.html
- Three.js AnimationMixer: https://threejs.org/docs/pages/AnimationMixer.html
- Blender glTF 2.0 export: https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html

## Decisions made for this plan

- V1 is static and backend-free so it can deploy cleanly to GitHub Pages.
- React Router is excluded because V1 has one game screen and does not need route handling.
- Levels are internal and never shown to users.
- Only one After Dark acceptance gate is used.
- After Dark animations are suggestive instructional mannequins without explicit anatomy.
- The first Blender release uses three GLB packs rather than one file per card, reducing repeated geometry downloads.
- Clothing-removal animation is postponed until the base rigs and contact animation quality are approved.
- The starter content prioritizes a two-player couple while the schema supports groups and other pairings later.
