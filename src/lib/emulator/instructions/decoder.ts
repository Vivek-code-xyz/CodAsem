import { CpuRegisters } from '../core/types';
import { InstructionDef, ResolvedOperand } from './types';

const REG8_MAP: (keyof CpuRegisters | 'M')[] = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
const REGPAIR_MAP: ('B' | 'D' | 'H' | 'SP')[] = ['B', 'D', 'H', 'SP'];
const PUSH_POP_PAIR_MAP: ('B' | 'D' | 'H' | 'PSW')[] = ['B', 'D', 'H', 'PSW'];
const STAX_PAIR_MAP: ('B' | 'D')[] = ['B', 'D'];

/**
 * Pure 8085 instruction operand decoder.
 * Extracts destination/source 8-bit registers, 16-bit register pairs,
 * immediate data, and memory addresses from opcode byte and memory stream.
 */
export function decodeOperands(
  opcodeByte: number,
  def: InstructionDef,
  memory: Uint8Array,
  pc: number
): ResolvedOperand[] {
  const m = def.mnemonic.toUpperCase();
  const operands: ResolvedOperand[] = [];

  // 1. MOV dst, src (opcodes 0x40 - 0x7F except 0x76 HLT)
  if (m === 'MOV') {
    const dstIdx = (opcodeByte >> 3) & 0x07;
    const srcIdx = opcodeByte & 0x07;
    const dest = REG8_MAP[dstIdx] ?? 'A';
    const src = REG8_MAP[srcIdx] ?? 'A';
    operands.push({ kind: 'reg8', reg8: dest }, { kind: 'reg8', reg8: src });
    return operands;
  }

  // 2. MVI dst, data8 (opcodes 0x06, 0x0E, 0x16, 0x1E, 0x26, 0x2E, 0x36, 0x3E)
  if (m === 'MVI') {
    const dstIdx = (opcodeByte >> 3) & 0x07;
    const dest = REG8_MAP[dstIdx] ?? 'A';
    const imm8 = memory[(pc + 1) & 0xffff] ?? 0;
    operands.push({ kind: 'reg8', reg8: dest }, { kind: 'immediate8', value: imm8 & 0xff });
    return operands;
  }

  // 3. INR dst / DCR dst
  if (m === 'INR' || m === 'DCR') {
    const dstIdx = (opcodeByte >> 3) & 0x07;
    const dest = REG8_MAP[dstIdx] ?? 'A';
    operands.push({ kind: 'reg8', reg8: dest });
    return operands;
  }

  // 4. ALU Reg/Mem: ADD, ADC, SUB, SBB, ANA, XRA, ORA, CMP
  if (['ADD', 'ADC', 'SUB', 'SBB', 'ANA', 'XRA', 'ORA', 'CMP'].includes(m)) {
    const srcIdx = opcodeByte & 0x07;
    const src = REG8_MAP[srcIdx] ?? 'A';
    operands.push({ kind: 'reg8', reg8: src });
    return operands;
  }

  // 5. ALU Immediate: ADI, ACI, SUI, SBI, ANI, XRI, ORI, CPI
  if (['ADI', 'ACI', 'SUI', 'SBI', 'ANI', 'XRI', 'ORI', 'CPI'].includes(m)) {
    const imm8 = memory[(pc + 1) & 0xffff] ?? 0;
    operands.push({ kind: 'immediate8', value: imm8 & 0xff });
    return operands;
  }

  // 6. LXI rp, data16
  if (m === 'LXI') {
    const rpIdx = (opcodeByte >> 4) & 0x03;
    const rp = REGPAIR_MAP[rpIdx] ?? 'B';
    const low = memory[(pc + 1) & 0xffff] ?? 0;
    const high = memory[(pc + 2) & 0xffff] ?? 0;
    const val16 = ((high << 8) | low) & 0xffff;
    operands.push({ kind: 'regPair', regPair: rp }, { kind: 'immediate16', value: val16 });
    return operands;
  }

  // 7. INX rp / DCX rp / DAD rp
  if (m === 'INX' || m === 'DCX' || m === 'DAD') {
    const rpIdx = (opcodeByte >> 4) & 0x03;
    const rp = REGPAIR_MAP[rpIdx] ?? 'B';
    operands.push({ kind: 'regPair', regPair: rp });
    return operands;
  }

  // 8. PUSH rp / POP rp
  if (m === 'PUSH' || m === 'POP') {
    const rpIdx = (opcodeByte >> 4) & 0x03;
    const rp = PUSH_POP_PAIR_MAP[rpIdx] ?? 'B';
    operands.push({ kind: 'regPair', regPair: rp });
    return operands;
  }

  // 9. STAX rp / LDAX rp
  if (m === 'STAX' || m === 'LDAX') {
    const rpIdx = (opcodeByte >> 4) & 0x01;
    const rp = STAX_PAIR_MAP[rpIdx] ?? 'B';
    operands.push({ kind: 'regPair', regPair: rp });
    return operands;
  }

  // 10. IN port8 / OUT port8
  if (m === 'IN' || m === 'OUT') {
    const port8 = memory[(pc + 1) & 0xffff] ?? 0;
    operands.push({ kind: 'immediate8', value: port8 & 0xff });
    return operands;
  }

  // 10b. RST n (opcodes 0xC7, 0xCF, 0xD7, 0xDF, 0xE7, 0xEF, 0xF7, 0xFF)
  if (m === 'RST') {
    const rstNum = (opcodeByte >> 3) & 0x07;
    operands.push({ kind: 'immediate8', value: rstNum });
    return operands;
  }

  // 11. 3-byte instructions with address16: STA, LDA, SHLD, LHLD, JMP, Jcc, CALL, Ccc
  if (def.sizeBytes === 3) {
    const low = memory[(pc + 1) & 0xffff] ?? 0;
    const high = memory[(pc + 2) & 0xffff] ?? 0;
    const val16 = ((high << 8) | low) & 0xffff;
    operands.push({ kind: 'address16', value: val16 }, { kind: 'immediate16', value: val16 });
    return operands;
  }

  // 12. 2-byte instructions fallback
  if (def.sizeBytes === 2) {
    const imm8 = memory[(pc + 1) & 0xffff] ?? 0;
    operands.push({ kind: 'immediate8', value: imm8 & 0xff });
    return operands;
  }

  return operands;
}
