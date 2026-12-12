'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useUIStore } from '@/stores/uiStore';
import { ScrollRegion } from './ScrollRegion';
import { X } from 'lucide-react';

interface InstructionDetail {
  mnemonic: string;
  syntax: string;
  bytes: number;
  cycles: string;
  flags: string;
  description: string;
  example: string;
}

const INSTRUCTION_DATA: Record<string, InstructionDetail[]> = {
  '1. Data Transfer Group': [
    { mnemonic: 'MOV', syntax: 'MOV r1, r2 | MOV r, M | MOV M, r', bytes: 1, cycles: '4-7 T-states', flags: 'None', description: 'Move content of source register/memory to destination register/memory.', example: 'MOV A, B' },
    { mnemonic: 'MVI', syntax: 'MVI r, data8 | MVI M, data8', bytes: 2, cycles: '7-10 T-states', flags: 'None', description: 'Move immediate 8-bit data into register or memory location HL.', example: 'MVI A, 05H' },
    { mnemonic: 'LXI', syntax: 'LXI rp, data16', bytes: 3, cycles: '10 T-states', flags: 'None', description: 'Load 16-bit immediate data into register pair (BC, DE, HL, or SP).', example: 'LXI H, 2000H' },
    { mnemonic: 'LDA', syntax: 'LDA address16', bytes: 3, cycles: '13 T-states', flags: 'None', description: 'Load accumulator directly with byte content from 16-bit memory address.', example: 'LDA 2000H' },
    { mnemonic: 'STA', syntax: 'STA address16', bytes: 3, cycles: '13 T-states', flags: 'None', description: 'Store accumulator content directly into 16-bit memory address.', example: 'STA 2050H' },
    { mnemonic: 'LHLD', syntax: 'LHLD address16', bytes: 3, cycles: '16 T-states', flags: 'None', description: 'Load H and L registers directly from 16-bit memory address and address+1.', example: 'LHLD 2000H' },
    { mnemonic: 'SHLD', syntax: 'SHLD address16', bytes: 3, cycles: '16 T-states', flags: 'None', description: 'Store L and H registers directly into 16-bit memory address and address+1.', example: 'SHLD 2050H' },
    { mnemonic: 'LDAX', syntax: 'LDAX rp (BC/DE)', bytes: 1, cycles: '7 T-states', flags: 'None', description: 'Load accumulator indirectly from memory address held in BC or DE pair.', example: 'LDAX B' },
    { mnemonic: 'STAX', syntax: 'STAX rp (BC/DE)', bytes: 1, cycles: '7 T-states', flags: 'None', description: 'Store accumulator indirectly into memory address held in BC or DE pair.', example: 'STAX D' },
    { mnemonic: 'XCHG', syntax: 'XCHG', bytes: 1, cycles: '4 T-states', flags: 'None', description: 'Exchange 16-bit contents of DE register pair with HL register pair.', example: 'XCHG' },
  ],
  '2. Arithmetic Group': [
    { mnemonic: 'ADD', syntax: 'ADD r | ADD M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC, P, CY', description: 'Add content of register or memory HL to Accumulator.', example: 'ADD B' },
    { mnemonic: 'ADC', syntax: 'ADC r | ADC M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC, P, CY', description: 'Add register/memory and Carry flag to Accumulator.', example: 'ADC C' },
    { mnemonic: 'ADI', syntax: 'ADI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC, P, CY', description: 'Add immediate 8-bit data to Accumulator.', example: 'ADI 0AH' },
    { mnemonic: 'ACI', syntax: 'ACI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC, P, CY', description: 'Add immediate 8-bit data and Carry flag to Accumulator.', example: 'ACI 01H' },
    { mnemonic: 'SUB', syntax: 'SUB r | SUB M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC, P, CY', description: 'Subtract content of register/memory from Accumulator.', example: 'SUB D' },
    { mnemonic: 'SBB', syntax: 'SBB r | SBB M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC, P, CY', description: 'Subtract register/memory and Borrow (Carry) from Accumulator.', example: 'SBB E' },
    { mnemonic: 'SUI', syntax: 'SUI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC, P, CY', description: 'Subtract immediate 8-bit data from Accumulator.', example: 'SUI 05H' },
    { mnemonic: 'SBI', syntax: 'SBI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC, P, CY', description: 'Subtract immediate 8-bit data and Borrow from Accumulator.', example: 'SBI 02H' },
    { mnemonic: 'INR', syntax: 'INR r | INR M', bytes: 1, cycles: '5-10 T-states', flags: 'S, Z, AC, P (CY unaffected)', description: 'Increment register or memory content by 1.', example: 'INR A' },
    { mnemonic: 'DCR', syntax: 'DCR r | DCR M', bytes: 1, cycles: '5-10 T-states', flags: 'S, Z, AC, P (CY unaffected)', description: 'Decrement register or memory content by 1.', example: 'DCR B' },
    { mnemonic: 'INX', syntax: 'INX rp', bytes: 1, cycles: '6 T-states', flags: 'None', description: 'Increment 16-bit register pair (BC, DE, HL, SP) by 1.', example: 'INX H' },
    { mnemonic: 'DCX', syntax: 'DCX rp', bytes: 1, cycles: '6 T-states', flags: 'None', description: 'Decrement 16-bit register pair (BC, DE, HL, SP) by 1.', example: 'DCX D' },
    { mnemonic: 'DAD', syntax: 'DAD rp', bytes: 1, cycles: '10 T-states', flags: 'CY', description: 'Add 16-bit contents of register pair to HL pair.', example: 'DAD B' },
    { mnemonic: 'DAA', syntax: 'DAA', bytes: 1, cycles: '4 T-states', flags: 'S, Z, AC, P, CY', description: 'Decimal Adjust Accumulator to BCD format after addition.', example: 'DAA' },
  ],
  '3. Logical Group': [
    { mnemonic: 'ANA', syntax: 'ANA r | ANA M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC=1, P, CY=0', description: 'Bitwise AND register/memory with Accumulator.', example: 'ANA B' },
    { mnemonic: 'ANI', syntax: 'ANI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC=1, P, CY=0', description: 'Bitwise AND immediate 8-bit data with Accumulator.', example: 'ANI 0FH' },
    { mnemonic: 'ORA', syntax: 'ORA r | ORA M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC=0, P, CY=0', description: 'Bitwise OR register/memory with Accumulator.', example: 'ORA C' },
    { mnemonic: 'ORI', syntax: 'ORI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC=0, P, CY=0', description: 'Bitwise OR immediate 8-bit data with Accumulator.', example: 'ORI F0H' },
    { mnemonic: 'XRA', syntax: 'XRA r | XRA M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC=0, P, CY=0', description: 'Bitwise XOR register/memory with Accumulator (XRA A clears A & CY).', example: 'XRA A' },
    { mnemonic: 'XRI', syntax: 'XRI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC=0, P, CY=0', description: 'Bitwise XOR immediate 8-bit data with Accumulator.', example: 'XRI FFH' },
    { mnemonic: 'CMP', syntax: 'CMP r | CMP M', bytes: 1, cycles: '4-7 T-states', flags: 'S, Z, AC, P, CY', description: 'Compare register/memory with Accumulator without modifying A.', example: 'CMP B' },
    { mnemonic: 'CPI', syntax: 'CPI data8', bytes: 2, cycles: '7 T-states', flags: 'S, Z, AC, P, CY', description: 'Compare immediate 8-bit data with Accumulator.', example: 'CPI 00H' },
    { mnemonic: 'RLC', syntax: 'RLC', bytes: 1, cycles: '4 T-states', flags: 'CY', description: 'Rotate Accumulator left 1 bit; Bit 7 moves to Carry and Bit 0.', example: 'RLC' },
    { mnemonic: 'RRC', syntax: 'RRC', bytes: 1, cycles: '4 T-states', flags: 'CY', description: 'Rotate Accumulator right 1 bit; Bit 0 moves to Carry and Bit 7.', example: 'RRC' },
    { mnemonic: 'RAL', syntax: 'RAL', bytes: 1, cycles: '4 T-states', flags: 'CY', description: 'Rotate Accumulator left through Carry flag.', example: 'RAL' },
    { mnemonic: 'RAR', syntax: 'RAR', bytes: 1, cycles: '4 T-states', flags: 'CY', description: 'Rotate Accumulator right through Carry flag.', example: 'RAR' },
    { mnemonic: 'CMA', syntax: 'CMA', bytes: 1, cycles: '4 T-states', flags: 'None', description: "1's complement (invert all bits of) Accumulator.", example: 'CMA' },
    { mnemonic: 'CMC', syntax: 'CMC', bytes: 1, cycles: '4 T-states', flags: 'CY', description: 'Complement Carry flag.', example: 'CMC' },
    { mnemonic: 'STC', syntax: 'STC', bytes: 1, cycles: '4 T-states', flags: 'CY=1', description: 'Set Carry flag to 1.', example: 'STC' },
  ],
  '4. Branch Group': [
    { mnemonic: 'JMP', syntax: 'JMP address16', bytes: 3, cycles: '10 T-states', flags: 'None', description: 'Unconditional jump to 16-bit memory address.', example: 'JMP 2000H' },
    { mnemonic: 'JC / JNC', syntax: 'JC addr | JNC addr', bytes: 3, cycles: '7-10 T-states', flags: 'None', description: 'Jump if Carry flag is 1 (JC) or 0 (JNC).', example: 'JC 2050H' },
    { mnemonic: 'JZ / JNZ', syntax: 'JZ addr | JNZ addr', bytes: 3, cycles: '7-10 T-states', flags: 'None', description: 'Jump if Zero flag is 1 (JZ) or 0 (JNZ).', example: 'JNZ LOOP' },
    { mnemonic: 'JP / JM', syntax: 'JP addr | JM addr', bytes: 3, cycles: '7-10 T-states', flags: 'None', description: 'Jump if Sign flag is 0 (JP positive) or 1 (JM minus).', example: 'JM 2010H' },
    { mnemonic: 'JPE / JPO', syntax: 'JPE addr | JPO addr', bytes: 3, cycles: '7-10 T-states', flags: 'None', description: 'Jump if Parity is Even (JPE) or Odd (JPO).', example: 'JPE EVEN_LBL' },
    { mnemonic: 'CALL', syntax: 'CALL address16', bytes: 3, cycles: '18 T-states', flags: 'None', description: 'Unconditional call to subroutine at 16-bit address; pushes PC to stack.', example: 'CALL DELAY' },
    { mnemonic: 'RET', syntax: 'RET', bytes: 1, cycles: '10 T-states', flags: 'None', description: 'Unconditional return from subroutine; pops PC from stack.', example: 'RET' },
    { mnemonic: 'PCHL', syntax: 'PCHL', bytes: 1, cycles: '6 T-states', flags: 'None', description: 'Load Program Counter (PC) from HL pair (jump to address in HL).', example: 'PCHL' },
    { mnemonic: 'RST', syntax: 'RST 0..7', bytes: 1, cycles: '12 T-states', flags: 'None', description: 'Restart software interrupt call to vector location (N * 8).', example: 'RST 1' },
  ],
  '5. Stack & Machine Control Group': [
    { mnemonic: 'PUSH', syntax: 'PUSH rp (BC/DE/HL/PSW)', bytes: 1, cycles: '12 T-states', flags: 'None (PSW affects flags on POP)', description: 'Push 16-bit register pair or PSW (A + Flags) onto stack.', example: 'PUSH B' },
    { mnemonic: 'POP', syntax: 'POP rp (BC/DE/HL/PSW)', bytes: 1, cycles: '10 T-states', flags: 'All (if PSW)', description: 'Pop 16-bit data from stack into register pair or PSW.', example: 'POP H' },
    { mnemonic: 'XTHL', syntax: 'XTHL', bytes: 1, cycles: '16 T-states', flags: 'None', description: 'Exchange top of stack (SP & SP+1) with HL pair.', example: 'XTHL' },
    { mnemonic: 'SPHL', syntax: 'SPHL', bytes: 1, cycles: '6 T-states', flags: 'None', description: 'Move HL pair content into Stack Pointer (SP).', example: 'SPHL' },
    { mnemonic: 'NOP', syntax: 'NOP', bytes: 1, cycles: '4 T-states', flags: 'None', description: 'No Operation; performs no action except consuming 4 clock cycles.', example: 'NOP' },
    { mnemonic: 'HLT', syntax: 'HLT', bytes: 1, cycles: '5 T-states', flags: 'None', description: 'Halt CPU execution until reset or interrupt.', example: 'HLT' },
    { mnemonic: 'DI / EI', syntax: 'DI | EI', bytes: 1, cycles: '4 T-states', flags: 'None', description: 'Disable (DI) or Enable (EI) maskable interrupts.', example: 'EI' },
    { mnemonic: 'IN', syntax: 'IN port8', bytes: 2, cycles: '10 T-states', flags: 'None', description: 'Read 8-bit input port into Accumulator.', example: 'IN 01H' },
    { mnemonic: 'OUT', syntax: 'OUT port8', bytes: 2, cycles: '10 T-states', flags: 'None', description: 'Output Accumulator 8-bit data to output port.', example: 'OUT 00H' },
  ],
};

const SITE_SHORTCUTS = [
  { key: 'Ctrl + Alt + F', action: 'Format 8085 Assembly Code into 3 Aligned Columns (Labels | Code | Comments)' },
  { key: 'Ctrl + Enter / F5', action: 'Assemble & Run active assembly file' },
  { key: 'F10', action: 'Step execute single 8085 instruction' },
  { key: 'Ctrl + R', action: 'Reset CPU registers, flags, and memory to initial state' },
  { key: 'Ctrl + N', action: 'Create a new assembly workspace file' },
  { key: 'Ctrl + S', action: 'Save active file changes' },
  { key: 'Esc', action: 'Close active popout modal or CRT overlay screen' },
];

const GUIDE_SAMPLE_PROGRAM = `; Demo: Port, Stack & Memory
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
HLT`;

interface GuideStep {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  caption: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    number: '1',
    title: 'Create a workspace file',
    subtitle: 'Explorer → + New (Ctrl + N)',
    description:
      'Click + New in the left Explorer panel (or press Ctrl + N) to open the New Assembly File dialog. Type a filename such as demo — the .asm extension is added automatically — then click Create File.',
    image: '/manual/01-new-file.png',
    caption: 'Highlighted: filename input and Create File button.',
  },
  {
    number: '2',
    title: 'Write and format your assembly code',
    subtitle: 'Editor → Format (Ctrl + Alt + F)',
    description:
      'Enter or paste your 8085 program into the editor. Click Format in the top toolbar (or press Ctrl + Alt + F) to align labels, opcodes, operands, and comments into clean columns.',
    image: '/manual/02-format-code.png',
    caption: 'Highlighted: Format button in the TopBar and the aligned demo.asm editor.',
  },
  {
    number: '3',
    title: 'Configure I/O ports (00H–FFH)',
    subtitle: 'Bottom Dock → I/O Ports',
    description:
      'Open the I/O Ports tab in the bottom dock to bind any 8-bit port from 00H to FFH. Enter 05 in the port field, give it a label like Sensor, set its IN byte (for example 0x04), and click Screen off to switch Screen on so live OUT data appears in a floating display.',
    image: '/manual/03-io-ports.png',
    caption: 'Highlighted: port 05H (Sensor) row with IN 0x04 and its floating output display.',
  },
  {
    number: '4',
    title: 'Assemble and set initial memory',
    subtitle: 'TopBar → Assemble (Ctrl + Enter)',
    description:
      'Click Assemble to compile your program and open Pre-execution memory setup. Referenced data addresses like 2050H appear first so you can enter initial bytes, while machine code stays tucked under Program bytes (17). Click Load & Step to debug instruction by instruction, or Run (F5) to execute immediately.',
    image: '/manual/04-memory-setup.png',
    caption: 'Highlighted: target address 2050H, collapsible Program bytes dropdown, and Run (F5).',
  },
  {
    number: '5',
    title: 'Run, step, adjust speed, and inspect results',
    subtitle: 'TopBar Controls · Snapshot · Stack (SP) · Memory · Console',
    description:
      'Use Run (F5) / Pause, Step (F10) for single-instruction debugging, Reset (Ctrl + R) to restore initial memory and registers, and the speed dropdown (2 Hz, 20 Hz, or 100 Hz) to control execution speed. Inspect live PC/SP, registers, and flags in the right panel, search any address in Memory, view before/after data in Snapshot, edit SP or watch for stack collisions in Stack (SP), and read errors or runtime logs in Console.',
    image: '/manual/05-run-output.png',
    caption: 'Highlighted: TopBar execution controls, Snapshot results (0x2050 & 0x27FE), and port 05H output (0x06).',
  },
  {
    number: '6',
    title: 'Delete a file when finished',
    subtitle: 'Explorer → Trash icon',
    description:
      'Hover over any file in the Explorer list and click the Trash icon to open the Delete file confirmation dialog. Click Delete file to remove it permanently, or Cancel to keep it.',
    image: '/manual/06-delete-file.png',
    caption: 'Highlighted: Delete file confirmation dialog for demo.asm.',
  },
];

export function ManualModal() {
  const { activeModal, closeModal } = useUIStore();
  const [activeTab, setActiveTab] = useState<'guide' | 'instructions' | 'shortcuts'>('guide');
  const [selectedInstruction, setSelectedInstruction] = useState<InstructionDetail | null>(null);

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeModal === 'manual') {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, closeModal]);

  if (activeModal !== 'manual') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-xs select-none">
      <div className="w-full max-w-4xl h-[86vh] bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-2xl flex flex-col overflow-hidden font-sans">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-[var(--border-subtle)] flex-none">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            8085 reference & shortcuts
          </h2>

          <div className="flex items-center gap-3">
            {/* Tab Navigation */}
            <div className="flex items-center p-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)]">
              <button
                onClick={() => setActiveTab('guide')}
                className={`px-3 py-1 text-sm font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
                  activeTab === 'guide'
                    ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                How to use
              </button>
              <button
                onClick={() => setActiveTab('instructions')}
                className={`px-3 py-1 text-sm font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
                  activeTab === 'instructions'
                    ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Instruction set
              </button>
              <button
                onClick={() => setActiveTab('shortcuts')}
                className={`px-3 py-1 text-sm font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
                  activeTab === 'shortcuts'
                    ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Shortcuts
              </button>
            </div>

            <button
              onClick={closeModal}
              className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
              title="Close manual (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 bg-[var(--bg-panel)] overflow-hidden">
          {activeTab === 'guide' ? (
            /* TAB 0: How to Use Walkthrough */
            <ScrollRegion className="h-full">
              <div className="max-w-3xl mx-auto p-6 space-y-8">
                {/* Intro & Complete Sample Program */}
                <div className="space-y-3 pb-6 border-b border-[var(--border-subtle)]">
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                    Complete walkthrough with a sample program
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Follow these steps to test every feature in CodAsem: creating and formatting a file, configuring a custom I/O port, initializing the stack pointer, inspecting memory, controlling execution speed, and deleting files. The sample program below reads a byte from port <span className="font-mono text-[var(--text-primary)]">05H</span>, passes it through a custom stack at <span className="font-mono text-[var(--text-primary)]">27FFH</span>, adds <span className="font-mono text-[var(--text-primary)]">02H</span>, stores the result at <span className="font-mono text-[var(--text-primary)]">2050H</span>, and outputs it back to port <span className="font-mono text-[var(--text-primary)]">05H</span>.
                  </p>
                  <pre className="p-4 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] font-mono text-sm text-[var(--text-primary)] overflow-x-auto leading-relaxed">
                    {GUIDE_SAMPLE_PROGRAM}
                  </pre>
                </div>

                {/* Step-by-Step Sections with Annotated Screenshots */}
                <div className="divide-y divide-[var(--border-subtle)]">
                  {GUIDE_STEPS.map((step) => (
                    <section key={step.number} className="py-6 first:pt-0 last:pb-0 space-y-3">
                      <div className="space-y-0.5">
                        <h4 className="text-base font-semibold text-[var(--text-primary)]">
                          {step.number}. {step.title}
                        </h4>
                        <p className="text-xs font-mono text-[var(--accent-text)]">
                          {step.subtitle}
                        </p>
                      </div>

                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {step.description}
                      </p>

                      <figure className="space-y-1.5 pt-1">
                        <div className="rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-default)] bg-[var(--bg-base)]">
                          <Image
                            src={step.image}
                            alt={`${step.title} screenshot`}
                            width={1024}
                            height={576}
                            className="w-full h-auto block"
                          />
                        </div>
                        <figcaption className="text-xs text-[var(--text-muted)]">
                          {step.caption}
                        </figcaption>
                      </figure>
                    </section>
                  ))}
                </div>
              </div>
            </ScrollRegion>
          ) : activeTab === 'shortcuts' ? (
            /* TAB 1: Keyboard Shortcuts */
            <ScrollRegion className="h-full">
              <div className="max-w-3xl mx-auto p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">
                    Keyboard shortcuts
                  </h3>
                  <div className="border border-[var(--border-subtle)] rounded-[var(--radius-sm)] divide-y divide-[var(--border-subtle)]">
                    {SITE_SHORTCUTS.map((s, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <span className="text-sm text-[var(--text-primary)]">{s.action}</span>
                        <kbd className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-default)] text-[var(--text-primary)] font-mono text-xs font-medium whitespace-nowrap flex-none">
                          {s.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] text-sm text-[var(--text-secondary)] leading-relaxed">
                  <span className="font-medium text-[var(--text-primary)]">Code formatting:</span>{' '}
                  Press <span className="font-mono text-[var(--text-primary)]">Ctrl + Alt + F</span> to align labels, opcodes, and comments into three columns.
                </div>
              </div>
            </ScrollRegion>
          ) : (
            /* TAB 2: 8085 Instruction Set */
            <div className="flex flex-col md:flex-row h-full min-h-0">
              {/* Left Column: Grouped Mnemonics */}
              <div className="flex-1 min-h-0 md:border-r border-[var(--border-subtle)] overflow-hidden">
                <ScrollRegion className="p-6 space-y-6">
                  {Object.entries(INSTRUCTION_DATA).map(([groupTitle, list]) => (
                    <div key={groupTitle} className="space-y-2.5">
                      <h4 className="text-sm font-medium text-[var(--text-secondary)] pb-1.5 border-b border-[var(--border-subtle)]">
                        {groupTitle}
                      </h4>

                      <div className="flex flex-wrap gap-2">
                        {list.map((item) => {
                          const isSelected = selectedInstruction?.mnemonic === item.mnemonic;
                          return (
                            <button
                              key={item.mnemonic}
                              onClick={() => setSelectedInstruction(item)}
                              onMouseEnter={() => setSelectedInstruction(item)}
                              className={`px-3 py-1.5 rounded-[var(--radius-sm)] border font-mono text-sm font-medium transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--accent-surface)] text-[var(--accent-text)] border-[var(--accent)]'
                                  : 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {item.mnemonic}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </ScrollRegion>
              </div>

              {/* Right Column: Instruction Specification */}
              <div className="w-full md:w-88 min-h-0 bg-[var(--bg-panel-raised)]/40 p-6 flex flex-col overflow-y-auto border-t md:border-t-0 border-[var(--border-subtle)]">
                {selectedInstruction ? (
                  <div className="space-y-5 select-none">
                    <div className="border-b border-[var(--border-subtle)] pb-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-xl font-mono font-semibold text-[var(--accent-text)]">
                          {selectedInstruction.mnemonic}
                        </h3>
                        <span className="text-xs font-mono text-[var(--text-muted)]">
                          {selectedInstruction.bytes} byte{selectedInstruction.bytes > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="text-sm font-mono text-[var(--syntax-opcode)] mt-1.5">
                        {selectedInstruction.syntax}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)] mb-1">
                        Description
                      </div>
                      <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                        {selectedInstruction.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] divide-x divide-[var(--border-subtle)] bg-[var(--bg-panel)]">
                      <div className="px-3 py-2.5">
                        <span className="text-xs text-[var(--text-muted)] block mb-0.5">Clock cycles</span>
                        <span className="font-mono text-sm font-medium text-[var(--text-primary)]">
                          {selectedInstruction.cycles}
                        </span>
                      </div>
                      <div className="px-3 py-2.5">
                        <span className="text-xs text-[var(--text-muted)] block mb-0.5">Flags affected</span>
                        <span className="font-mono text-sm font-medium text-[var(--text-primary)]">
                          {selectedInstruction.flags}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
                        Example
                      </div>
                      <div className="px-3.5 py-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] font-mono text-sm text-[var(--syntax-opcode)]">
                        {selectedInstruction.example}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-center p-4">
                    <p className="text-sm text-[var(--text-secondary)]">
                      Select an instruction to view its syntax, clock cycles, and affected flags.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
