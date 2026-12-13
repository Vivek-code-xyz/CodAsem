import { describe, it, expect } from 'vitest';
import { createInitialCpuState } from '../core/types';
import { INSTRUCTION_TABLE } from './table';
import { executeInstruction } from './dispatch';
import { InstructionDef } from './types';

function getDefByOpcode(opcode: number): InstructionDef {
  const def = INSTRUCTION_TABLE.find((d) => d.opcodeBase === opcode);
  if (!def) throw new Error(`Opcode 0x${opcode.toString(16)} not found in table`);
  return def;
}

describe('8085 Instruction Engine Execution Tests', () => {
  it('Data Transfer: MVI and MOV r,r', () => {
    let state = createInitialCpuState();

    // MVI A, 0x42
    const mviA = getDefByOpcode(0x3e);
    state = executeInstruction(state, mviA, [
      { kind: 'reg8', reg8: 'A' },
      { kind: 'immediate8', value: 0x42 },
    ]);
    expect(state.registers.A).toBe(0x42);

    // MOV B, A (0x47)
    const movBA = getDefByOpcode(0x47);
    state = executeInstruction(state, movBA, [
      { kind: 'reg8', reg8: 'B' },
      { kind: 'reg8', reg8: 'A' },
    ]);
    expect(state.registers.B).toBe(0x42);
  });

  it('Data Transfer: LXI, STA, and LDA', () => {
    let state = createInitialCpuState();
    state.registers.A = 0x99;

    // STA 0x2000 (0x32)
    const sta = getDefByOpcode(0x32);
    state = executeInstruction(state, sta, [{ kind: 'address16', value: 0x2000 }]);
    expect(state.memory[0x2000]).toBe(0x99);

    // Reset A and LDA 0x2000 (0x3A)
    state.registers.A = 0x00;
    const lda = getDefByOpcode(0x3a);
    state = executeInstruction(state, lda, [{ kind: 'address16', value: 0x2000 }]);
    expect(state.registers.A).toBe(0x99);

    // LXI H, 0x1234 (0x21)
    const lxiH = getDefByOpcode(0x21);
    state = executeInstruction(state, lxiH, [
      { kind: 'regPair', regPair: 'H' },
      { kind: 'immediate16', value: 0x1234 },
    ]);
    expect(state.registers.H).toBe(0x12);
    expect(state.registers.L).toBe(0x34);
  });

  it('ALU: ADD, SUB, and Flags', () => {
    let state = createInitialCpuState();
    state.registers.A = 0x10;
    state.registers.B = 0x20;

    // ADD B (0x80)
    const addB = getDefByOpcode(0x80);
    state = executeInstruction(state, addB, [{ kind: 'reg8', reg8: 'B' }]);
    expect(state.registers.A).toBe(0x30);
    expect(state.flags.Z).toBe(false);
    expect(state.flags.CY).toBe(false);

    // SUB B (0x90) -> 0x30 - 0x20 = 0x10
    const subB = getDefByOpcode(0x90);
    state = executeInstruction(state, subB, [{ kind: 'reg8', reg8: 'B' }]);
    expect(state.registers.A).toBe(0x10);

    // SUB A -> 0x10 - 0x10 = 0x00 (Zero flag set)
    state = executeInstruction(state, subB, [{ kind: 'reg8', reg8: 'A' }]);
    expect(state.registers.A).toBe(0x00);
    expect(state.flags.Z).toBe(true);
  });

  it('ANA always sets AC and clears CY on the 8085', () => {
    let state = createInitialCpuState();
    state.registers.A = 0x01;
    state.registers.B = 0x01;
    state.flags.CY = true;

    state = executeInstruction(state, getDefByOpcode(0xa0), [{ kind: 'reg8', reg8: 'B' }]);

    expect(state.registers.A).toBe(0x01);
    expect(state.flags.AC).toBe(true);
    expect(state.flags.CY).toBe(false);
  });

  it('Increment/Decrement & DAD', () => {
    let state = createInitialCpuState();
    state.registers.C = 0xff;

    // INR C (0x0C) -> 0x00 with Z flag set
    const inrC = getDefByOpcode(0x0c);
    state = executeInstruction(state, inrC, [{ kind: 'reg8', reg8: 'C' }]);
    expect(state.registers.C).toBe(0x00);
    expect(state.flags.Z).toBe(true);

    // INX H (0x23)
    state.registers.H = 0x10;
    state.registers.L = 0xff;
    const inxH = getDefByOpcode(0x23);
    state = executeInstruction(state, inxH, [{ kind: 'regPair', regPair: 'H' }]);
    expect(state.registers.H).toBe(0x11);
    expect(state.registers.L).toBe(0x00);

    // DAD B (0x09)
    state.registers.B = 0x01;
    state.registers.C = 0x00;
    const dadB = getDefByOpcode(0x09);
    state = executeInstruction(state, dadB, [{ kind: 'regPair', regPair: 'B' }]);
    expect(state.registers.H).toBe(0x12);
    expect(state.registers.L).toBe(0x00);
  });

  it('Logical: ANA, XRA, ORA, CPI', () => {
    let state = createInitialCpuState();
    state.registers.A = 0xff;

    // ANI 0x0F (0xE6)
    const ani = getDefByOpcode(0xe6);
    state = executeInstruction(state, ani, [{ kind: 'immediate8', value: 0x0f }]);
    expect(state.registers.A).toBe(0x0f);

    // XRI 0x0F (0xEE) -> 0x00
    const xri = getDefByOpcode(0xee);
    state = executeInstruction(state, xri, [{ kind: 'immediate8', value: 0x0f }]);
    expect(state.registers.A).toBe(0x00);
    expect(state.flags.Z).toBe(true);

    // CPI 0x00 (0xFE) -> Compare equal
    const cpi = getDefByOpcode(0xfe);
    state = executeInstruction(state, cpi, [{ kind: 'immediate8', value: 0x00 }]);
    expect(state.flags.Z).toBe(true);
  });

  it('Branching: JMP and JNZ', () => {
    let state = createInitialCpuState();
    state.pc = 0x0100;

    // JMP 0x0500 (0xC3)
    const jmp = getDefByOpcode(0xc3);
    state = executeInstruction(state, jmp, [{ kind: 'address16', value: 0x0500 }]);
    expect(state.pc).toBe(0x0500);

    // JNZ when Z = true (not taken -> advances PC past 3-byte instruction)
    state.flags.Z = true;
    const jnz = getDefByOpcode(0xc2);
    state = executeInstruction(state, jnz, [{ kind: 'address16', value: 0x0900 }]);
    expect(state.pc).toBe(0x0503);

    // JNZ when Z = false (taken -> jumps to target)
    state.flags.Z = false;
    state = executeInstruction(state, jnz, [{ kind: 'address16', value: 0x0900 }]);
    expect(state.pc).toBe(0x0900);
  });

  it('Stack: PUSH, POP, CALL, and RET', () => {
    let state = createInitialCpuState();
    state.sp = 0x8000;
    state.pc = 0x0100;
    state.registers.B = 0x12;
    state.registers.C = 0x34;

    // PUSH B (0xC5)
    const pushB = getDefByOpcode(0xc5);
    state = executeInstruction(state, pushB, [{ kind: 'regPair', regPair: 'B' }]);
    expect(state.sp).toBe(0x7ffe);
    expect(state.memory[0x7ffe]).toBe(0x34);
    expect(state.memory[0x7fff]).toBe(0x12);

    // POP D (0xD1)
    const popD = getDefByOpcode(0xd1);
    state = executeInstruction(state, popD, [{ kind: 'regPair', regPair: 'D' }]);
    expect(state.sp).toBe(0x8000);
    expect(state.registers.D).toBe(0x12);
    expect(state.registers.E).toBe(0x34);

    // CALL 0x2000 (0xCD)
    const call = getDefByOpcode(0xcd);
    state = executeInstruction(state, call, [{ kind: 'address16', value: 0x2000 }]);
    expect(state.pc).toBe(0x2000);
    expect(state.sp).toBe(0x7ffe);

    // RET (0xC9)
    const ret = getDefByOpcode(0xc9);
    state = executeInstruction(state, ret, []);
    expect(state.pc).toBe(0x0103); // PC restored to after CALL size (0x0100 + 3)
    expect(state.sp).toBe(0x8000);
  });

  it('Machine Control: HLT, EI, DI, NOP', () => {
    let state = createInitialCpuState();

    // EI (0xFB)
    const ei = getDefByOpcode(0xfb);
    state = executeInstruction(state, ei, []);
    expect(state.interruptsEnabled).toBe(true);

    // DI (0xF3)
    const di = getDefByOpcode(0xf3);
    state = executeInstruction(state, di, []);
    expect(state.interruptsEnabled).toBe(false);

    // HLT (0x76)
    const hlt = getDefByOpcode(0x76);
    state = executeInstruction(state, hlt, []);
    expect(state.halted).toBe(true);
  });

  it('Restart Instructions: RST 0 through RST 7 jump to correct vector addresses', () => {
    const expectedTargets = [0x0000, 0x0008, 0x0010, 0x0018, 0x0020, 0x0028, 0x0030, 0x0038];
    const rstOpcodes = [0xc7, 0xcf, 0xd7, 0xdf, 0xe7, 0xef, 0xf7, 0xff];

    rstOpcodes.forEach((op, index) => {
      let state = createInitialCpuState();
      state.sp = 0x8000;
      state.pc = 0x0100;

      const rstDef = getDefByOpcode(op);
      state = executeInstruction(state, rstDef, [{ kind: 'immediate8', value: index }]);
      expect(state.pc).toBe(expectedTargets[index]);
      expect(state.sp).toBe(0x7ffe);
      // Check pushed return address (0x0101 for 1-byte RST)
      expect(state.memory[0x7ffe]).toBe(0x01);
      expect(state.memory[0x7fff]).toBe(0x01);
    });
  });

  it('I/O Operations: OUT and IN execute purely on state.ports without modulo 4 wrapping', () => {
    let state = createInitialCpuState();
    state.registers.A = 0xab;

    // OUT 0x05 (0xD3) -> Write 0xAB to port 0x05 (port 5, not 5 % 4 = 1)
    const outDef = getDefByOpcode(0xd3);
    state = executeInstruction(state, outDef, [{ kind: 'immediate8', value: 0x05 }]);
    expect(state.ports[0x05]).toBe(0xab);
    expect(state.ports[0x01]).toBe(0x00); // Ensures port 5 was NOT wrapped modulo 4 to port 1!

    // Reset A register and IN 0x05 (0xDB)
    state.registers.A = 0x00;
    const inDef = getDefByOpcode(0xdb);
    state = executeInstruction(state, inDef, [{ kind: 'immediate8', value: 0x05 }]);
    expect(state.registers.A).toBe(0xab);
  });

  it('All 64 MOV combinations with all 8 registers (B, C, D, E, H, L, M, A)', () => {
    const regs: ('B' | 'C' | 'D' | 'E' | 'H' | 'L' | 'M' | 'A')[] = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    regs.forEach((dst, dIdx) => {
      regs.forEach((src, sIdx) => {
        if (dst === 'M' && src === 'M') return; // 0x76 is HLT
        const opcode = 0x40 + dIdx * 8 + sIdx;
        const def = getDefByOpcode(opcode);
        expect(def.mnemonic).toBe('MOV');

        let state = createInitialCpuState();
        state.registers.H = 0x20;
        state.registers.L = 0x00;
        state.memory[0x2000] = 0x77;
        state.memory[0x5a00] = 0x77;
        state.memory[0x205a] = 0x77;

        if (src !== 'M') {
          state.registers[src] = 0x5a;
        }

        const effectiveHL = ((state.registers.H & 0xff) << 8) | (state.registers.L & 0xff);

        state = executeInstruction(state, def, [
          { kind: 'reg8', reg8: dst },
          { kind: 'reg8', reg8: src },
        ]);

        if (dst === 'M') {
          expect(state.memory[effectiveHL]).toBe(0x5a);
        } else {
          expect(state.registers[dst]).toBe(src === 'M' ? 0x77 : 0x5a);
        }
      });
    });
  });

  it('All 8 MVI destination registers (B, C, D, E, H, L, M, A)', () => {
    const regs: ('B' | 'C' | 'D' | 'E' | 'H' | 'L' | 'M' | 'A')[] = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    regs.forEach((dst, idx) => {
      const opcode = 0x06 + idx * 8;
      const def = getDefByOpcode(opcode);
      expect(def.mnemonic).toBe('MVI');

      let state = createInitialCpuState();
      state.registers.H = 0x30;
      state.registers.L = 0x00;

      state = executeInstruction(state, def, [
        { kind: 'reg8', reg8: dst },
        { kind: 'immediate8', value: 0x88 },
      ]);

      if (dst === 'M') {
        expect(state.memory[0x3000]).toBe(0x88);
      } else {
        expect(state.registers[dst]).toBe(0x88);
      }
    });
  });

  it('All 8 registers for ADD, ADC, SUB, SBB, ANA, XRA, ORA, CMP', () => {
    const aluOps = [
      { name: 'ADD', base: 0x80 },
      { name: 'ADC', base: 0x88 },
      { name: 'SUB', base: 0x90 },
      { name: 'SBB', base: 0x98 },
      { name: 'ANA', base: 0xa0 },
      { name: 'XRA', base: 0xa8 },
      { name: 'ORA', base: 0xb0 },
      { name: 'CMP', base: 0xb8 },
    ];
    const regs: ('B' | 'C' | 'D' | 'E' | 'H' | 'L' | 'M' | 'A')[] = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];

    aluOps.forEach(({ name, base }) => {
      regs.forEach((r, idx) => {
        const opcode = base + idx;
        const def = getDefByOpcode(opcode);
        expect(def.mnemonic).toBe(name);

        let state = createInitialCpuState();
        state.registers.A = 0x20;
        state.registers.H = 0x40;
        state.registers.L = 0x00;
        state.memory[0x4000] = 0x10;
        if (r !== 'M') {
          state.registers[r] = 0x10;
        }

        state = executeInstruction(state, def, [{ kind: 'reg8', reg8: r }]);
        expect(state.flags).toBeDefined();
      });
    });
  });

  it('All 8 registers for INR and DCR', () => {
    const regs: ('B' | 'C' | 'D' | 'E' | 'H' | 'L' | 'M' | 'A')[] = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    regs.forEach((r, idx) => {
      // INR
      const inrOp = 0x04 + idx * 8;
      const inrDef = getDefByOpcode(inrOp);
      expect(inrDef.mnemonic).toBe('INR');

      let state = createInitialCpuState();
      state.registers.H = 0x50;
      state.registers.L = 0x00;
      state.memory[0x5000] = 0x0f;
      if (r !== 'M') state.registers[r] = 0x0f;

      state = executeInstruction(state, inrDef, [{ kind: 'reg8', reg8: r }]);
      const inrVal = r === 'M' ? state.memory[0x5000] : state.registers[r];
      expect(inrVal).toBe(0x10);

      // DCR
      const dcrOp = 0x05 + idx * 8;
      const dcrDef = getDefByOpcode(dcrOp);
      expect(dcrDef.mnemonic).toBe('DCR');
      state = executeInstruction(state, dcrDef, [{ kind: 'reg8', reg8: r }]);
      const dcrVal = r === 'M' ? state.memory[0x5000] : state.registers[r];
      expect(dcrVal).toBe(0x0f);
    });
  });

  it('16-bit instructions: INX, DCX, DAD, LXI for all pairs (B, D, H, SP)', () => {
    const pairs: ('B' | 'D' | 'H' | 'SP')[] = ['B', 'D', 'H', 'SP'];
    pairs.forEach((rp, idx) => {
      // LXI
      const lxiOp = 0x01 + idx * 16;
      const lxiDef = getDefByOpcode(lxiOp);
      expect(lxiDef.mnemonic).toBe('LXI');
      let state = createInitialCpuState();
      state = executeInstruction(state, lxiDef, [
        { kind: 'regPair', regPair: rp },
        { kind: 'immediate16', value: 0x1234 },
      ]);
      if (rp === 'B') {
        expect(state.registers.B).toBe(0x12);
        expect(state.registers.C).toBe(0x34);
      } else if (rp === 'D') {
        expect(state.registers.D).toBe(0x12);
        expect(state.registers.E).toBe(0x34);
      } else if (rp === 'H') {
        expect(state.registers.H).toBe(0x12);
        expect(state.registers.L).toBe(0x34);
      } else if (rp === 'SP') {
        expect(state.sp).toBe(0x1234);
      }

      // INX
      const inxOp = 0x03 + idx * 16;
      const inxDef = getDefByOpcode(inxOp);
      expect(inxDef.mnemonic).toBe('INX');
      state = executeInstruction(state, inxDef, [{ kind: 'regPair', regPair: rp }]);

      // DCX
      const dcxOp = 0x0b + idx * 16;
      const dcxDef = getDefByOpcode(dcxOp);
      expect(dcxDef.mnemonic).toBe('DCX');
      state = executeInstruction(state, dcxDef, [{ kind: 'regPair', regPair: rp }]);

      // DAD
      const dadOp = 0x09 + idx * 16;
      const dadDef = getDefByOpcode(dadOp);
      expect(dadDef.mnemonic).toBe('DAD');
      state = executeInstruction(state, dadDef, [{ kind: 'regPair', regPair: rp }]);
    });
  });

  it('Stack PUSH and POP for all pairs (B, D, H, PSW)', () => {
    const pairs: ('B' | 'D' | 'H' | 'PSW')[] = ['B', 'D', 'H', 'PSW'];
    pairs.forEach((rp, idx) => {
      const pushOp = 0xc5 + idx * 16;
      const popOp = 0xc1 + idx * 16;
      const pushDef = getDefByOpcode(pushOp);
      const popDef = getDefByOpcode(popOp);
      expect(pushDef.mnemonic).toBe('PUSH');
      expect(popDef.mnemonic).toBe('POP');

      let state = createInitialCpuState();
      state.sp = 0x9000;
      state.registers.B = 0xaa;
      state.registers.C = 0x55;
      state.registers.D = 0xaa;
      state.registers.E = 0x55;
      state.registers.H = 0xaa;
      state.registers.L = 0x55;
      state.registers.A = 0xaa;
      state.flags.Z = true;

      state = executeInstruction(state, pushDef, [{ kind: 'regPair', regPair: rp }]);
      expect(state.sp).toBe(0x8ffe);

      state = executeInstruction(state, popDef, [{ kind: 'regPair', regPair: rp }]);
      expect(state.sp).toBe(0x9000);
    });
  });

  it('Special Data Transfer: LDAX (B, D), STAX (B, D), SHLD, LHLD, XCHG, XTHL, SPHL, PCHL', () => {
    let state = createInitialCpuState();
    state.registers.A = 0x42;
    state.registers.B = 0x20;
    state.registers.C = 0x00;

    // STAX B (0x02)
    const staxB = getDefByOpcode(0x02);
    state = executeInstruction(state, staxB, [{ kind: 'regPair', regPair: 'B' }]);
    expect(state.memory[0x2000]).toBe(0x42);

    // LDAX B (0x0A)
    state.registers.A = 0x00;
    const ldaxB = getDefByOpcode(0x0a);
    state = executeInstruction(state, ldaxB, [{ kind: 'regPair', regPair: 'B' }]);
    expect(state.registers.A).toBe(0x42);

    // STAX D (0x12)
    state.registers.D = 0x30;
    state.registers.E = 0x00;
    const staxD = getDefByOpcode(0x12);
    state = executeInstruction(state, staxD, [{ kind: 'regPair', regPair: 'D' }]);
    expect(state.memory[0x3000]).toBe(0x42);

    // LDAX D (0x1A)
    state.registers.A = 0x00;
    const ldaxD = getDefByOpcode(0x1a);
    state = executeInstruction(state, ldaxD, [{ kind: 'regPair', regPair: 'D' }]);
    expect(state.registers.A).toBe(0x42);

    // SHLD (0x22)
    state.registers.L = 0x34;
    state.registers.H = 0x12;
    const shld = getDefByOpcode(0x22);
    state = executeInstruction(state, shld, [{ kind: 'address16', value: 0x4000 }]);
    expect(state.memory[0x4000]).toBe(0x34);
    expect(state.memory[0x4001]).toBe(0x12);

    // LHLD (0x2A)
    state.registers.H = 0;
    state.registers.L = 0;
    const lhld = getDefByOpcode(0x2a);
    state = executeInstruction(state, lhld, [{ kind: 'address16', value: 0x4000 }]);
    expect(state.registers.H).toBe(0x12);
    expect(state.registers.L).toBe(0x34);

    // XCHG (0xEB)
    state.registers.D = 0xaa;
    state.registers.E = 0xbb;
    const xchg = getDefByOpcode(0xeb);
    state = executeInstruction(state, xchg, []);
    expect(state.registers.H).toBe(0xaa);
    expect(state.registers.L).toBe(0xbb);
    expect(state.registers.D).toBe(0x12);
    expect(state.registers.E).toBe(0x34);

    // XTHL (0xE3)
    state.sp = 0x8000;
    state.memory[0x8000] = 0x99;
    state.memory[0x8001] = 0x88;
    const xthl = getDefByOpcode(0xe3);
    state = executeInstruction(state, xthl, []);
    expect(state.registers.L).toBe(0x99);
    expect(state.registers.H).toBe(0x88);
    expect(state.memory[0x8000]).toBe(0xbb);
    expect(state.memory[0x8001]).toBe(0xaa);

    // SPHL (0xF9)
    state.registers.H = 0x50;
    state.registers.L = 0x00;
    const sphl = getDefByOpcode(0xf9);
    state = executeInstruction(state, sphl, []);
    expect(state.sp).toBe(0x5000);

    // PCHL (0xE9)
    const pchl = getDefByOpcode(0xe9);
    state = executeInstruction(state, pchl, []);
    expect(state.pc).toBe(0x5000);
  });

  it('Rotates and Flag Control: RLC, RRC, RAL, RAR, DAA, CMA, STC, CMC', () => {
    let state = createInitialCpuState();

    // RLC (0x07)
    state.registers.A = 0x85;
    const rlc = getDefByOpcode(0x07);
    state = executeInstruction(state, rlc, []);
    expect(state.registers.A).toBe(0x0b);
    expect(state.flags.CY).toBe(true);

    // RRC (0x0F)
    state.registers.A = 0x0b;
    const rrc = getDefByOpcode(0x0f);
    state = executeInstruction(state, rrc, []);
    expect(state.registers.A).toBe(0x85);
    expect(state.flags.CY).toBe(true);

    // RAL (0x17)
    state.registers.A = 0x85;
    state.flags.CY = false;
    const ral = getDefByOpcode(0x17);
    state = executeInstruction(state, ral, []);
    expect(state.registers.A).toBe(0x0a);
    expect(state.flags.CY).toBe(true);

    // RAR (0x1F)
    state.registers.A = 0x0a;
    state.flags.CY = true;
    const rar = getDefByOpcode(0x1f);
    state = executeInstruction(state, rar, []);
    expect(state.registers.A).toBe(0x85);
    expect(state.flags.CY).toBe(false);

    // CMA (0x2F)
    state.registers.A = 0xaa;
    const cma = getDefByOpcode(0x2f);
    state = executeInstruction(state, cma, []);
    expect(state.registers.A).toBe(0x55);

    // STC (0x37)
    const stc = getDefByOpcode(0x37);
    state = executeInstruction(state, stc, []);
    expect(state.flags.CY).toBe(true);

    // CMC (0x3F)
    const cmc = getDefByOpcode(0x3f);
    state = executeInstruction(state, cmc, []);
    expect(state.flags.CY).toBe(false);

    // DAA (0x27)
    state.registers.A = 0x0b; // BCD correction
    const daa = getDefByOpcode(0x27);
    state = executeInstruction(state, daa, []);
    expect(state.registers.A).toBe(0x11);
  });

  it('All 8 Conditional Branches (JZ, JNZ, JC, JNC, JP, JM, JPE, JPO) taken and untaken', () => {
    const branches = [
      { name: 'JNZ', op: 0xc2, flag: 'Z', val: false },
      { name: 'JZ', op: 0xca, flag: 'Z', val: true },
      { name: 'JNC', op: 0xd2, flag: 'CY', val: false },
      { name: 'JC', op: 0xda, flag: 'CY', val: true },
      { name: 'JPO', op: 0xe2, flag: 'P', val: false },
      { name: 'JPE', op: 0xea, flag: 'P', val: true },
      { name: 'JP', op: 0xf2, flag: 'S', val: false },
      { name: 'JM', op: 0xfa, flag: 'S', val: true },
    ];

    branches.forEach(({ name, op, flag, val }) => {
      const def = getDefByOpcode(op);
      expect(def.mnemonic).toBe(name);

      // Taken test
      let state = createInitialCpuState();
      state.pc = 0x0100;
      state.flags[flag as keyof typeof state.flags] = val;
      state = executeInstruction(state, def, [{ kind: 'address16', value: 0x0500 }]);
      expect(state.pc).toBe(0x0500);

      // Untaken test
      state.pc = 0x0100;
      state.flags[flag as keyof typeof state.flags] = !val;
      state = executeInstruction(state, def, [{ kind: 'address16', value: 0x0500 }]);
      expect(state.pc).toBe(0x0103);
    });
  });

  it('All 8 Conditional Calls (CNZ, CZ, CNC, CC, CPO, CPE, CP, CM) and Returns (RNZ, RZ, RNC, RC, RPO, RPE, RP, RM)', () => {
    const condCalls = [
      { callM: 'CNZ', callOp: 0xc4, retM: 'RNZ', retOp: 0xc0, flag: 'Z', val: false },
      { callM: 'CZ', callOp: 0xcc, retM: 'RZ', retOp: 0xc8, flag: 'Z', val: true },
      { callM: 'CNC', callOp: 0xd4, retM: 'RNC', retOp: 0xd0, flag: 'CY', val: false },
      { callM: 'CC', callOp: 0xdc, retM: 'RC', retOp: 0xd8, flag: 'CY', val: true },
      { callM: 'CPO', callOp: 0xe4, retM: 'RPO', retOp: 0xe0, flag: 'P', val: false },
      { callM: 'CPE', callOp: 0xec, retM: 'RPE', retOp: 0xe8, flag: 'P', val: true },
      { callM: 'CP', callOp: 0xf4, retM: 'RP', retOp: 0xf0, flag: 'S', val: false },
      { callM: 'CM', callOp: 0xfc, retM: 'RM', retOp: 0xf8, flag: 'S', val: true },
    ];

    condCalls.forEach(({ callM, callOp, retM, retOp, flag, val }) => {
      const cDef = getDefByOpcode(callOp);
      const rDef = getDefByOpcode(retOp);
      expect(cDef.mnemonic).toBe(callM);
      expect(rDef.mnemonic).toBe(retM);

      // Call Taken & Return Taken
      let state = createInitialCpuState();
      state.pc = 0x0100;
      state.sp = 0x9000;
      state.flags[flag as keyof typeof state.flags] = val;

      state = executeInstruction(state, cDef, [{ kind: 'address16', value: 0x0500 }]);
      expect(state.pc).toBe(0x0500);
      expect(state.sp).toBe(0x8ffe);

      state = executeInstruction(state, rDef, []);
      expect(state.pc).toBe(0x0103);
      expect(state.sp).toBe(0x9000);
    });
  });

  it('Machine Control: NOP, HLT, DI, EI, RIM, SIM', () => {
    let state = createInitialCpuState();

    // NOP (0x00)
    const nop = getDefByOpcode(0x00);
    state = executeInstruction(state, nop, []);
    expect(state).toBeDefined();

    // EI (0xFB)
    const ei = getDefByOpcode(0xfb);
    state = executeInstruction(state, ei, []);
    expect(state.interruptsEnabled).toBe(true);

    // DI (0xF3)
    const di = getDefByOpcode(0xf3);
    state = executeInstruction(state, di, []);
    expect(state.interruptsEnabled).toBe(false);

    // RIM (0x20) & SIM (0x30)
    const rim = getDefByOpcode(0x20);
    const sim = getDefByOpcode(0x30);
    state = executeInstruction(state, rim, []);
    state = executeInstruction(state, sim, []);
    expect(state).toBeDefined();

    // HLT (0x76)
    const hlt = getDefByOpcode(0x76);
    state = executeInstruction(state, hlt, []);
    expect(state.halted).toBe(true);
  });

  it('Edge cases: DAA AC clearing, INR/DCR CY preservation, INX/DCX flag preservation, PUSH/POP PSW', () => {
    // DAA with AC=true and low nibble 0x05 -> 0x0B (no carry out of bit 3, so AC must clear)
    let state = createInitialCpuState();
    state.registers.A = 0x15;
    state.flags.AC = true;
    const daa = getDefByOpcode(0x27);
    state = executeInstruction(state, daa, []);
    expect(state.registers.A).toBe(0x1b);
    expect(state.flags.AC).toBe(false);

    // DAA 0x9A -> 0x00 with CY=true and AC=true
    state = createInitialCpuState();
    state.registers.A = 0x9a;
    state = executeInstruction(state, daa, []);
    expect(state.registers.A).toBe(0x00);
    expect(state.flags.CY).toBe(true);
    expect(state.flags.AC).toBe(true);
    expect(state.flags.Z).toBe(true);

    // INR A (0x3C) preserves CY=true
    state = createInitialCpuState();
    state.registers.A = 0xff;
    state.flags.CY = true;
    state = executeInstruction(state, getDefByOpcode(0x3c), [{ kind: 'reg8', reg8: 'A' }]);
    expect(state.registers.A).toBe(0x00);
    expect(state.flags.Z).toBe(true);
    expect(state.flags.AC).toBe(true);
    expect(state.flags.CY).toBe(true);

    // INX H (0x23) / DCX H (0x2B) do not modify flags
    state = createInitialCpuState();
    state.registers.H = 0x00;
    state.registers.L = 0xff;
    state.flags.Z = true;
    state = executeInstruction(state, getDefByOpcode(0x23), [{ kind: 'regPair', regPair: 'H' }]);
    expect(state.registers.H).toBe(0x01);
    expect(state.registers.L).toBe(0x00);
    expect(state.flags.Z).toBe(true);

    // PUSH PSW (0xF5) & POP PSW (0xF1)
    state = createInitialCpuState();
    state.sp = 0x8000;
    state.registers.A = 0xab;
    state.flags = { S: true, Z: false, AC: true, P: false, CY: true };
    state = executeInstruction(state, getDefByOpcode(0xf5), [{ kind: 'regPair', regPair: 'PSW' }]);
    expect(state.sp).toBe(0x7ffe);
    state.registers.A = 0x00;
    state.flags = { S: false, Z: true, AC: false, P: true, CY: false };
    state = executeInstruction(state, getDefByOpcode(0xf1), [{ kind: 'regPair', regPair: 'PSW' }]);
    expect(state.registers.A).toBe(0xab);
    expect(state.flags).toEqual({ S: true, Z: false, AC: true, P: false, CY: true });
  });
});
