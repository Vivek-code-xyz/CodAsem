import { CpuFlags, CpuState } from '../../core/types';
import { RegisterName, RegisterPairName } from '../types';

/**
 * Calculate Parity Flag (true if even number of 1s in 8-bit value)
 */
export function calculateParity(val: number): boolean {
  let v = val & 0xff;
  let count = 0;
  while (v > 0) {
    if (v & 1) count++;
    v >>= 1;
  }
  return count % 2 === 0;
}

/**
 * Update 8-bit arithmetic flags (S, Z, AC, P, CY)
 */
export function updateAluFlags(
  result: number,
  carry: boolean,
  auxCarry: boolean
): CpuFlags {
  const masked = result & 0xff;
  return {
    S: (masked & 0x80) !== 0,
    Z: masked === 0,
    AC: auxCarry,
    P: calculateParity(masked),
    CY: carry,
  };
}

/**
 * Helper to get 8-bit register or memory value
 */
export function getReg8OrMem(state: CpuState, reg: RegisterName | 'M'): number {
  if (reg === 'M') {
    const hl = getRegPair(state, 'H');
    return state.memory[hl] ?? 0;
  }
  return state.registers[reg] & 0xff;
}

/**
 * Helper to set 8-bit register or memory value (Copy-on-write memory)
 */
export function setReg8OrMem(
  state: CpuState,
  reg: RegisterName | 'M',
  value: number
): CpuState {
  const maskedVal = value & 0xff;
  if (reg === 'M') {
    const hl = getRegPair(state, 'H');
    const newMemory = new Uint8Array(state.memory);
    newMemory[hl] = maskedVal;
    return {
      ...state,
      memory: newMemory,
    };
  }
  return {
    ...state,
    registers: {
      ...state.registers,
      [reg]: maskedVal,
    },
  };
}

/**
 * Get 16-bit value from register pair
 */
export function getRegPair(state: CpuState, rp: RegisterPairName): number {
  switch (rp) {
    case 'B':
      return ((state.registers.B & 0xff) << 8) | (state.registers.C & 0xff);
    case 'D':
      return ((state.registers.D & 0xff) << 8) | (state.registers.E & 0xff);
    case 'H':
      return ((state.registers.H & 0xff) << 8) | (state.registers.L & 0xff);
    case 'SP':
      return state.sp & 0xffff;
    case 'PSW': {
      const f =
        (state.flags.S ? 0x80 : 0) |
        (state.flags.Z ? 0x40 : 0) |
        (state.flags.AC ? 0x10 : 0) |
        (state.flags.P ? 0x04 : 0) |
        (state.flags.CY ? 0x01 : 0) |
        0x02; // Bit 1 is always 1 in 8085 PSW
      return ((state.registers.A & 0xff) << 8) | f;
    }
  }
}

/**
 * Set 16-bit value in register pair
 */
export function setRegPair(
  state: CpuState,
  rp: RegisterPairName,
  value: number
): CpuState {
  const val16 = value & 0xffff;
  const high = (val16 >> 8) & 0xff;
  const low = val16 & 0xff;

  switch (rp) {
    case 'B':
      return {
        ...state,
        registers: { ...state.registers, B: high, C: low },
      };
    case 'D':
      return {
        ...state,
        registers: { ...state.registers, D: high, E: low },
      };
    case 'H':
      return {
        ...state,
        registers: { ...state.registers, H: high, L: low },
      };
    case 'SP':
      return {
        ...state,
        sp: val16,
      };
    case 'PSW':
      return {
        ...state,
        registers: { ...state.registers, A: high },
        flags: {
          S: (low & 0x80) !== 0,
          Z: (low & 0x40) !== 0,
          AC: (low & 0x10) !== 0,
          P: (low & 0x04) !== 0,
          CY: (low & 0x01) !== 0,
        },
      };
  }
}

/**
 * Push 16-bit word onto CPU stack (high byte at SP-1, low byte at SP-2)
 */
export function pushWord(state: CpuState, val16: number): CpuState {
  const newSp = (state.sp - 2) & 0xffff;
  const high = (val16 >> 8) & 0xff;
  const low = val16 & 0xff;
  const newMemory = new Uint8Array(state.memory);
  newMemory[(newSp + 1) & 0xffff] = high;
  newMemory[newSp] = low;
  return {
    ...state,
    sp: newSp,
    memory: newMemory,
  };
}

/**
 * Pop 16-bit word from CPU stack (low byte at SP, high byte at SP+1)
 */
export function popWord(state: CpuState): { state: CpuState; value: number } {
  const low = state.memory[state.sp] ?? 0;
  const high = state.memory[(state.sp + 1) & 0xffff] ?? 0;
  const val16 = ((high << 8) | low) & 0xffff;
  const newSp = (state.sp + 2) & 0xffff;
  return {
    state: { ...state, sp: newSp },
    value: val16,
  };
}
