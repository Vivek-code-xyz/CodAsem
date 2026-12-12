import { CpuState } from '../../core/types';
import { InstructionDef } from '../types';

export function handleMachineControl(
  state: CpuState,
  def: InstructionDef
): CpuState {
  const m = def.mnemonic;
  if (m === 'HLT') {
    return { ...state, halted: true };
  } else if (m === 'EI') {
    return { ...state, interruptsEnabled: true };
  } else if (m === 'DI') {
    return { ...state, interruptsEnabled: false };
  } else if (m === 'NOP') {
    return state;
  } else if (m === 'RIM' || m === 'SIM') {
    // Basic stub for serial I/O / interrupt mask instructions
    return state;
  }
  return state;
}
