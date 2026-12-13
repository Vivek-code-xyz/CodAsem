import { INSTRUCTION_TABLE } from '../instructions/table';
import { InstructionDef } from '../instructions/types';
import { parseAssemblyNumber, tokenizeLine } from './lexer';

export interface ErrorEntry {
  line: number;
  message: string;
}

export interface ParsedInstruction {
  line: number;
  address: number;
  def?: InstructionDef;
  opcodeByte?: number;
  operandBytes: number[];
  size: number;
}

export interface SymbolTable {
  labels: Map<string, number>;
  constants: Map<string, number>;
}

export interface ParseResult {
  success: boolean;
  startAddress: number;
  instructions: ParsedInstruction[];
  symbols: SymbolTable;
  errors: ErrorEntry[];
}

const ALL_REGISTERS = new Set(['A', 'B', 'C', 'D', 'E', 'H', 'L', 'M', 'SP', 'PSW']);

/**
 * Match mnemonic and operand structure against INSTRUCTION_TABLE
 */
function findInstructionDef(
  mnemonic: string,
  operands: string[]
): { def?: InstructionDef; opcodeByte?: number; error?: string } {
  const upperMnemonic = mnemonic.toUpperCase();
  const candidates = INSTRUCTION_TABLE.filter(
    (d) => d.mnemonic.toUpperCase() === upperMnemonic
  );

  if (candidates.length === 0) {
    return {};
  }

  const def = candidates[0];
  if (!def) return {};

  const expectedOperands = def.operandPattern.length;

  if (operands.length !== expectedOperands) {
    return {
      error: `'${upperMnemonic}' instruction requires ${expectedOperands} operand(s), but only ${operands.length} provided.`,
    };
  }

  if (upperMnemonic === 'MOV') {
    const dest = operands[0]?.toUpperCase() ?? '';
    const src = operands[1]?.toUpperCase() ?? '';
    const regOrder = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    const destIdx = regOrder.indexOf(dest);
    const srcIdx = regOrder.indexOf(src);
    if (destIdx === -1 || srcIdx === -1) {
      const invalidReg = destIdx === -1 ? dest : src;
      return { error: `'${invalidReg}' is not a valid 8-bit register operand for 'MOV'.` };
    }
    const opcodeByte = 0x40 + destIdx * 8 + srcIdx;
    return { def, opcodeByte };
  }

  if (upperMnemonic === 'MVI') {
    const dest = operands[0]?.toUpperCase() ?? '';
    const regOrder = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    const destIdx = regOrder.indexOf(dest);
    if (destIdx === -1) {
      return { error: `'${dest}' is not a valid 8-bit register operand for 'MVI'.` };
    }
    const opcodeByte = 0x06 + destIdx * 8;
    return { def, opcodeByte };
  }

  if (['ADD', 'ADC', 'SUB', 'SBB', 'ANA', 'XRA', 'ORA', 'CMP'].includes(upperMnemonic)) {
    const src = operands[0]?.toUpperCase() ?? '';
    const regOrder = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    const srcIdx = regOrder.indexOf(src);
    if (srcIdx === -1) {
      return { error: `'${src}' is not a valid 8-bit register operand for '${upperMnemonic}'.` };
    }
    const baseMap: Record<string, number> = {
      ADD: 0x80,
      ADC: 0x88,
      SUB: 0x90,
      SBB: 0x98,
      ANA: 0xa0,
      XRA: 0xa8,
      ORA: 0xb0,
      CMP: 0xb8,
    };
    const opcodeByte = (baseMap[upperMnemonic] ?? 0x80) + srcIdx;
    return { def, opcodeByte };
  }

  if (['INR', 'DCR'].includes(upperMnemonic)) {
    const reg = operands[0]?.toUpperCase() ?? '';
    const regOrder = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
    const regIdx = regOrder.indexOf(reg);
    if (regIdx === -1) {
      return { error: `'${reg}' is not a valid 8-bit register operand for '${upperMnemonic}'.` };
    }
    const base = upperMnemonic === 'INR' ? 0x04 : 0x05;
    const opcodeByte = base + regIdx * 8;
    return { def, opcodeByte };
  }

  if (['INX', 'DCX', 'DAD', 'LXI'].includes(upperMnemonic)) {
    const rp = operands[0]?.toUpperCase() ?? '';
    const rpOrder = ['B', 'D', 'H', 'SP'];
    const rpIdx = rpOrder.indexOf(rp);
    if (rpIdx === -1) {
      return { error: `'${rp}' is not a valid 16-bit register pair operand (expected B, D, H, SP) for '${upperMnemonic}'.` };
    }
    let opcodeByte = def.opcodeBase;
    if (upperMnemonic === 'LXI') opcodeByte = 0x01 + rpIdx * 16;
    else if (upperMnemonic === 'INX') opcodeByte = 0x03 + rpIdx * 16;
    else if (upperMnemonic === 'DCX') opcodeByte = 0x0b + rpIdx * 16;
    else if (upperMnemonic === 'DAD') opcodeByte = 0x09 + rpIdx * 16;
    return { def, opcodeByte };
  }

  if (['PUSH', 'POP'].includes(upperMnemonic)) {
    const rp = operands[0]?.toUpperCase() ?? '';
    const rpOrder = ['B', 'D', 'H', 'PSW'];
    const rpIdx = rpOrder.indexOf(rp);
    if (rpIdx === -1) {
      return { error: `'${rp}' is not a valid register pair operand (expected B, D, H, PSW) for '${upperMnemonic}'.` };
    }
    const base = upperMnemonic === 'POP' ? 0xc1 : 0xc5;
    const opcodeByte = base + rpIdx * 16;
    return { def, opcodeByte };
  }

  if (['STAX', 'LDAX'].includes(upperMnemonic)) {
    const rp = operands[0]?.toUpperCase() ?? '';
    const rpOrder = ['B', 'D'];
    const rpIdx = rpOrder.indexOf(rp);
    if (rpIdx === -1) {
      return { error: `'${rp}' is not a valid register pair operand (expected B or D) for '${upperMnemonic}'.` };
    }
    const base = upperMnemonic === 'STAX' ? 0x02 : 0x0a;
    const opcodeByte = base + rpIdx * 16;
    return { def, opcodeByte };
  }

  if (upperMnemonic === 'RST') {
    const rstNum = parseInt(operands[0] ?? '', 10);
    if (isNaN(rstNum) || rstNum < 0 || rstNum > 7 || String(rstNum) !== operands[0]?.trim()) {
      return { error: `'${operands[0]}' is not a valid restart vector number (expected 0-7) for 'RST'.` };
    }
    const opcodeByte = 0xc7 + rstNum * 8;
    return { def, opcodeByte };
  }

  return { def, opcodeByte: def.opcodeBase };
}

/**
 * Two-pass assembly parser
 */
export function parseAssembly(sourceText: string): ParseResult {
  const lines = sourceText.split(/\r?\n/);
  const errors: ErrorEntry[] = [];
  const symbols: SymbolTable = {
    labels: new Map(),
    constants: new Map(),
  };

  let currentAddress = 0x0000;
  let startAddress = 0x0000;
  let hasSetStartAddress = false;

  // PASS 1: Symbol resolution & address calculation
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineNumber = lineIdx + 1;
    const lineText = lines[lineIdx]?.trim() ?? '';
    if (!lineText || lineText.startsWith(';')) continue;

    const tokens = tokenizeLine(lineText);
    if (tokens.length === 0) continue;

    let tokenOffset = 0;

    // Check label definition (LABEL:)
    if (tokens[0]?.type === 'label' || tokens[0]?.value.endsWith(':')) {
      const labelName = tokens[0].value.replace(':', '').trim().toUpperCase();
      if (symbols.labels.has(labelName)) {
        errors.push({
          line: lineNumber,
          message: `Line ${lineNumber}: duplicate label definition '${labelName}'.`,
        });
      } else {
        symbols.labels.set(labelName, currentAddress);
      }
      tokenOffset = 1;
    }

    // Item 1.4: EQU directive processing (e.g. COUNT EQU 05H or COUNT: EQU 05H)
    const equIdx = tokens.findIndex((t) => t.value.toUpperCase() === 'EQU');
    if (equIdx > 0) {
      const constName = tokens[equIdx - 1]?.value.replace(':', '').trim().toUpperCase() ?? '';
      const valToken = tokens[equIdx + 1];
      if (constName && valToken) {
        let numVal = parseAssemblyNumber(valToken.value);
        if (numVal === null) {
          const symName = valToken.value.toUpperCase();
          numVal = symbols.constants.get(symName) ?? null;
        }
        if (numVal !== null) {
          symbols.constants.set(constName, numVal);
        } else {
          errors.push({
            line: lineNumber,
            message: `Line ${lineNumber}: invalid value '${valToken.value}' for EQU directive.`,
          });
        }
      } else {
        errors.push({
          line: lineNumber,
          message: `Line ${lineNumber}: 'EQU' directive requires a symbol name and value.`,
        });
      }
      continue;
    }

    if (tokenOffset >= tokens.length) continue;

    const firstToken = tokens[tokenOffset];
    if (!firstToken || firstToken.type === 'comment') continue;

    const tokenVal = firstToken.value.toUpperCase();

    // Directives
    if (firstToken.type === 'directive') {
      if (tokenVal === 'ORG') {
        const addrToken = tokens[tokenOffset + 1];
        if (addrToken) {
          const parsedAddr = parseAssemblyNumber(addrToken.value);
          if (parsedAddr !== null) {
            currentAddress = parsedAddr & 0xffff;
            if (!hasSetStartAddress) {
              startAddress = currentAddress;
              hasSetStartAddress = true;
            }
          }
        }
      } else if (tokenVal === 'DB' || tokenVal === 'DW') {
        // Item 1.5: String literal sizing for DB and DW
        const rawOperands = tokens.slice(tokenOffset + 1).filter((t) => t.type !== 'comment');
        const isDW = tokenVal === 'DW';
        let totalBytes = 0;
        for (const opToken of rawOperands) {
          const val = opToken.value.trim();
          if (
            opToken.type === 'string' ||
            (val.length >= 2 &&
              ((val.startsWith("'") && val.endsWith("'")) ||
                (val.startsWith('"') && val.endsWith('"'))))
          ) {
            const strVal = val.slice(1, -1);
            totalBytes += isDW ? strVal.length * 2 : strVal.length;
          } else {
            totalBytes += isDW ? 2 : 1;
          }
        }
        // An empty DB/DW directive emits no bytes. Advancing here would make
        // every following label disagree with the bytes emitted in pass two.
        currentAddress += totalBytes;
      }
      continue;
    }

    // Opcodes
    const operandTokens = tokens.slice(tokenOffset + 1).filter((t) => t.type !== 'comment');
    const operandValues = operandTokens.map((t) => t.value.replace(',', '').trim());
    const { def, error } = findInstructionDef(firstToken.value, operandValues);

    if (def && !error) {
      currentAddress += def.sizeBytes;
    } else {
      errors.push({
        line: lineNumber,
        message: error
          ? `Line ${lineNumber}: ${error}`
          : `Line ${lineNumber}: '${firstToken.value}' is not a recognized 8085 instruction or directive.`,
      });
    }
  }

  // PASS 2: Instruction encoding & symbol substitution
  currentAddress = startAddress;
  const parsedInstructions: ParsedInstruction[] = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineNumber = lineIdx + 1;
    const lineText = lines[lineIdx]?.trim() ?? '';
    if (!lineText || lineText.startsWith(';')) continue;

    const tokens = tokenizeLine(lineText);
    if (tokens.length === 0) continue;

    // Skip EQU lines in Pass 2 (processed in Pass 1)
    if (tokens.some((t) => t.value.toUpperCase() === 'EQU')) continue;

    let tokenOffset = 0;
    if (tokens[0]?.type === 'label' || tokens[0]?.value.endsWith(':')) {
      tokenOffset = 1;
    }

    if (tokenOffset >= tokens.length) continue;

    const firstToken = tokens[tokenOffset];
    if (!firstToken || firstToken.type === 'comment') continue;

    const tokenVal = firstToken.value.toUpperCase();

    // Directives
    if (firstToken.type === 'directive') {
      if (tokenVal === 'ORG') {
        const addrToken = tokens[tokenOffset + 1];
        if (addrToken) {
          const parsedAddr = parseAssemblyNumber(addrToken.value);
          if (parsedAddr !== null) currentAddress = parsedAddr & 0xffff;
        }
      } else if (tokenVal === 'DB' || tokenVal === 'DW') {
        // Item 1.5: String literal encoding for DB and DW & Item 1.6 range validation
        const rawOperands = tokens.slice(tokenOffset + 1).filter((t) => t.type !== 'comment');
        const emittedBytes: number[] = [];
        const isDW = tokenVal === 'DW';

        for (const opToken of rawOperands) {
          const val = opToken.value.trim();
          if (
            opToken.type === 'string' ||
            (val.length >= 2 &&
              ((val.startsWith("'") && val.endsWith("'")) ||
                (val.startsWith('"') && val.endsWith('"'))))
          ) {
            const strVal = val.slice(1, -1);
            for (let c = 0; c < strVal.length; c++) {
              const charCode = strVal.charCodeAt(c);
              if (isDW) {
                emittedBytes.push(charCode & 0xff, (charCode >> 8) & 0xff);
              } else {
                emittedBytes.push(charCode & 0xff);
              }
            }
          } else {
            let numVal = parseAssemblyNumber(opToken.value);
            if (numVal === null) {
              const symName = opToken.value.toUpperCase();
              numVal = symbols.constants.get(symName) ?? symbols.labels.get(symName) ?? null;
            }
            if (numVal === null) {
              if (!errors.some((e) => e.line === lineNumber)) {
                errors.push({
                  line: lineNumber,
                  message: `Line ${lineNumber}: symbol '${opToken.value}' is referenced but never defined.`,
                });
              }
              continue;
            }

            if (isDW) {
              if (numVal < -32768 || numVal > 65535) {
                errors.push({
                  line: lineNumber,
                  message: `Line ${lineNumber}: value ${numVal} is out of 16-bit range (-32768..65535).`,
                });
              } else {
                emittedBytes.push(numVal & 0xff, (numVal >> 8) & 0xff);
              }
            } else {
              if (numVal < -128 || numVal > 255) {
                errors.push({
                  line: lineNumber,
                  message: `Line ${lineNumber}: value ${numVal} is out of 8-bit range (-128..255).`,
                });
              } else {
                emittedBytes.push(numVal & 0xff);
              }
            }
          }
        }

        parsedInstructions.push({
          line: lineNumber,
          address: currentAddress,
          operandBytes: emittedBytes,
          size: emittedBytes.length,
        });

        currentAddress += emittedBytes.length;
      }
      continue;
    }

    // Instruction lookup
    const operandTokens = tokens.slice(tokenOffset + 1).filter((t) => t.type !== 'comment');
    const operandValues = operandTokens.map((t) => t.value.replace(',', '').trim());
    const { def, opcodeByte, error } = findInstructionDef(firstToken.value, operandValues);

    if (error || !def || opcodeByte === undefined) {
      if (!errors.some((e) => e.line === lineNumber)) {
        errors.push({
          line: lineNumber,
          message: error
            ? `Line ${lineNumber}: ${error}`
            : `Line ${lineNumber}: '${firstToken.value}' is not a recognized 8085 instruction.`,
        });
      }
      continue;
    }

    const operandBytes: number[] = [];
    const expectedOperands = def.operandPattern.length;

    // Resolve immediate8 or immediate16 / address16 operands
    if (def.sizeBytes > 1) {
      const targetOperandIdx = expectedOperands > 0 ? expectedOperands - 1 : operandValues.length - 1;
      const targetOperandVal = operandValues[targetOperandIdx] ?? '';
      let numVal = parseAssemblyNumber(targetOperandVal);

      if (numVal === null) {
        const symName = targetOperandVal.toUpperCase();
        numVal = symbols.constants.get(symName) ?? symbols.labels.get(symName) ?? null;
      }

      if (numVal === null) {
        const upperTarget = targetOperandVal.toUpperCase();
        if (ALL_REGISTERS.has(upperTarget)) {
          errors.push({
            line: lineNumber,
            message: `Line ${lineNumber}: '${targetOperandVal}' is a register, but '${firstToken.value}' expects an immediate value or label address.`,
          });
        } else {
          errors.push({
            line: lineNumber,
            message: `Line ${lineNumber}: label '${targetOperandVal}' is referenced but never defined.`,
          });
        }
      } else {
        // Item 1.6 Range validation for instruction operands
        if (def.sizeBytes === 2) {
          if (numVal < -128 || numVal > 255) {
            errors.push({
              line: lineNumber,
              message: `Line ${lineNumber}: immediate value ${numVal} is out of 8-bit range (-128..255).`,
            });
          } else {
            operandBytes.push(numVal & 0xff);
          }
        } else if (def.sizeBytes === 3) {
          if (numVal < -32768 || numVal > 65535) {
            errors.push({
              line: lineNumber,
              message: `Line ${lineNumber}: address/16-bit value ${numVal} is out of 16-bit range (-32768..65535).`,
            });
          } else {
            operandBytes.push(numVal & 0xff, (numVal >> 8) & 0xff); // Low byte first, then high byte
          }
        }
      }
    }

    parsedInstructions.push({
      line: lineNumber,
      address: currentAddress,
      def,
      opcodeByte,
      operandBytes,
      size: def.sizeBytes,
    });

    currentAddress += def.sizeBytes;
  }

  return {
    success: errors.length === 0,
    startAddress,
    instructions: parsedInstructions,
    symbols,
    errors,
  };
}
