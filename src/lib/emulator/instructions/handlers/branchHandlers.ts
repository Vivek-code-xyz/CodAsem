import { CpuState } from '../../core/types';
import { InstructionDef, ResolvedOperand } from '../types';
import { getRegPair, pushWord, popWord } from './utils';

/**
 * Check if conditional branch/call/return condition is met
 */
function evaluateCondition(mnemonic: string, state: CpuState): boolean {
  switch (mnemonic) {
    case 'JNZ':
    case 'CNZ':
    case 'RNZ':
      return !state.flags.Z;
    case 'JZ':
    case 'CZ':
    case 'RZ':
      return state.flags.Z;
    case 'JNC':
    case 'CNC':
    case 'RNC':
      return !state.flags.CY;
    case 'JC':
    case 'CC':
    case 'RC':
      return state.flags.CY;
    case 'JPO':
    case 'CPO':
    case 'RPO':
      return !state.flags.P;
    case 'JPE':
    case 'CPE':
    case 'RPE':
      return state.flags.P;
    case 'JP':
    case 'CP':
    case 'RP':
      return !state.flags.S;
    case 'JM':
    case 'CM':
    case 'RM':
      return state.flags.S;
    default:
      return false;
  }
}

export function handleBranchUnconditional(
  state: CpuState,
  _def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const target = (operands[0]?.value ?? state.pc) & 0xffff;
  return { ...state, pc: target };
}

export function handleBranchConditional(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const conditionMet = evaluateCondition(def.mnemonic, state);
  if (conditionMet) {
    const target = (operands[0]?.value ?? state.pc) & 0xffff;
    return { ...state, pc: target };
  }
  return { ...state, pc: (state.pc + def.sizeBytes) & 0xffff };
}

export function handleCallUnconditional(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const target = (operands[0]?.value ?? state.pc) & 0xffff;
  const returnAddress = (state.pc + def.sizeBytes) & 0xffff;
  const pushedState = pushWord(state, returnAddress);
  return { ...pushedState, pc: target };
}

export function handleCallConditional(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const conditionMet = evaluateCondition(def.mnemonic, state);
  if (conditionMet) {
    const target = (operands[0]?.value ?? state.pc) & 0xffff;
    const returnAddress = (state.pc + def.sizeBytes) & 0xffff;
    const pushedState = pushWord(state, returnAddress);
    return { ...pushedState, pc: target };
  }
  return { ...state, pc: (state.pc + def.sizeBytes) & 0xffff };
}

export function handleReturnUnconditional(
  state: CpuState
): CpuState {
  const { state: poppedState, value: target } = popWord(state);
  return { ...poppedState, pc: target };
}

export function handleReturnConditional(
  state: CpuState,
  def: InstructionDef
): CpuState {
  const conditionMet = evaluateCondition(def.mnemonic, state);
  if (conditionMet) {
    const { state: poppedState, value: target } = popWord(state);
    return { ...poppedState, pc: target };
  }
  return { ...state, pc: (state.pc + def.sizeBytes) & 0xffff };
}

export function handleRestart(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const rstNum = operands[0]?.value ?? 0;
  const target = (rstNum * 8) & 0xffff;
  const returnAddress = (state.pc + def.sizeBytes) & 0xffff;
  const pushedState = pushWord(state, returnAddress);
  return { ...pushedState, pc: target };
}

export function handlePchl(
  state: CpuState
): CpuState {
  const target = getRegPair(state, 'H');
  return { ...state, pc: target };
}
