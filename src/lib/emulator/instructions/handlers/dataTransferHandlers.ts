import { CpuState } from '../../core/types';
import { InstructionDef, ResolvedOperand } from '../types';
import { getReg8OrMem, getRegPair, setReg8OrMem, setRegPair } from './utils';

export function handleDataTransferRegReg(
  state: CpuState,
  _def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const dest = operands[0]?.reg8 ?? 'A';
  const src = operands[1]?.reg8 ?? 'A';
  const val = getReg8OrMem(state, src);
  return setReg8OrMem(state, dest, val);
}

export function handleDataTransferImmediate(
  state: CpuState,
  _def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const dest = operands[0]?.reg8 ?? 'A';
  const val = operands[1]?.value ?? 0;
  return setReg8OrMem(state, dest, val);
}

export function handleDataTransferMemory(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const m = def.mnemonic;
  if (m === 'STAX') {
    const rp = operands[0]?.regPair ?? 'B';
    const addr = getRegPair(state, rp);
    const newMem = new Uint8Array(state.memory);
    newMem[addr] = state.registers.A & 0xff;
    return { ...state, memory: newMem };
  } else if (m === 'LDAX') {
    const rp = operands[0]?.regPair ?? 'B';
    const addr = getRegPair(state, rp);
    const val = state.memory[addr] ?? 0;
    return { ...state, registers: { ...state.registers, A: val } };
  } else if (m === 'STA') {
    const addr = (operands[0]?.value ?? 0) & 0xffff;
    const newMem = new Uint8Array(state.memory);
    newMem[addr] = state.registers.A & 0xff;
    return { ...state, memory: newMem };
  } else if (m === 'LDA') {
    const addr = (operands[0]?.value ?? 0) & 0xffff;
    const val = state.memory[addr] ?? 0;
    return { ...state, registers: { ...state.registers, A: val } };
  } else if (m === 'SHLD') {
    const addr = (operands[0]?.value ?? 0) & 0xffff;
    const newMem = new Uint8Array(state.memory);
    newMem[addr] = state.registers.L & 0xff;
    newMem[(addr + 1) & 0xffff] = state.registers.H & 0xff;
    return { ...state, memory: newMem };
  } else if (m === 'LHLD') {
    const addr = (operands[0]?.value ?? 0) & 0xffff;
    const low = state.memory[addr] ?? 0;
    const high = state.memory[(addr + 1) & 0xffff] ?? 0;
    return {
      ...state,
      registers: { ...state.registers, H: high, L: low },
    };
  }
  return state;
}

export function handleDataTransferRegPair(
  state: CpuState,
  _def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const rp = operands[0]?.regPair ?? 'B';
  const val16 = operands[1]?.value ?? 0;
  return setRegPair(state, rp, val16);
}
