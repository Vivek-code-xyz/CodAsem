import { describe, it, expect } from 'vitest';
import { assemble } from './index';
import { formatAssemblyCode } from './formatter';
import { useErrorLogStore } from '@/stores/errorLogStore';

describe('8085 Assembler Tests', () => {
  it('Assembles a valid short program correctly', () => {
    const code = `
      MVI A, 05H
      MVI B, 03H
      ADD B
      HLT
    `;
    const result = assemble(code);
    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.bytes).toBeDefined();

    // MVI A, 05H -> 3E 05
    // MVI B, 03H -> 06 03
    // ADD B -> 80
    // HLT -> 76
    const expected = [0x3e, 0x05, 0x06, 0x03, 0x80, 0x76];
    expect(Array.from(result.bytes!)).toEqual(expected);
  });

  it('Reports error for an undefined label reference with exact line number', () => {
    const code = `
      MVI A, 05H
      JMP NON_EXISTENT_LABEL
      HLT
    `;
    const result = assemble(code);
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]?.line).toBe(3);
    expect(result.errors[0]?.message).toContain("label 'NON_EXISTENT_LABEL' is referenced but never defined");
  });

  it('Reports error for an unrecognized mnemonic with exact line number', () => {
    const code = `
      MVI A, 05H
      INVALID_OPCODE B, C
      HLT
    `;
    const result = assemble(code);
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]?.line).toBe(3);
    expect(result.errors[0]?.message).toContain("'INVALID_OPCODE' is not a recognized 8085 instruction");
  });

  it('ORG directive correctly shifts subsequent addresses', () => {
    const code = `
      ORG 2000H
      MVI A, 0AH
      HLT
    `;
    const result = assemble(code);
    expect(result.success).toBe(true);
    expect(result.startAddress).toBe(0x2000);
    expect(result.addressMap).toBeDefined();
    expect(result.addressMap![0]?.address).toBe(0x2000);
  });

  it('Labels and backward jumps assemble correctly', () => {
    const code = `
      MVI A, 05H
      LOOP: DCR A
      JNZ LOOP
      HLT
    `;
    const result = assemble(code);
    expect(result.success).toBe(true);
    const bytes = Array.from(result.bytes!);

    // MVI A, 05 -> 3E 05 (2 bytes, at 0000)
    // LOOP: DCR A -> 3D (1 byte, at 0002)
    // JNZ LOOP -> C2 02 00 (3 bytes, jump to 0002)
    // HLT -> 76
    expect(bytes[0]).toBe(0x3e);
    expect(bytes[1]).toBe(0x05);
    expect(bytes[2]).toBe(0x3d);
    expect(bytes[3]).toBe(0xc2);
    expect(bytes[4]).toBe(0x02);
    expect(bytes[5]).toBe(0x00);
    expect(bytes[6]).toBe(0x76);
  });

  it('Distinguishes registers from undefined labels in error messages', () => {
    const code = `
      MVI B
      MVI B, C
      JMP B
    `;
    const result = assemble(code);
    expect(result.success).toBe(false);
    expect(result.errors.length).toBe(3);

    // MVI B -> missing 2nd operand
    expect(result.errors[0]?.message).toContain("'MVI' instruction requires 2 operand(s), but only 1 provided");

    // MVI B, C -> C is a register
    expect(result.errors[1]?.message).toContain("'C' is a register, but 'MVI' expects an immediate value or label address");

    // JMP B -> B is a register
    expect(result.errors[2]?.message).toContain("'B' is a register, but 'JMP' expects an immediate value or label address");
  });

  it('RST 0 through RST 7 assemble to correct opcode bytes', () => {
    const expectedOpcodes = [0xc7, 0xcf, 0xd7, 0xdf, 0xe7, 0xef, 0xf7, 0xff];
    expectedOpcodes.forEach((op, index) => {
      const res = assemble(`RST ${index}`);
      expect(res.success).toBe(true);
      expect(res.bytes![0]).toBe(op);
    });
  });

  it('Rejects invalid register operands and stray extra operands with errors', () => {
    const code = `
      MOV Q, R
      INR Z
      LXI XY, 0500H
      MOV A, B, C
      RST 8
    `;
    const res = assemble(code);
    expect(res.success).toBe(false);
    expect(res.errors.length).toBe(5);

    expect(res.errors[0]?.message).toContain("'Q' is not a valid 8-bit register operand");
    expect(res.errors[1]?.message).toContain("'Z' is not a valid 8-bit register operand");
    expect(res.errors[2]?.message).toContain("'XY' is not a valid 16-bit register pair operand");
    expect(res.errors[3]?.message).toContain("'MOV' instruction requires 2 operand(s), but only 3 provided");
    expect(res.errors[4]?.message).toContain("'8' is not a valid restart vector number");
  });

  it('Multi-ORG program produces correct placedChunks for memory placement', () => {
    const code = `
      ORG 0000H
      MVI A, 05H
      ORG 0034H
      INR A
      HLT
    `;
    const res = assemble(code);
    expect(res.success).toBe(true);
    expect(res.placedChunks).toBeDefined();
    expect(res.placedChunks).toHaveLength(3);

    // MVI A, 05H at 0x0000
    expect(res.placedChunks![0]?.address).toBe(0x0000);
    expect(res.placedChunks![0]?.bytes).toEqual([0x3e, 0x05]);

    // INR A at 0x0034
    expect(res.placedChunks![1]?.address).toBe(0x0034);
    expect(res.placedChunks![1]?.bytes).toEqual([0x3c]);

    // HLT at 0x0035
    expect(res.placedChunks![2]?.address).toBe(0x0035);
    expect(res.placedChunks![2]?.bytes).toEqual([0x76]);
  });

  it('EQU directive works for NAME EQU value syntax without requiring colon', () => {
    const code = `
      COUNT EQU 05H
      MVI A, COUNT
      HLT
    `;
    const res = assemble(code);
    expect(res.success).toBe(true);
    expect(res.symbols?.['COUNT']).toBe(0x05);
    expect(res.bytes![1]).toBe(0x05);
  });

  it('DB directive correctly tokenizes and encodes string literal operands', () => {
    const code = `
      DB 'HELLO'
    `;
    const res = assemble(code);
    expect(res.success).toBe(true);
    expect(Array.from(res.bytes!)).toEqual([0x48, 0x45, 0x4c, 0x4c, 0x4f]);
  });

  it('does not advance labels for an empty DB directive', () => {
    const res = assemble(`
      DB
      NEXT: HLT
    `);
    expect(res.success).toBe(true);
    expect(res.symbols?.NEXT).toBe(0);
    expect(res.addressMap?.[0]?.address).toBe(0);
  });

  it('Numeric operands out of range produce clear syntax errors', () => {
    const code = `
      MVI A, 999
      LXI B, 70000
      DB 300
    `;
    const res = assemble(code);
    expect(res.success).toBe(false);
    expect(res.errors.length).toBe(3);
    expect(res.errors[0]?.message).toContain('out of 8-bit range');
    expect(res.errors[1]?.message).toContain('out of 16-bit range');
    expect(res.errors[2]?.message).toContain('out of 8-bit range');
  });

  it('Error log store clearBySource("assembler") preserves runtime errors', () => {
    useErrorLogStore.getState().clear();
    useErrorLogStore.getState().addEntries([
      { severity: 'error', message: 'Assembler syntax error', source: 'assembler' },
      { severity: 'error', message: 'Stack underflow', source: 'runtime' },
    ]);

    expect(useErrorLogStore.getState().entries).toHaveLength(2);
    useErrorLogStore.getState().clear('assembler');

    const remaining = useErrorLogStore.getState().entries;
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.source).toBe('runtime');
    expect(remaining[0]?.message).toBe('Stack underflow');
  });

  it('Duplicate label definitions produce clear syntax errors', () => {
    const code = `
      LOOP: MVI A, 05H
      LOOP: INR A
    `;
    const res = assemble(code);
    expect(res.success).toBe(false);
    expect(res.errors[0]?.message).toContain("duplicate label definition 'LOOP'");
  });

  it('formatAssemblyCode formats code with tight 2-space column spacing and normalizes label colon', () => {
    const raw = `
LXI H, 4050H
MVI B, 08H
LOOP : INR M
INX H
DCR B
JNZ LOOP ; Loop until B is zero
HLT
`;
    const formatted = formatAssemblyCode(raw);
    expect(formatted).toContain('LOOP:  INR M');
    expect(formatted).toContain('; Loop until B is zero');
    expect(formatted).not.toContain('LOOP :');
  });

  it('formatAssemblyCode converts code and labels to uppercase while preserving string literals and comments', () => {
    const raw = `
start:  mvi a, 05h  ; initialize accumulator with 5
        mvi b, 03h  ; initialize register b
        add b
        db 'hello world'  ; db string with lowercase
        hlt
`;
    const formatted = formatAssemblyCode(raw);
    expect(formatted).toContain('START:  MVI A, 05H        ; initialize accumulator with 5');
    expect(formatted).toContain('        MVI B, 03H        ; initialize register b');
    expect(formatted).toContain('        ADD B');
    expect(formatted).toContain("        DB 'hello world'  ; db string with lowercase");
    expect(formatted).toContain('        HLT');
  });

  it('Assembles STAX B, STAX D, LDAX B, LDAX D with correct opcodes', () => {
    const code = `
      STAX B
      STAX D
      LDAX B
      LDAX D
    `;
    const res = assemble(code);
    expect(res.success).toBe(true);
    expect(Array.from(res.bytes!)).toEqual([0x02, 0x12, 0x0a, 0x1a]);
  });

  it('Assembles all branch, call, and return instructions cleanly', () => {
    const code = `
      JMP 2000H
      JC 2000H
      JNC 2000H
      JZ 2000H
      JNZ 2000H
      JP 2000H
      JM 2000H
      JPE 2000H
      JPO 2000H
      CALL 2000H
      CC 2000H
      CNC 2000H
      CZ 2000H
      CNZ 2000H
      CP 2000H
      CM 2000H
      CPE 2000H
      CPO 2000H
      RET
      RC
      RNC
      RZ
      RNZ
      RP
      RM
      RPE
      RPO
    `;
    const res = assemble(code);
    expect(res.success).toBe(true);
    expect(res.errors).toHaveLength(0);
  });
});
