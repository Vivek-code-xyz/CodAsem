import { describe, it, expect } from 'vitest';
import { useCpuStore } from './cpuStore';
import { usePortsStore } from './portsStore';
import { useFilesStore } from './filesStore';
import { useErrorLogStore } from './errorLogStore';
import { useMemoryUiStore } from '@/features/memory/memoryUiStore';
import { assemble } from '@/lib/emulator/assembler';

describe('Store Actions & State Tests', () => {
  it('useCpuStore setRegister and writeMemoryByte operate correctly', () => {
    const store = useCpuStore.getState();
    store.setRegister('A', 0x55);
    store.setRegister('B', 0xaa);

    expect(useCpuStore.getState().registers.A).toBe(0x55);
    expect(useCpuStore.getState().registers.B).toBe(0xaa);

    store.writeMemoryByte(0x1234, 0x77);
    expect(useCpuStore.getState().memory[0x1234]).toBe(0x77);
    expect(useCpuStore.getState().touchedMemory.has(0x1234)).toBe(true);
  });

  it('useCpuStore setExecutionDelayMs updates delay correctly', () => {
    useCpuStore.getState().setExecutionDelayMs(100);
    expect(useCpuStore.getState().executionDelayMs).toBe(100);
    useCpuStore.getState().setExecutionDelayMs(50);
  });

  it('useMemoryUiStore toggleDisplayMode toggles between HEX and DEC', () => {
    useMemoryUiStore.getState().setDisplayMode('HEX');
    expect(useMemoryUiStore.getState().displayMode).toBe('HEX');

    useMemoryUiStore.getState().toggleDisplayMode();
    expect(useMemoryUiStore.getState().displayMode).toBe('DEC');

    useMemoryUiStore.getState().toggleDisplayMode();
    expect(useMemoryUiStore.getState().displayMode).toBe('HEX');
  });

  it('usePortsStore setInputValue, writeToPort, and clearPort operate correctly', () => {
    const ports = usePortsStore.getState();
    ports.setInputValue(0, 0x42);
    expect(ports.readFromPort(0)).toBe(0x42);

    ports.writeToPort(1, 0x65); // ASCII 'e'
    expect(usePortsStore.getState().ports[1]?.outputLines.length).toBeGreaterThan(0);
    expect(usePortsStore.getState().ports[1]?.outputLines[0]).toContain('0x65');

    ports.clearPort(1);
    expect(usePortsStore.getState().ports[1]?.outputLines).toHaveLength(0);

    // Dynamic ports across 00H-FFH
    ports.setInputValue(0x25, 0x3a);
    expect(ports.readFromPort(0x25)).toBe(0x3a);
    ports.writeToPort(0x80, 0x41); // ASCII 'A'
    expect(usePortsStore.getState().ports[0x80]?.outputLines[0]).toContain('0x41');
    ports.removePort(0x80);
    expect(usePortsStore.getState().ports[0x80]).toBeUndefined();
  });

  it('useCpuStore loadProgram initializes initialMemorySnapshot and configuredMemoryOverrides', () => {
    const bytes = new Uint8Array([0x3e, 0x05, 0x76]); // MVI A, 05H; HLT
    const overrides = { 0x2050: 0x42, 0x2051: 0x99 };

    useCpuStore.getState().loadProgram(bytes, 0x0800, [], {}, [], overrides);

    const state = useCpuStore.getState();
    expect(state.isAssembled).toBe(true);
    expect(state.memory[0x0800]).toBe(0x3e);
    expect(state.memory[0x2050]).toBe(0x42);
    expect(state.memory[0x2051]).toBe(0x99);
    expect(state.initialMemorySnapshot).toBeDefined();
    expect(state.initialMemorySnapshot![0x2050]).toBe(0x42);
    expect(state.configuredMemoryOverrides[0x2050]).toBe(0x42);
    expect(state.configuredMemoryOverrides[0x2051]).toBe(0x99);

    // Resetting should restore the overrides
    useCpuStore.getState().writeMemoryByte(0x2050, 0xff);
    expect(useCpuStore.getState().memory[0x2050]).toBe(0xff);

    useCpuStore.getState().reset();
    expect(useCpuStore.getState().memory[0x2050]).toBe(0x42);
  });

  it('useCpuStore applyMemorySetup updates memory and initial snapshot', () => {
    const bytes = new Uint8Array([0x00, 0x76]); // NOP; HLT
    useCpuStore.getState().loadProgram(bytes, 0x0000);

    useCpuStore.getState().applyMemorySetup({ 0x3000: 0x7a, 0x3001: 0x0b });
    const state = useCpuStore.getState();
    expect(state.memory[0x3000]).toBe(0x7a);
    expect(state.memory[0x3001]).toBe(0x0b);
    expect(state.initialMemorySnapshot![0x3000]).toBe(0x7a);
    expect(state.configuredMemoryOverrides[0x3000]).toBe(0x7a);
  });

  it('clears bytes from the prior program without clearing unrelated data on reassembly', () => {
    const store = useCpuStore.getState();
    store.loadProgram(new Uint8Array([0x3e, 0x42, 0x76]), 0x0800);
    store.applyMemorySetup({ 0x2000: 0x99 });

    useCpuStore.getState().loadProgram(new Uint8Array([0x76]), 0x0800);
    const state = useCpuStore.getState();
    expect(state.memory[0x0800]).toBe(0x76);
    expect(state.memory[0x0801]).toBe(0x00);
    expect(state.memory[0x0802]).toBe(0x00);
    expect(state.memory[0x2000]).toBe(0x99);
  });

  it('does not reject an untaken conditional return at an empty stack', () => {
    const res = assemble(`
      ORG 0800H
      RZ
      HLT
    `);
    expect(res.success).toBe(true);
    useCpuStore.getState().loadProgram(res.bytes!, res.startAddress!, res.addressMap, res.symbols, res.placedChunks);
    useCpuStore.getState().setSp(0xffff);

    expect(useCpuStore.getState().stepOnce()).toBe(true);
    expect(useCpuStore.getState().pc).toBe(0x0801);
    expect(useCpuStore.getState().halted).toBe(false);
  });

  it('Executes LDA, CMP, JNC, STA program properly storing maximum value at 2002H', () => {
    const code = `
      ORG 500
      LDA 2000H
      MOV B,A
      LDA 2001H
      CMP B
      JNC STOREA
      MOV A,B
      STOREA : STA 2002H
      HLT
    `;

    const res = assemble(code);
    expect(res.success).toBe(true);
    expect(res.bytes).toBeDefined();

    // Test Case 1: [2000H] = 50H, [2001H] = 20H -> Max should be 50H at 2002H
    const overrides1 = { 0x2000: 0x50, 0x2001: 0x20, 0x2002: 0x00 };
    useCpuStore.getState().loadProgram(
      res.bytes!,
      res.startAddress ?? 500,
      res.addressMap,
      res.symbols,
      res.placedChunks,
      overrides1
    );

    // Step until halted
    let steps = 0;
    while (!useCpuStore.getState().halted && steps < 50) {
      useCpuStore.getState().stepOnce();
      steps++;
    }

    expect(useCpuStore.getState().halted).toBe(true);
    expect(useCpuStore.getState().memory[0x2002]).toBe(0x50);
    expect(useCpuStore.getState().touchedMemory.has(0x2002)).toBe(true);

    // Test Case 2: [2000H] = 10H, [2001H] = 45H -> Max should be 45H at 2002H
    const overrides2 = { 0x2000: 0x10, 0x2001: 0x45, 0x2002: 0x00 };
    useCpuStore.getState().loadProgram(
      res.bytes!,
      res.startAddress ?? 500,
      res.addressMap,
      res.symbols,
      res.placedChunks,
      overrides2
    );

    steps = 0;
    while (!useCpuStore.getState().halted && steps < 50) {
      useCpuStore.getState().stepOnce();
      steps++;
    }

    expect(useCpuStore.getState().halted).toBe(true);
    expect(useCpuStore.getState().memory[0x2002]).toBe(0x45);
    expect(useCpuStore.getState().touchedMemory.has(0x2002)).toBe(true);
  });

  it('useCpuStore setSp updates SP and detects stack collision with program memory', () => {
    const code = `
      ORG 0800H
      PUSH B
      HLT
    `;
    const res = assemble(code);
    expect(res.success).toBe(true);

    useCpuStore.getState().loadProgram(
      res.bytes!,
      res.startAddress ?? 0x0800,
      res.addressMap,
      res.symbols,
      res.placedChunks
    );

    // Custom SP at 0x0802: PUSH B would write to 0x0801 and 0x0800 (program code)
    useCpuStore.getState().setSp(0x0802);
    expect(useCpuStore.getState().sp).toBe(0x0802);

    const ok = useCpuStore.getState().stepOnce();
    expect(ok).toBe(false);
    expect(useCpuStore.getState().halted).toBe(true);
  });

  it('useFilesStore keeps openTabIds and activeTabId consistent across open, close, and delete', () => {
    const store = useFilesStore.getState();
    const id1 = store.createFile('one.asm', 'NOP');
    const id2 = store.createFile('two.asm', 'HLT');

    expect(useFilesStore.getState().openTabIds).toContain(id1);
    expect(useFilesStore.getState().openTabIds).toContain(id2);
    expect(useFilesStore.getState().activeTabId).toBe(id2);

    // Closing tab removes from openTabIds without deleting file, and activates adjacent tab
    store.closeTab(id2);
    expect(useFilesStore.getState().openTabIds).not.toContain(id2);
    expect(useFilesStore.getState().files[id2]).toBeDefined();
    expect(useFilesStore.getState().activeTabId).toBe(id1);

    // Opening a closed file via setActiveTab re-adds it to openTabIds
    store.setActiveTab(id2);
    expect(useFilesStore.getState().openTabIds).toContain(id2);
    expect(useFilesStore.getState().activeTabId).toBe(id2);

    // Deleting file removes it from both files and openTabIds
    store.deleteFile(id2);
    expect(useFilesStore.getState().files[id2]).toBeUndefined();
    expect(useFilesStore.getState().openTabIds).not.toContain(id2);
    store.deleteFile(id1);
  });

  it('Executes multiplication loop ORG 500 / MVI B,4H / MVI C,5H / XRA A / LOOP: ADD C / DCR B / JNZ LOOP / STA 2050H / HLT / END', () => {
    const code = `
       ORG 500
       MVI B,4H
       MVI C,5H
       XRA A

LOOP:  ADD C
       DCR B
       JNZ LOOP
       STA 2050H
       HLT
       END
    `;
    const res = assemble(code);
    expect(res.errors).toEqual([]);
    expect(res.success).toBe(true);

    useCpuStore.getState().loadProgram(
      res.bytes!,
      res.startAddress ?? 500,
      res.addressMap,
      res.symbols,
      res.placedChunks
    );

    let steps = 0;
    while (!useCpuStore.getState().halted && steps < 100) {
      useCpuStore.getState().stepOnce();
      steps++;
    }

    const s = useCpuStore.getState();
    expect(s.halted).toBe(true);
    expect(s.registers.A).toBe(20); // 4 * 5 = 20 (0x14)
    expect(s.registers.B).toBe(0);
    expect(s.registers.C).toBe(5);
    expect(s.memory[0x2050]).toBe(20);
  });

  it('Isolates console errors per file and switches entries with activeFileId', () => {
    const errStore = useErrorLogStore.getState();
    errStore.setActiveFile('file-a');
    errStore.clear();
    errStore.addEntries([{ severity: 'error', message: 'Error in File A', line: 2, source: 'assembler' }]);
    expect(useErrorLogStore.getState().entries).toHaveLength(1);

    errStore.setActiveFile('file-b');
    expect(useErrorLogStore.getState().entries).toHaveLength(0);
    errStore.addEntries([{ severity: 'info', message: 'Info in File B', source: 'runtime' }]);
    expect(useErrorLogStore.getState().entries).toHaveLength(1);
    expect(useErrorLogStore.getState().entries[0]?.message).toBe('Info in File B');

    errStore.setActiveFile('file-a');
    expect(useErrorLogStore.getState().entries).toHaveLength(1);
    expect(useErrorLogStore.getState().entries[0]?.message).toBe('Error in File A');
  });

  it('Isolates post-execution snapshots per file while keeping single shared 64KB RAM consistent', () => {
    const cpu = useCpuStore.getState();
    cpu.setActiveFile('prog-1');
    const res1 = assemble('ORG 0800H\nMVI A, 33H\nSTA 2100H\nHLT');
    expect(res1.success).toBe(true);
    useCpuStore.getState().loadProgram(res1.bytes!, res1.startAddress!, res1.addressMap, res1.symbols, res1.placedChunks);
    while (!useCpuStore.getState().halted) useCpuStore.getState().stepOnce();

    expect(useCpuStore.getState().registers.A).toBe(0x33);
    expect(useCpuStore.getState().memory[0x2100]).toBe(0x33);

    // Switch to prog-2: registers/snapshot reset cleanly, but shared RAM retains 0x2100 = 0x33
    useCpuStore.getState().setActiveFile('prog-2');
    expect(useCpuStore.getState().isAssembled).toBe(false);
    expect(useCpuStore.getState().registers.A).toBe(0);
    expect(useCpuStore.getState().touchedMemory.size).toBe(0);
    expect(useCpuStore.getState().memory[0x2100]).toBe(0x33);

    // Switch back to prog-1: snapshot restores A = 0x33 and touchedMemory
    useCpuStore.getState().setActiveFile('prog-1');
    expect(useCpuStore.getState().isAssembled).toBe(true);
    expect(useCpuStore.getState().registers.A).toBe(0x33);
    expect(useCpuStore.getState().touchedMemory.has(0x2100)).toBe(true);
  });

  it('Automatically opens port popup screen when OUT executes', () => {
    usePortsStore.getState().setScreenVisible(0x05, false);
    const res = assemble('ORG 0800H\nMVI A, 41H\nOUT 05H\nHLT');
    expect(res.success).toBe(true);
    useCpuStore.getState().setActiveFile('out-test');
    useCpuStore.getState().loadProgram(res.bytes!, res.startAddress!, res.addressMap, res.symbols, res.placedChunks);
    while (!useCpuStore.getState().halted) useCpuStore.getState().stepOnce();

    const port5 = usePortsStore.getState().ports[0x05];
    expect(port5?.isVisible).toBe(true);
    expect(port5?.outputLines[0]).toContain('0x41');
  });
});
