import { CpuState } from '../../core/types';
import { InstructionDef, ResolvedOperand } from '../types';
import { getRegPair, setRegPair, pushWord, popWord } from './utils';

export function handleStackPushPop(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const rp = operands[0]?.regPair ?? 'B';

  if (def.mnemonic === 'PUSH') {
    const val16 = getRegPair(state, rp);
    return pushWord(state, val16);
  } else if (def.mnemonic === 'POP') {
    const { state: poppedState, value: val16 } = popWord(state);
    return setRegPair(poppedState, rp, val16);
  }

  return state;
}

export function handleXthlSphlXchg(
  state: CpuState,
  def: InstructionDef
): CpuState {
  const m = def.mnemonic;
  if (m === 'XCHG') {
    const d = state.registers.D;
    const e = state.registers.E;
    const h = state.registers.H;
    const l = state.registers.L;
    return {
      ...state,
      registers: {
        ...state.registers,
        H: d,
        L: e,
        D: h,
        E: l,
      },
    };
  } else if (m === 'SPHL') {
    const hl = getRegPair(state, 'H');
    return {
      ...state,
      sp: hl,
    };
  } else if (m === 'XTHL') {
    const lowMem = state.memory[state.sp] ?? 0;
    const highMem = state.memory[(state.sp + 1) & 0xffff] ?? 0;
    const l = state.registers.L;
    const h = state.registers.H;

    const newMem = new Uint8Array(state.memory);
    newMem[state.sp] = l;
    newMem[(state.sp + 1) & 0xffff] = h;

    return {
      ...state,
      registers: {
        ...state.registers,
        L: lowMem,
        H: highMem,
      },
      memory: newMem,
    };
  }
  return state;
}
