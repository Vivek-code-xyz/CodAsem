import { CpuState } from '../core/types';
import { InstructionDef, ResolvedOperand } from './types';
import {
  handleDataTransferRegReg,
  handleDataTransferImmediate,
  handleDataTransferMemory,
  handleDataTransferRegPair,
} from './handlers/dataTransferHandlers';
import {
  handleAluRegOrMem,
  handleAluImmediate,
  handleIncDecReg,
  handleIncDecRegPair,
  handleDad,
  handleRotate,
  handleFlagControl,
} from './handlers/aluHandlers';
import {
  handleBranchUnconditional,
  handleBranchConditional,
  handleCallUnconditional,
  handleCallConditional,
  handleReturnUnconditional,
  handleReturnConditional,
  handleRestart,
  handlePchl,
} from './handlers/branchHandlers';
import {
  handleStackPushPop,
  handleXthlSphlXchg,
} from './handlers/stackHandlers';
import { handleIoOp } from './handlers/ioHandlers';
import { handleMachineControl } from './handlers/controlHandlers';

/**
 * Execute instruction dispatch function.
 * Single switch statement branching on def.group to invoke the pure handler.
 */
export function executeInstruction(
  state: CpuState,
  def: InstructionDef,
  operands: ResolvedOperand[]
): CpuState {
  switch (def.group) {
    case 'dataTransferRegReg':
      return handleDataTransferRegReg(state, def, operands);
    case 'dataTransferImmediate':
      return handleDataTransferImmediate(state, def, operands);
    case 'dataTransferMemory':
      return handleDataTransferMemory(state, def, operands);
    case 'dataTransferRegPair':
      return handleDataTransferRegPair(state, def, operands);
    case 'aluRegOrMem':
      return handleAluRegOrMem(state, def, operands);
    case 'aluImmediate':
      return handleAluImmediate(state, def, operands);
    case 'incDecReg':
      return handleIncDecReg(state, def, operands);
    case 'incDecRegPair':
      return handleIncDecRegPair(state, def, operands);
    case 'dad':
      return handleDad(state, def, operands);
    case 'rotate':
      return handleRotate(state, def);
    case 'flagControl':
      return handleFlagControl(state, def);
    case 'branchUnconditional':
      return handleBranchUnconditional(state, def, operands);
    case 'branchConditional':
      return handleBranchConditional(state, def, operands);
    case 'callUnconditional':
      return handleCallUnconditional(state, def, operands);
    case 'callConditional':
      return handleCallConditional(state, def, operands);
    case 'returnUnconditional':
      return handleReturnUnconditional(state);
    case 'returnConditional':
      return handleReturnConditional(state, def);
    case 'restart':
      return handleRestart(state, def, operands);
    case 'pchl':
      return handlePchl(state);
    case 'stackPushPop':
      return handleStackPushPop(state, def, operands);
    case 'xthlSphlXchg':
      return handleXthlSphlXchg(state, def);
    case 'ioOp':
      return handleIoOp(state, def, operands);
    case 'machineControl':
      return handleMachineControl(state, def);
    default:
      return state;
  }
}
