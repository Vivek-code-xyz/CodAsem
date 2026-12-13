import Link from 'next/link';
import Image from 'next/image';
import { CodeAsemLogo } from '@/components/ui/CodeAsemLogo';
import {
  ArrowRight,
  Cpu,
  Terminal,
  Database,
  Layers,
  Sliders,
  Play,
  FileCode2,
} from 'lucide-react';

const PILLARS = [
  {
    icon: FileCode2,
    title: '2-pass 8085 assembler',
    description:
      'Write assembly with labels, ORG, EQU, DB, DW, and DS directives, plus one-click 3-column formatting.',
  },
  {
    icon: Play,
    title: 'Controlled execution',
    description:
      'Step instruction by instruction or run continuously at 2 Hz, 20 Hz, or 100 Hz with instant reset.',
  },
  {
    icon: Terminal,
    title: 'Browser workspace',
    description:
      'Multi-file Explorer with IndexedDB persistence, .asm import/export, and clickable error diagnostics.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', label: 'Write & format', detail: 'Monaco editor with 8085 syntax and 3-column alignment' },
  { step: '02', label: 'Set memory & ports', detail: 'Pre-load addresses and bind any port from 00H to FFH' },
  { step: '03', label: 'Assemble', detail: 'Two-pass compilation with symbol resolution and line maps' },
  { step: '04', label: 'Run & inspect', detail: 'Watch registers, flags, stack frames, and port output live' },
];

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'CodeAsem',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web Browser',
  description:
    'Browser-based Intel 8085 microprocessor IDE and hardware simulator with a 2-pass assembler, 256-opcode execution engine, live register & flag inspection, 64 KB memory map, stack collision protection, and dynamic I/O ports (00H–FFH).',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://codeasem.vercel.app',
  author: {
    '@type': 'Person',
    name: 'Vivek Khasiya',
    url: 'https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/',
    sameAs: ['https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/'],
  },
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function LandingPage() {
  return (
    <div className="dark min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans selection:bg-[var(--accent)]/30">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-18 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 whitespace-nowrap">
            <CodeAsemLogo size={30} />
            <span className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              CodeAsem
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--bg-panel)] border border-[var(--border-default)] text-sm"
          >
            <a
              href="#overview"
              className="px-4 py-1.5 rounded-full text-[var(--text-primary)] bg-[var(--bg-panel-raised)] font-medium transition-colors"
            >
              Overview
            </a>
            <a
              href="#features"
              className="px-4 py-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Features
            </a>
            <a
              href="#architecture"
              className="px-4 py-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Architecture
            </a>
            <a
              href="#workflow"
              className="px-4 py-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Workflow
            </a>
          </nav>

          <Link
            href="/playground"
            className="px-5 py-2.5 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            <span>Open Playground</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main>
        {/* Full-Bleed Hero with 8085 Hardware Background */}
        <section
          id="overview"
          className="relative min-h-[max(600px,calc(100vh-4.5rem))] flex items-center py-20 px-6 overflow-hidden"
        >
          {/* Pure Full-Bleed Background Image (No Box / No Card) */}
          <Image
            src="/images/hero-bg.jpg"
            alt=""
            fill
            priority
            quality={95}
            sizes="100vw"
            aria-hidden="true"
            className="object-cover object-[70%_center] lg:object-center select-none pointer-events-none"
          />

          {/* Directional Contrast Scrim (Left Typography Legibility) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, rgba(26,26,26,0.94) 0%, rgba(26,26,26,0.78) 42%, rgba(26,26,26,0.28) 78%, rgba(26,26,26,0.45) 100%)',
            }}
          />

          {/* Vertical Edge Dissolve into Base Surface */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(26,26,26,0.55) 0%, rgba(26,26,26,0) 24%, rgba(26,26,26,0) 72%, var(--bg-base) 100%)',
            }}
          />

          {/* Hero Copy & Actions */}
          <div className="relative z-10 max-w-6xl mx-auto w-full">
            <div className="max-w-2xl space-y-6">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.04]">
                Write, assemble, and debug 8085.
              </h1>

              <p className="text-lg sm:text-xl text-[var(--text-secondary)] max-w-xl leading-relaxed">
                CodeAsem is a browser-based Intel 8085 microprocessor IDE with a 2-pass assembler,
                live register and flag inspection, 64 KB memory map, and dynamic I/O ports.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/playground"
                  className="px-7 py-3.5 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-base font-semibold transition-colors flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                >
                  <span>Launch CodeAsem IDE</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#features"
                  className="px-7 py-3.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel)]/90 hover:bg-[var(--bg-panel-raised)] border border-[var(--border-strong)] text-[var(--text-primary)] text-base font-medium transition-colors backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                >
                  Explore features
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Three-Column Feature Pillars */}
        <section id="features" className="py-24 px-6 border-t border-[var(--border-subtle)]">
          <div className="max-w-6xl mx-auto space-y-14">
            <div className="max-w-3xl space-y-4">
              <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.08]">
                Built for real 8085 assembly workflows.
              </h2>
              <p className="text-lg text-[var(--text-secondary)] leading-relaxed">
                Every register, flag, stack frame, and port update runs deterministically in the
                browser with zero setup.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-7 rounded-[var(--radius-lg)] bg-[var(--bg-panel)] border border-[var(--border-default)] space-y-3.5"
                  >
                    <Icon className="w-6 h-6 text-[var(--accent)]" />
                    <h3 className="text-xl font-semibold text-[var(--text-primary)]">{item.title}</h3>
                    <p className="text-base text-[var(--text-secondary)] leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Architecture Deep-Dive (2-Column Visual Showcase) */}
        <section id="architecture" className="py-24 px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]/35">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Registers, Flags & Stack */}
            <div className="p-8 rounded-[var(--radius-lg)] bg-[var(--bg-panel)] border border-[var(--border-default)] flex flex-col justify-between gap-7">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--accent-text)]">
                  <Cpu className="w-4 h-4" />
                  <span>CPU & stack engine</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
                  Full 256-opcode execution and stack protection
                </h3>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                  Inspect 8-bit registers, toggle 16-bit pairs (BC, DE, HL), initialize SP to any
                  address, and catch stack-to-program memory collisions before bytes are overwritten.
                </p>
              </div>

              <div className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] overflow-hidden font-mono text-sm">
                <div className="grid grid-cols-4 divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs text-[var(--text-muted)]">A</span>
                    <span className="font-semibold text-[var(--text-primary)]">0x06</span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs text-[var(--text-muted)]">B</span>
                    <span className="font-semibold text-[var(--text-primary)]">0x04</span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs text-[var(--text-muted)]">PC</span>
                    <span className="font-semibold text-[var(--accent-text)]">0x0811</span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between">
                    <span className="text-xs text-[var(--text-muted)]">SP</span>
                    <span className="font-semibold text-[var(--syntax-opcode)]">0x27FF</span>
                  </div>
                </div>
                <div className="grid grid-cols-5 divide-x divide-[var(--border-subtle)] text-center text-sm">
                  <div className="py-2.5 text-[var(--text-muted)]">S 0</div>
                  <div className="py-2.5 text-[var(--text-muted)]">Z 0</div>
                  <div className="py-2.5 text-[var(--text-muted)]">AC 0</div>
                  <div className="py-2.5 bg-[var(--accent-surface)] text-[var(--accent-text)] font-semibold">P 1</div>
                  <div className="py-2.5 text-[var(--text-muted)]">CY 0</div>
                </div>
              </div>
            </div>

            {/* Card 2: 64 KB Memory & 256 I/O Ports */}
            <div className="p-8 rounded-[var(--radius-lg)] bg-[var(--bg-panel)] border border-[var(--border-default)] flex flex-col justify-between gap-7">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--syntax-opcode)]">
                  <Database className="w-4 h-4" />
                  <span>Memory & I/O bus</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
                  64 KB memory map and 256 dynamic ports
                </h3>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                  Edit any address from 0000H to FFFFH before or during execution, compare initial
                  and final data in Snapshot, and bind any port from 00H to FFH to live displays.
                </p>
              </div>

              <div className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] divide-y divide-[var(--border-subtle)] font-mono text-sm">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[var(--syntax-opcode)]">2050H</span>
                  <span className="text-xs text-[var(--text-muted)]">STA 2050H</span>
                  <span className="text-[var(--accent-text)] font-semibold">0x00 / 0x06</span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[var(--syntax-opcode)]">27FEH</span>
                  <span className="text-xs text-[var(--text-muted)]">Stack frame</span>
                  <span className="text-[var(--text-primary)] font-semibold">0x04</span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--accent-text)]">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Port 05H</span>
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">OUT 05H</span>
                  <span className="text-[var(--text-primary)] font-semibold">0x06</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Execution Workflow Section */}
        <section id="workflow" className="py-24 px-6 border-t border-[var(--border-subtle)]">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3">
                <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.08]">
                  From assembly source to hardware state.
                </h2>
                <p className="text-lg text-[var(--text-secondary)]">
                  Four steps inside the CodeAsem playground.
                </p>
              </div>
              <Link
                href="/playground"
                className="px-6 py-3 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-base font-semibold transition-colors inline-flex items-center gap-2 self-start md:self-auto whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                <span>Open Playground</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--border-default)] rounded-[var(--radius-lg)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] bg-[var(--bg-panel)]">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="p-7 space-y-2.5">
                  <span className="font-mono text-sm font-semibold text-[var(--accent-text)]">
                    {item.step}
                  </span>
                  <h3 className="text-xl font-semibold text-[var(--text-primary)]">{item.label}</h3>
                  <p className="text-base text-[var(--text-secondary)] leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-12 px-6 bg-[var(--bg-base)]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <CodeAsemLogo size={24} />
            <span className="font-semibold text-[var(--text-primary)]">CodeAsem</span>
            <span>·</span>
            <span>
              Created by{' '}
              <a
                href="https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-primary)] hover:text-[var(--accent-text)] font-medium underline decoration-[var(--border-strong)] underline-offset-4 transition-colors"
              >
                Vivek Khasiya
              </a>
            </span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#overview" className="hover:text-[var(--text-primary)] transition-colors">
              Overview
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition-colors">
              Features
            </a>
            <a
              href="https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              LinkedIn
            </a>
            <Link href="/playground" className="text-[var(--accent-text)] hover:text-[var(--accent-hover)] font-medium">
              Playground
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
