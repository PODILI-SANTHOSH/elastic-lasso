# Elastic Lasso — Telegram Multi-Select Gesture

> **Built for [Telegram Designers × AI](http://t.me/designers?direct)** — working, ready-to-implement code rather than a static mockup or motion-only video.

**Elastic Lasso** is a 60fps interactive multi-select gesture prototype for a Telegram-style chat. Hold any message bubble to enter selection mode, sweep across messages with an elastic liquid-glass Bezier lasso, reverse to deselect, and trigger **Forward**, **Copy**, or **Delete** with real spring physics.

---

## ✨ Key Features & Physics

- **60fps Single-Loop Engine:** All damped harmonic springs, Bezier curve control points, liquid-glass orb stretching, row bounces, particle sparks, and 3D camera tilt run inside a single `requestAnimationFrame` delta-time loop updating DOM/SVG/Canvas directly via refs (zero per-frame React re-renders).
- **350ms Long-Press Entry:** Bubble compresses (`0.97 → 1` spring), selection checkboxes slide in along the left rail, the frosted header morphs to `N Selected + Cancel` with a rolling counter, and the composer morphs into a `Forward / Copy / Delete` action bar.
- **Elastic Bezier Lasso & Liquid Glass Orb:**
  - Connects the selection rail to the finger/cursor and **snaps straight** when dragged near the rail.
  - Stretching liquid-glass orb displays the live selection count.
- **Midpoint Crossing & Reverse-Deselect:**
  - Crossing a message midpoint selects it; reversing back across it deselects it.
  - Triggers an `8px` horizontal row bounce, frosted row tint, Canvas ripple + sparks, and a synthesized Web Audio tick.
- **Release & Actions:**
  - Lasso retracts with `stiffness: 400`, `damping: 28`, and pulses the action bar.
  - **Delete** shatters selected bubbles and collapses the gap.
  - **Forward** flies selected bubbles into the contact avatar.
  - **Copy** copies selected message text and displays a frosted toast.
- **Mouse & Touch Ready:** Built on unified Pointer Events for Chrome and Safari.
- **Auto-Play Demo:** Replays the full gesture sequence (long-press 3rd message → sweep 6 → reverse 1 → release → Delete) with a subtle 3D camera tilt using the exact same gesture engine as live input.

---

## 🛠 Tech Stack & Structure

- **Frontend:** React 18 + Vite, plain CSS Modules (liquid glass, frosted pills, soft shadows, iPhone 16 Pro frame)
- **Backend:** Node.js + Express (`GET /api/messages` serving 10 chat messages from JSON + production static serving)

```text
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── components/        # PhoneFrame, ChatHeader, MessageList, LassoOverlay, ComposerBar, DemoControls, Toast
│       ├── hooks/
│       │   └── useLassoGesture.js
│       ├── physics/
│       │   └── spring.js
│       ├── utils/
│       │   └── sound.js
│       └── data/
│           └── fallbackMessages.js
├── server/
│   ├── index.js
│   └── data/
│       └── messages.json
├── scripts/
│   └── dev.mjs
└── package.json
```

---

## 🚀 Run Locally

```bash
npm install && npm run dev
```

- **Client (Vite):** `http://localhost:5173`
- **API Server (Express):** `http://localhost:3001/api/messages`

### Production Build

```bash
npm run build
npm start
```

---

## 🎥 Recording the Demo

1. Open `http://localhost:5173` in Chrome or Safari.
2. Click **Auto-Play Demo** (bottom right) to watch the automated 60fps gesture sequence, or long-press any bubble to test live with mouse or touch.
3. Click **Reset Demo** at any time to restore all 10 messages.
