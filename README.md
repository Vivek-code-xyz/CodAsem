<div align="center">

# CodeAsem

**Browser-based Intel 8085 Microprocessor IDE, 2-Pass Assembler & Hardware Simulator**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Tests-61%20Passing-2cbb5d?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Deploy with Vercel](https://img.shields.io/badge/Vercel-Ready-000000?style=flat-square&logo=vercel)](https://vercel.com/new)

[Open Playground](/playground) · [Features](#features) · [Quick Start](#quick-start) · [Creator](#creator)

<br />

<img src="public/manual/05-run-output.png" alt="CodeAsem 8085 IDE & Simulator Workspace" width="900" />

</div>

---

## Overview

**CodeAsem** is a full-featured Intel 8085 microprocessor development environment that runs deterministically in the browser. It pairs a multi-file Monaco assembly editor with a 2-pass assembler, a complete 256-opcode execution engine, live register/flag inspection, a 64 KB memory map, an editable stack pointer with collision protection, and 256 dynamic I/O ports (`00H`–`FFH`).

---

## Features

| Area | Capabilities |
| :--- | :--- |
| **2-Pass 8085 Assembler** | Labels, `ORG`, `EQU`, `DB`, `DW`, `DS` directives, hex/decimal/binary literals, and 3-column code formatting (`Ctrl + Alt + F`) |
| **Execution Engine** | All 256 opcodes, `Step` (`F10`), `Run` / `Pause` (`F5`), `Reset` (`Ctrl + R`), and selectable clock speed (`2 Hz`, `20 Hz`, `100 Hz`) |
| **CPU & Flags** | Live `A`, `B`, `C`, `D`, `E`, `H`, `L`, `PC`, `SP`, `8-bit`/`16-bit` pair toggles (`BC`, `DE`, `HL`), and `S`, `Z`, `AC`, `P`, `CY` flags |
| **Stack Inspector** | User-editable `SP` (`0000H`–`FFFFH`), live frame view, and runtime stack-to-program-memory collision detection |
| **64 KB Memory & Snapshot** | Inspect and edit any address (`0000H`–`FFFFH`), pre-execution data setup, and before/after `Snapshot` memory diffing |
| **Dynamic I/O Ports** | Add, label, and bind any port (`00H`–`FFH`) with `IN` byte inputs and draggable floating `OUT` displays |
| **Workspace & Manual** | Multi-tab `.asm` Explorer with IndexedDB persistence, import/export, built-in **How to use** guide, instruction reference, and shortcuts |

---

## Try a Sample Program

Paste this into a new `.asm` file in `/playground`, add port `05H` under **I/O Ports** (with `IN` = `0x04` and **Screen on**), then click **Assemble → Run (F5)**:

```asm
; Demo: Port, Stack & Memory
ORG 0800H
LXI SP, 27FFH
IN 05H
MOV B, A
PUSH B
POP D
MOV A, D
ADI 02H
STA 2050H
OUT 05H
HLT
```

- **Result**: `A = 0x06`, `2050H = 06H`, stack frame `27FEH = 04H`, and port `05H` displays `0x06`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Enter` / `F5` | Assemble & run active file |
| `F10` | Step one 8085 instruction |
| `Ctrl + R` | Reset CPU registers, flags, and memory |
| `Ctrl + Alt + F` | Format assembly into 3 aligned columns |
| `Ctrl + N` | Create a new `.asm` file |
| `Ctrl + S` | Save active file immediately |
| `Esc` | Close active modal |

---

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run tests, typecheck, and lint
npm test
npx tsc --noEmit
npm run lint
```

Open `http://localhost:3000` for the landing page, or `http://localhost:3000/playground` for the IDE.

---

## Deploy on Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Next.js**).
3. Optional: set `NEXT_PUBLIC_SITE_URL` to your production domain (e.g. `https://codeasem.vercel.app`) for canonical URLs, `sitemap.xml`, `robots.txt`, and Open Graph tags.
4. Click **Deploy**.

---

## Creator

**Vivek Khasiya**  
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Vivek%20Khasiya-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/)
