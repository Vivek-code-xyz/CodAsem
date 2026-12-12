import { CpuRegisters } from '../core/types';

export type OperandKind = 'reg8' | 'regPair' | 'immediate8' | 'immediate16' | 'address16' | 'none';

export type InstructionGroup =
  | 'dataTransferRegReg'
  | 'dataTransferImmediate'
  | 'dataTransferMemory'
  | 'dataTransferRegPair'
  | 'aluRegOrMem'
  | 'aluImmediate'
  | 'incDecReg'
  | 'incDecRegPair'
  | 'dad'
  | 'rotate'
  | 'flagControl'
  | 'branchUnconditional'
  | 'branchConditional'
  | 'callUnconditional'
  | 'callConditional'
  | 'returnUnconditional'
  | 'returnConditional'
  | 'restart'
  | 'pchl'
  | 'stackPushPop'
  | 'xthlSphlXchg'
  | 'ioOp'
  | 'machineControl';

export interface InstructionDef {
  opcodeBase: number; // Opcode byte value (0x00 to 0xFF)
  mnemonic: string; // e.g. "ADD", "MVI", "JNZ"
  operandPattern: OperandKind[];
  sizeBytes: 1 | 2 | 3;
  cycles: number;
  group: InstructionGroup;
}

export type RegisterName = keyof CpuRegisters;
export type RegisterPairName = 'B' | 'D' | 'H' | 'SP' | 'PSW';

export interface ResolvedOperand {
  kind: OperandKind;
  reg8?: RegisterName | 'M';
  regPair?: RegisterPairName;
  value?: number; // For immediate8, immediate16, address16
}
