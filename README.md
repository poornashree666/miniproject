# SwaraUPI — Multilingual Voice-First UPI Guidance & Prototype Payments

SwaraUPI is an elder-friendly, voice-first Indian UPI guidance and prototype payment application built with React, TypeScript, Tailwind CSS, Vite, and Express.

## Features

- **8 Indian Languages**: English (`en`), Kannada (`kn`), Hindi (`hi`), Tamil (`ta`), Telugu (`te`), Malayalam (`ml`), Marathi (`mr`), and Bengali (`bn`) with Web Speech Recognition & Text-to-Speech.
- **Pay Anyone & Trusted Contacts**: Send prototype payments to saved trusted contacts, utility billers (BESCOM, BWSSB, Mobile Recharge, Pharmacy), or **anyone** via UPI ID, 10-digit mobile number, or spoken name.
- **Multilingual Voice NLU**: Deterministic Indic-to-Latin phonetic & consonant-skeleton matching, Unicode Indic digit normalization (`೦-೯`, `०-९`, etc.), compound word/shorthand amount parsing (`1.5k`, `two thousand five hundred`), and voice confirmation/cancellation.
- **Safety & Privacy by Design**: Double confirmation with high-amount warnings, AES-256-GCM encrypted server storage (`backend/cryptoVault.ts`), and strict rejection of sensitive fields (`upiPin`, `otp`, `cvv`, `voiceTranscript`).

## Project Structure

```text
├── frontend/               # React + Vite + Tailwind frontend UI & NLU engine
│   ├── index.html
│   ├── public/             # Favicon assets
│   └── src/
│       ├── api/            # Fetch API client (/api/*)
│       ├── components/     # Auth, Dashboard, VoiceConsole, SendMoneyFlow, Bills, History, Contacts, Settings
│       ├── data/           # Shared biller presets
│       ├── engines/        # Command NLU parser & Web Speech wrapper
│       └── i18n/           # Translations across 8 languages
├── backend/                # Express API router & AES-256-GCM encrypted vault
│   ├── server.ts
│   ├── cryptoVault.ts
│   └── types.ts
├── server.ts               # Unified server (mounts /api + Vite dev or dist/ prod)
├── vite.config.ts
└── package.json
```

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Run Frontend & Backend Concurrently (Separate Dev Processes)

```bash
npm run dev:all
```

### Production Build & Start

```bash
npm run build
npm start
```
