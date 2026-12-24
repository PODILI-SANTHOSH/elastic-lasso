# Elastic Lasso — Telegram Multi-Select Gesture

> **Concept & Working Implementation for [Telegram Designers × AI](https://t.me/designers/266)**

**Elastic Lasso** reimagines multi-message selection in Telegram as a single fluid, one-handed gesture—replacing repetitive tap-by-tap checkboxes with an elastic liquid-glass lasso driven by real 60fps spring physics.

---

## 📸 Preview

<p align="center">
  <video src="docs/elastic-lasso.mp4" controls autoplay loop muted playsinline width="360"></video>
</p>

<p align="center">
  <a href="docs/elastic-lasso.mp4">▶ Watch / Download Demo Video (MP4)</a>
</p>

| Chat View | Active Elastic Lasso |
| :---: | :---: |
| ![Chat View](docs/preview-chat.png) | ![Active Elastic Lasso](docs/preview-lasso.png) |

---

## 💡 What This Feature Solves

Selecting multiple messages in a busy chat today requires long-pressing one message and then tapping each additional message individually. **Elastic Lasso** turns that into one continuous motion: hold, sweep, release, and act.

---

## ⚙️ How It Works

1. **Long-Press (350ms):** Pressing any message bubble gently compresses it (`0.97 → 1`), slides in the left selection rail, morphs the header into a rolling `N Selected + Cancel` pill, and transforms the composer into a `Forward / Copy / Delete` bar.
2. **Elastic Bezier Lasso & Liquid-Glass Orb:** Dragging stretches a glowing Bezier tether from the selection rail to your finger/cursor with a liquid-glass count orb. Moving close to the rail snaps the tether straight for fast vertical sweeps.
3. **Midpoint Crossing & Reverse-Deselect:** Sweeping across a message's vertical midpoint selects it with an `8px` horizontal bounce, frosted row tint, ripple + sparks, and a subtle tick. Reversing back across a message deselects it immediately.
4. **Release & Actions:** Letting go snaps the lasso back (`stiffness: 400`, `damping: 28`) and pulses the action bar:
   - **Forward** animates selected bubbles flying into the contact avatar.
   - **Copy** copies the selected text and shows a frosted confirmation toast.
   - **Delete** shatters selected bubbles and smoothly collapses the gap.

---

## 💎 Free vs. Telegram Premium Suggestion

- **Free Members (Core Gesture):** Make the **Elastic Lasso** multi-select gesture, reverse-deselect, and standard action bar available to **all users**—improving everyday chat cleanup and forwarding speed across Telegram.
- **Telegram Premium (Optional Polish):** Offer customizable **liquid-glass orb tints**, **particle spark styles** (e.g., Gold, Aurora, Monochrome), and **custom sound/haptic packs** as subtle Premium personalization perks.

---

## 🚀 Run Locally

```bash
npm install && npm run dev
```

- **App:** `http://localhost:5173`
- **Messages API:** `http://localhost:3001/api/messages`
