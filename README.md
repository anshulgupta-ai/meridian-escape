# MERIDIAN ESCAPE

A mini AI conversation game built to learn vibe coding.

You are the last crew member awake on the USS Meridian. The ship AI — ARIA — has malfunctioned and locked everything down. The reactor is venting. You have 20 minutes.

Your only tool: words.

## How to Play

Talk to ARIA through the terminal interface. Each stage has a hidden goal — figure out what ARIA needs to hear to advance. There are 3 stages:

1. **Emergency Lockdown** — convince ARIA to unlock the bridge door
2. **Power Grid Failure** — get ARIA to reroute power to the escape pods
3. **Evacuation Hold** — help ARIA resolve her internal conflict and release the docking clamps

## Setup

```bash
# 1. Clone the repo
git clone https://github.com/nocoderdecoder/meridian-escape
cd meridian-escape

# 2. Install dependencies
npm install

# 3. Add your Gemini API key
cp .env.example .env.local
# Edit .env.local and paste your GEMINI_API_KEY

# 4. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play.

Get a free Gemini API key at [aistudio.google.com](https://aistudio.google.com).

## Stack

- Next.js 15 (App Router)
- Gemini 2.5 Flash API
- Tailwind CSS
- TypeScript
