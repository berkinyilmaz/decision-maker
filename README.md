# Decision Maker
Add your options, spin the wheel, and let chance pick one — no more endless debating over what to eat, watch, or do next.

---

## Live Demo
https://decision-maker-seven-phi.vercel.app/

---

## Features
- Customizable wheel with **up to 12 options**, persisted locally
- One-tap **spin** with smooth multi-rotation animation and natural ease-out
- **Quick presets** — What to eat, Yes/No, Movie night, Workout — for instant setup
- **Winner highlight** on both the wheel and the options list after each spin
- **Add via Enter key**, duplicates ignored automatically (case-insensitive)
- Persistent options via `localStorage` — your list survives reloads
- Fully **keyboard navigable** and screen-reader friendly (`aria-live` result)
- Responsive layout — wheel + panel side-by-side on desktop, stacked on mobile
- Apple-inspired dark UI with soft glow, glass header, and indigo accent

---

## Tech Stack
- React 19 (Vite)
- CSS custom properties (Apple-inspired dark UI, no framework)
- SVG-based wheel (no canvas, no animation libraries)

---

## How It Works
1. Type an option in the input on the right and press **Enter** (or **Add**).
2. Repeat until you have at least 2 choices — or pick a preset.
3. Hit **Spin the wheel** — the wheel spins 5–7 full rotations and lands on a random segment.
4. The chosen option is highlighted on the wheel and shown in the result banner.

> Everything runs entirely in your browser. No data leaves your machine.

---

## Installation
```bash
git clone https://github.com/berkinyilmaz/decision-maker.git
cd decision-maker
npm install
npm run dev
```

---

## Privacy
Everything runs **locally in your browser**. Your options are stored only in `localStorage` on your device.
# decision-maker
