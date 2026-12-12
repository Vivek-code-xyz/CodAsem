import { CpuState } from '../../core/types';
import { InstructionDef, ResolvedOperand } from '../types';
import {
  calculateParity,
  getReg8OrMem,
  getRegPair,
  setReg8OrMem,
  setRegPair,
  updateAluFlags,
} from './utils';

/**
 * Universal 8-bit ALU core execution function
 */
function executeAluCore(
  op: string,
  acc: number,
  operandVal: number,
  carryIn: boolean
): { result: number; carryOut: boolean; auxCarryOut: boolean } {
  let rawResult = 0;
  let carryOut = false;
  let auxCarryOut = false;

  switch (op) {
    case 'ADD':
    case 'ADI': {
      rawResult = acc + operandVal;
      carryOut = rawResult > 0xff;
      auxCarryOut = (acc & 0x0f) + (operandVal & 0x0f) > 0x0f;
      break;
    }
    case 'ADC':
    case 'ACI': {
      const c = carryIn ? 1 : 0;
      rawResult = acc + operandVal + c;
      carryOut = rawResult > 0xff;
      auxCarryOut = (acc & 0x0f) + (operandVal & 0x0f) + c > 0x0f;
      break;
    }
    case 'SUB':
    case 'SUI':
    case 'CMP':
    case 'CPI': {
      rawResult = acc - operandVal;
      carryOut = rawResult < 0;
      auxCarryOut = (acc & 0x0f) - (operandVal & 0x0f) < 0;
      break;
    }
    case 'SBB':
    case 'SBI': {
      const c = carryIn ? 1 : 0;
      rawResult = acc - operandVal - c;
      carryOut = rawResult < 0;
      auxCarryOut = (acc & 0x0f) - (operandVal & 0x0f) - c < 0;
      break;
    }
    case 'ANA':
    case 'ANI': {
      rawResult = acc & operandVal;
      carryOut = false;
      // In 8085, ANA/ANI sets AC to 1 (or (acc|operandVal) & 0x08)
      auxCarryOut = ((acc | operandVal) & 0x08) !== 0;
      break;
    }
    case 'XRA':
    case 'XRI': {
      rawResult = acc ^ operandVal;
      carryOut = false;
      auxCarryOut = false;
      break;
    }
    case 'ORA':
    case 'ORI': {
      rawResult = acc | operandVal;
      carryOut = false;
      auxCarryOut = false;
      break;
    }
  }

  return {
    result: rawResult & 0xff,
    carryOut,
    auxCarryOut,
  };
}

export function handleAluRegOrMem(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const targetReg = operands[0]?.reg8 ?? 'A';
  const operandVal = getReg8OrMem(state, targetReg);
  const acc = state.registers.A & 0xff;
  const { result, carryOut, auxCarryOut } = executeAluCore(
    def.mnemonic,
    acc,
    operandVal,
    state.flags.CY
  );

  const flags = updateAluFlags(result, carryOut, auxCarryOut);

  if (def.mnemonic === 'CMP') {
    return { ...state, flags };
  }

  return {
    ...state,
    registers: { ...state.registers, A: result },
    flags,
  };
}

export function handleAluImmediate(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const operandVal = (operands[0]?.value ?? 0) & 0xff;
  const acc = state.registers.A & 0xff;
  const { result, carryOut, auxCarryOut } = executeAluCore(
    def.mnemonic,
    acc,
    operandVal,
    state.flags.CY
  );

  const flags = updateAluFlags(result, carryOut, auxCarryOut);

  if (def.mnemonic === 'CPI') {
    return { ...state, flags };
  }

  return {
    ...state,
    registers: { ...state.registers, A: result },
    flags,
  };
}

export function handleIncDecReg(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const reg = operands[0]?.reg8 ?? 'A';
  const current = getReg8OrMem(state, reg);
  const isInc = def.mnemonic === 'INR';
  const rawResult = isInc ? current + 1 : current - 1;
  const maskedResult = rawResult & 0xff;

  const auxCarryOut = isInc
    ? (current & 0x0f) + 1 > 0x0f
    : (current & 0x0f) - 1 < 0;

  // INR/DCR modify S, Z, AC, P; CY flag is preserved!
  const flags = {
    ...state.flags,
    S: (maskedResult & 0x80) !== 0,
    Z: maskedResult === 0,
    AC: auxCarryOut,
    P: calculateParity(maskedResult),
  };

  return setReg8OrMem({ ...state, flags }, reg, maskedResult);
}

export function handleIncDecRegPair(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const rp = operands[0]?.regPair ?? 'B';
  const current = getRegPair(state, rp);
  const isInc = def.mnemonic === 'INX';
  const nextVal = (isInc ? current + 1 : current - 1) & 0xffff;
  return setRegPair(state, rp, nextVal);
}

export function handleDad(
  state: CpuState,
  _def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const rp = operands[0]?.regPair ?? 'B';
  const hl = getRegPair(state, 'H');
  const rpVal = getRegPair(state, rp);
  const sum = hl + rpVal;
  const carryOut = sum > 0xffff;
  const nextHL = sum & 0xffff;

  return setRegPair(
    {
      ...state,
      flags: { ...state.flags, CY: carryOut },
    },
    'H',
    nextHL
  );
}

export function handleRotate(
  state: CpuState,
  def: InstructionDef
): CpuState {
  const a = state.registers.A & 0xff;
  const cy = state.flags.CY;

  if (def.mnemonic === 'RLC') {
    const bit7 = (a & 0x80) !== 0;
    const res = ((a << 1) | (bit7 ? 1 : 0)) & 0xff;
    return {
      ...state,
      registers: { ...state.registers, A: res },
      flags: { ...state.flags, CY: bit7 },
    };
  } else if (def.mnemonic === 'RRC') {
    const bit0 = (a & 0x01) !== 0;
    const res = ((a >> 1) | (bit0 ? 0x80 : 0)) & 0xff;
    return {
      ...state,
      registers: { ...state.registers, A: res },
      flags: { ...state.flags, CY: bit0 },
    };
  } else if (def.mnemonic === 'RAL') {
    const bit7 = (a & 0x80) !== 0;
    const res = ((a << 1) | (cy ? 1 : 0)) & 0xff;
    return {
      ...state,
      registers: { ...state.registers, A: res },
      flags: { ...state.flags, CY: bit7 },
    };
  } else if (def.mnemonic === 'RAR') {
    const bit0 = (a & 0x01) !== 0;
    const res = ((a >> 1) | (cy ? 0x80 : 0)) & 0xff;
    return {
      ...state,
      registers: { ...state.registers, A: res },
      flags: { ...state.flags, CY: bit0 },
    };
  } else if (def.mnemonic === 'DAA') {
    let res = a;
    let newCy = state.flags.CY;
    let newAc = false;

    if ((res & 0x0f) > 9 || state.flags.AC) {
      newAc = (res & 0x0f) + 6 > 0x0f;
      res += 6;
    }
    if (res > 0x9f || state.flags.CY) {
      res += 0x60;
      newCy = true;
    }

    const masked = res & 0xff;
    return {
      ...state,
      registers: { ...state.registers, A: masked },
      flags: {
        S: (masked & 0x80) !== 0,
        Z: masked === 0,
        AC: newAc,
        P: calculateParity(masked),
        CY: newCy,
      },
    };
  }

  return state;
}

export function handleFlagControl(
  state: CpuState,
  def: InstructionDef
): CpuState {
  const m = def.mnemonic;
  if (m === 'CMA') {
    const res = (~state.registers.A) & 0xff;
    return {
      ...state,
      registers: { ...state.registers, A: res },
    };
  } else if (m === 'STC') {
    return {
      ...state,
      flags: { ...state.flags, CY: true },
    };
  } else if (m === 'CMC') {
    return {
      ...state,
      flags: { ...state.flags, CY: !state.flags.CY },
    };
  }
  return state;
}
