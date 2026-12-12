import { CpuState } from '../../core/types';
import { InstructionDef, ResolvedOperand } from '../types';

export function handleIoOp(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  const portNum = (operands[0]?.value ?? 0) & 0xff;

  if (def.mnemonic === 'OUT') {
    const accVal = state.registers.A & 0xff;
    const newPorts = new Uint8Array(state.ports ?? new Uint8Array(256));
    newPorts[portNum] = accVal;
    return {
      ...state,
      ports: newPorts,
    };
  } else if (def.mnemonic === 'IN') {
    const ports = state.ports ?? new Uint8Array(256);
    const inVal = ports[portNum] ?? 0;
    return {
      ...state,
      registers: {
        ...state.registers,
        A: inVal & 0xff,
      },
    };
  }

  return state;
}
