import { create } from 'zustand';
import { CpuRegisters, CpuState, createInitialCpuState } from '@/lib/emulator/core/types';
import { INSTRUCTION_TABLE } from '@/lib/emulator/instructions/table';
import { executeInstruction } from '@/lib/emulator/instructions/dispatch';
import { decodeOperands } from '@/lib/emulator/instructions/decoder';
import { useErrorLogStore } from './errorLogStore';
import { usePortsStore, PortNumber } from './portsStore';

export interface AddressMapEntry {
  address: number;
  sourceLine: number;
}

export interface PlacedChunk {
  address: number;
  bytes: number[];
}

export interface CustomMemoryRow {
  address: number;
  label: string;
}

export interface FileMemorySetup {
  overrides: Record<number, number>;
  customRows: CustomMemoryRow[];
}

export interface FileExecutionSnapshot {
  registers: CpuState['registers'];
  flags: CpuState['flags'];
  pc: number;
  sp: number;
  halted: boolean;
  memory: Uint8Array;
  loadedBytes: Uint8Array | null;
  placedChunks: PlacedChunk[];
  startAddress: number;
  addressMap: AddressMapEntry[];
  symbols: Record<string, number>;
  isAssembled: boolean;
  touchedMemory: Set<number>;
  initialMemorySnapshot: Uint8Array | null;
  configuredMemoryOverrides: Record<number, number>;
}

const DEFAULT_FILE_KEY = '__global__';

function buildSnapshotFromState(state: CpuStoreState): FileExecutionSnapshot {
  return {
    registers: { ...state.registers },
    flags: { ...state.flags },
    pc: state.pc,
    sp: state.sp,
    halted: state.halted,
    memory: new Uint8Array(state.memory),
    loadedBytes: state.loadedBytes ? new Uint8Array(state.loadedBytes) : null,
    placedChunks: state.placedChunks,
    startAddress: state.startAddress,
    addressMap: state.addressMap,
    symbols: state.symbols,
    isAssembled: state.isAssembled,
    touchedMemory: new Set(state.touchedMemory),
    initialMemorySnapshot: state.initialMemorySnapshot ? new Uint8Array(state.initialMemorySnapshot) : null,
    configuredMemoryOverrides: { ...state.configuredMemoryOverrides },
  };
}

interface CpuStoreState extends CpuState {
  activeFileId: string;
  snapshotsByFile: Record<string, FileExecutionSnapshot>;
  memorySetupByFile: Record<string, FileMemorySetup>;
  loadedBytes: Uint8Array | null;
  placedChunks: PlacedChunk[];
  startAddress: number;
  addressMap: AddressMapEntry[];
  symbols: Record<string, number>;
  isAssembled: boolean;
  isRunning: boolean;
  executionDelayMs: number;
  touchedMemory: Set<number>;
  initialMemorySnapshot: Uint8Array | null;
  configuredMemoryOverrides: Record<number, number>;
  executingLineCallback: ((line: number | null) => void) | null;

  // Actions
  /** Switch active file context, isolating snapshots & CPU state per file */
  setActiveFile: (fileId: string | null) => void;
  /** Persist pre-execution overrides & custom rows for a specific file */
  saveMemorySetupForFile: (fileId: string, overrides: Record<number, number>, customRows: CustomMemoryRow[]) => void;
  /** Remove stored snapshots & memory setup when a file is deleted */
  removeFileState: (fileId: string) => void;
  /** Load assembled program bytes into CPU memory and setup address mapping */
  loadProgram: (
    bytes: Uint8Array,
    startAddress: number,
    addressMap?: AddressMapEntry[],
    symbols?: Record<string, number>,
    placedChunks?: PlacedChunk[],
    initialOverrides?: Record<number, number>
  ) => void;
  /** Apply custom memory overrides and update initial memory snapshot */
  applyMemorySetup: (overrides: Record<number, number>) => void;
  /** Set assembly state boolean flag */
  setIsAssembled: (val: boolean) => void;
  /** Set execution step delay in milliseconds */
  setExecutionDelayMs: (delay: number) => void;
  /** Register callback for active executing line highlighting */
  setExecutingLineCallback: (cb: ((line: number | null) => void) | null) => void;
  /** Reset CPU registers, flags, SP, and restore initial program memory */
  reset: () => void;
  /** Manually edit a single memory cell byte */
  writeMemoryByte: (addr: number, value: number) => void;
  /** Manually set CPU register value */
  setRegister: (reg: keyof CpuRegisters, value: number) => void;
  /** Manually set 16-bit Stack Pointer (SP) value */
  setSp: (value: number) => void;
  /** Execute single 8085 instruction step */
  stepOnce: () => boolean;
  /** Start continuous execution loop */
  run: () => void;
  /** Pause continuous execution loop */
  pause: () => void;
}

let runTimerHandle: NodeJS.Timeout | null = null;

function conditionalStackOperationWillExecute(mnemonic: string, flags: CpuState['flags']): boolean {
  switch (mnemonic) {
    case 'CNZ': case 'RNZ': return !flags.Z;
    case 'CZ': case 'RZ': return flags.Z;
    case 'CNC': case 'RNC': return !flags.CY;
    case 'CC': case 'RC': return flags.CY;
    case 'CPO': case 'RPO': return !flags.P;
    case 'CPE': case 'RPE': return flags.P;
    case 'CP': case 'RP': return !flags.S;
    case 'CM': case 'RM': return flags.S;
    default: return true;
  }
}

export const useCpuStore = create<CpuStoreState>((set, get) => ({
  ...createInitialCpuState(),
  activeFileId: DEFAULT_FILE_KEY,
  snapshotsByFile: {},
  memorySetupByFile: {},
  loadedBytes: null,
  placedChunks: [],
  startAddress: 0x0000,
  addressMap: [],
  symbols: {},
  isAssembled: false,
  isRunning: false,
  executionDelayMs: 50,
  touchedMemory: new Set<number>(),
  initialMemorySnapshot: null,
  configuredMemoryOverrides: {},
  executingLineCallback: null,

  setActiveFile: (fileId) => {
    const nextKey = fileId || DEFAULT_FILE_KEY;
    if (get().activeFileId === nextKey) return;

    if (runTimerHandle) {
      clearInterval(runTimerHandle);
      runTimerHandle = null;
    }

    set((state) => {
      const updatedSnapshots = { ...state.snapshotsByFile };
      if (state.isAssembled || state.loadedBytes !== null || state.touchedMemory.size > 0) {
        updatedSnapshots[state.activeFileId] = buildSnapshotFromState(state);
      }

      state.executingLineCallback?.(null);

      const targetSnap = updatedSnapshots[nextKey];
      if (targetSnap) {
        return {
          activeFileId: nextKey,
          snapshotsByFile: updatedSnapshots,
          isRunning: false,
          registers: { ...targetSnap.registers },
          flags: { ...targetSnap.flags },
          pc: targetSnap.pc,
          sp: targetSnap.sp,
          halted: targetSnap.halted,
          // Keep single shared 64KB RAM consistent across files
          memory: state.memory,
          loadedBytes: targetSnap.loadedBytes ? new Uint8Array(targetSnap.loadedBytes) : null,
          placedChunks: targetSnap.placedChunks,
          startAddress: targetSnap.startAddress,
          addressMap: targetSnap.addressMap,
          symbols: targetSnap.symbols,
          isAssembled: targetSnap.isAssembled,
          touchedMemory: new Set(targetSnap.touchedMemory),
          initialMemorySnapshot: targetSnap.initialMemorySnapshot
            ? new Uint8Array(targetSnap.initialMemorySnapshot)
            : null,
          configuredMemoryOverrides: { ...targetSnap.configuredMemoryOverrides },
        };
      }

      const fresh = createInitialCpuState();
      return {
        ...fresh,
        activeFileId: nextKey,
        snapshotsByFile: updatedSnapshots,
        isRunning: false,
        // Keep single shared 64KB RAM consistent across files
        memory: state.memory,
        loadedBytes: null,
        placedChunks: [],
        startAddress: 0x0000,
        addressMap: [],
        symbols: {},
        isAssembled: false,
        touchedMemory: new Set<number>(),
        initialMemorySnapshot: null,
        configuredMemoryOverrides: {},
      };
    });
  },

  saveMemorySetupForFile: (fileId, overrides, customRows) => {
    const key = fileId || DEFAULT_FILE_KEY;
    set((state) => ({
      memorySetupByFile: {
        ...state.memorySetupByFile,
        [key]: { overrides: { ...overrides }, customRows: [...customRows] },
      },
    }));
  },

  removeFileState: (fileId) => {
    set((state) => {
      const nextSnaps = { ...state.snapshotsByFile };
      delete nextSnaps[fileId];
      const nextSetup = { ...state.memorySetupByFile };
      delete nextSetup[fileId];
      return {
        snapshotsByFile: nextSnaps,
        memorySetupByFile: nextSetup,
      };
    });
  },

  setExecutionDelayMs: (delay) => set({ executionDelayMs: delay }),

  loadProgram: (bytes, startAddress, addressMap = [], symbols = {}, placedChunks = [], initialOverrides = {}) => {
    set((state) => {
      const newMemory = new Uint8Array(state.memory);
      const start = startAddress & 0xffff;

      // Keep user data, but remove the previously loaded program first. Without
      // this, assembling a shorter/repositioned program can execute stale bytes.
      if (state.placedChunks.length > 0) {
        state.placedChunks.forEach((chunk) => {
          chunk.bytes.forEach((_, idx) => {
            newMemory[(chunk.address + idx) & 0xffff] = 0;
          });
        });
      } else if (state.loadedBytes) {
        state.loadedBytes.forEach((_, idx) => {
          newMemory[(state.startAddress + idx) & 0xffff] = 0;
        });
      }

      if (placedChunks && placedChunks.length > 0) {
        placedChunks.forEach((chunk) => {
          chunk.bytes.forEach((b, idx) => {
            const addr = (chunk.address + idx) & 0xffff;
            newMemory[addr] = b & 0xff;
          });
        });
      } else {
        bytes.forEach((b, idx) => {
          const addr = (start + idx) & 0xffff;
          newMemory[addr] = b & 0xff;
        });
      }

      const codeAddrSet = new Set<number>();
      if (addressMap) {
        addressMap.forEach((m) => codeAddrSet.add(m.address));
      }
      if (placedChunks) {
        placedChunks.forEach((chunk) => {
          chunk.bytes.forEach((_, idx) => {
            codeAddrSet.add((chunk.address + idx) & 0xffff);
          });
        });
      }

      const dataOverrides: Record<number, number> = {};
      if (initialOverrides) {
        Object.entries(initialOverrides).forEach(([addrStr, val]) => {
          const addr = Number(addrStr) & 0xffff;
          newMemory[addr] = Number(val) & 0xff;
          if (!codeAddrSet.has(addr)) {
            dataOverrides[addr] = Number(val) & 0xff;
          }
        });
      }

      const nextPartial = {
        memory: newMemory,
        loadedBytes: bytes,
        placedChunks,
        startAddress: start,
        addressMap,
        symbols,
        isAssembled: true,
        pc: start,
        sp: 0xffff,
        halted: false,
        isRunning: false,
        registers: createInitialCpuState().registers,
        flags: createInitialCpuState().flags,
        touchedMemory: new Set<number>(),
        initialMemorySnapshot: new Uint8Array(newMemory),
        configuredMemoryOverrides: dataOverrides,
      };

      const merged = { ...state, ...nextPartial };
      return {
        ...nextPartial,
        snapshotsByFile: {
          ...state.snapshotsByFile,
          [state.activeFileId]: buildSnapshotFromState(merged),
        },
      };
    });
  },

  applyMemorySetup: (overrides) => {
    set((state) => {
      const newMemory = new Uint8Array(state.memory);
      Object.entries(overrides).forEach(([addrStr, val]) => {
        const addr = Number(addrStr) & 0xffff;
        newMemory[addr] = Number(val) & 0xff;
      });

      return {
        memory: newMemory,
        configuredMemoryOverrides: { ...state.configuredMemoryOverrides, ...overrides },
        initialMemorySnapshot: new Uint8Array(newMemory),
      };
    });
  },

  setIsAssembled: (val) =>
    set((state) => {
      const merged = { ...state, isAssembled: val };
      return {
        isAssembled: val,
        snapshotsByFile: {
          ...state.snapshotsByFile,
          [state.activeFileId]: buildSnapshotFromState(merged),
        },
      };
    }),

  setExecutingLineCallback: (cb) => set({ executingLineCallback: cb }),

  reset: () => {
    if (runTimerHandle) {
      clearInterval(runTimerHandle);
      runTimerHandle = null;
    }
    set((state) => {
      const initialState = createInitialCpuState();
      let newMemory: Uint8Array;

      if (state.initialMemorySnapshot) {
        newMemory = new Uint8Array(state.initialMemorySnapshot);
      } else {
        newMemory = new Uint8Array(initialState.memory);
        if (state.placedChunks && state.placedChunks.length > 0) {
          state.placedChunks.forEach((chunk) => {
            chunk.bytes.forEach((b, idx) => {
              const addr = (chunk.address + idx) & 0xffff;
              newMemory[addr] = b & 0xff;
            });
          });
        } else if (state.loadedBytes && state.loadedBytes.length > 0) {
          state.loadedBytes.forEach((b, idx) => {
            const addr = (state.startAddress + idx) & 0xffff;
            newMemory[addr] = b & 0xff;
          });
        }
      }

      state.executingLineCallback?.(null);

      const nextPartial = {
        ...initialState,
        memory: newMemory,
        loadedBytes: state.loadedBytes,
        placedChunks: state.placedChunks,
        startAddress: state.startAddress,
        addressMap: state.addressMap,
        symbols: state.symbols,
        isAssembled: state.isAssembled,
        pc: state.startAddress,
        isRunning: false,
        touchedMemory: new Set<number>(),
        initialMemorySnapshot: state.initialMemorySnapshot ? new Uint8Array(state.initialMemorySnapshot) : new Uint8Array(newMemory),
        configuredMemoryOverrides: state.configuredMemoryOverrides,
      };
      const merged = { ...state, ...nextPartial };
      return {
        ...nextPartial,
        snapshotsByFile: {
          ...state.snapshotsByFile,
          [state.activeFileId]: buildSnapshotFromState(merged),
        },
      };
    });
  },

  writeMemoryByte: (addr, value) => {
    if (addr < 0 || addr > 65535) {
      useErrorLogStore.getState().addEntries([
        {
          severity: 'error',
          message: `Memory write boundary error: Attempted to write to address 0x${addr.toString(16).toUpperCase()} out of valid 0x0000-0xFFFF range.`,
          source: 'runtime',
        },
      ]);
      return;
    }

    set((state) => {
      const maskedAddr = addr & 0xffff;
      const maskedVal = value & 0xff;
      const newMemory = new Uint8Array(state.memory);
      newMemory[maskedAddr] = maskedVal;

      const newTouched = new Set(state.touchedMemory);
      newTouched.add(maskedAddr);

      return {
        memory: newMemory,
        touchedMemory: newTouched,
      };
    });
  },

  setRegister: (reg, value) => {
    set((state) => ({
      registers: {
        ...state.registers,
        [reg]: value & 0xff,
      },
    }));
  },

  setSp: (value) => {
    set({ sp: value & 0xffff });
  },

  stepOnce: () => {
    const state = get();
    if (state.halted || !state.isAssembled) return false;

    const currentPc = state.pc & 0xffff;
    const opcodeByte = state.memory[currentPc] ?? 0x00;

    const def = INSTRUCTION_TABLE.find((d) => d.opcodeBase === opcodeByte);
    if (!def) {
      const entry = state.addressMap.find((m) => m.address === currentPc);
      useErrorLogStore.getState().addEntries([
        {
          severity: 'error',
          message: `CPU Execution error: Unrecognized opcode byte 0x${opcodeByte.toString(16).padStart(2, '0').toUpperCase()} at address 0x${currentPc.toString(16).padStart(4, '0').toUpperCase()}.`,
          line: entry?.sourceLine,
          source: 'runtime',
        },
      ]);
      set({ halted: true, isRunning: false });
      return false;
    }

    // Check for POP / RET stack underflow
    const conditionalStackOperation = conditionalStackOperationWillExecute(def.mnemonic, state.flags);
    if (['POP', 'RET', 'RZ', 'RNZ', 'RC', 'RNC', 'RPO', 'RPE', 'RP', 'RM'].includes(def.mnemonic) && conditionalStackOperation) {
      if (state.sp >= 0xffff) {
        const entry = state.addressMap.find((m) => m.address === currentPc);
        useErrorLogStore.getState().addEntries([
          {
            severity: 'error',
            message: `Stack pointer underflow: ${def.mnemonic} attempted with Stack Pointer (SP) at top of stack (0xFFFF).`,
            line: entry?.sourceLine,
            source: 'runtime',
          },
        ]);
        set({ halted: true, isRunning: false });
        return false;
      }
    }

    // Check for PUSH / CALL / RST stack overflow & program memory collision
    if (['PUSH', 'CALL', 'CNZ', 'CZ', 'CNC', 'CC', 'CPO', 'CPE', 'CP', 'CM', 'RST'].includes(def.mnemonic) && conditionalStackOperation) {
      if (state.sp < 0x0002) {
        const entry = state.addressMap.find((m) => m.address === currentPc);
        useErrorLogStore.getState().addEntries([
          {
            severity: 'error',
            message: `Stack pointer overflow: ${def.mnemonic} attempted with Stack Pointer (SP) near bottom of memory (0x${state.sp.toString(16).padStart(4, '0').toUpperCase()}).`,
            line: entry?.sourceLine,
            source: 'runtime',
          },
        ]);
        set({ halted: true, isRunning: false });
        return false;
      }

      const writeHighAddr = (state.sp - 1) & 0xffff;
      const writeLowAddr = (state.sp - 2) & 0xffff;
      const programAddrs = new Set<number>();
      state.placedChunks.forEach((chunk) => {
        chunk.bytes.forEach((_, idx) => {
          programAddrs.add((chunk.address + idx) & 0xffff);
        });
      });

      const collidedAddr = programAddrs.has(writeLowAddr)
        ? writeLowAddr
        : programAddrs.has(writeHighAddr)
          ? writeHighAddr
          : null;

      if (collidedAddr !== null) {
        const entry = state.addressMap.find((m) => m.address === currentPc);
        useErrorLogStore.getState().addEntries([
          {
            severity: 'error',
            message: `Stack collision: ${def.mnemonic} at SP=0x${state.sp.toString(16).padStart(4, '0').toUpperCase()} would overwrite program memory at 0x${collidedAddr.toString(16).padStart(4, '0').toUpperCase()}.`,
            line: entry?.sourceLine,
            source: 'runtime',
          },
        ]);
        set({ halted: true, isRunning: false });
        return false;
      }
    }

    // Item 6.2: Ran off the end of program check (executing uninitialized 0x00 NOP past max assembled address)
    if (def.mnemonic === 'NOP' && opcodeByte === 0x00 && state.addressMap.length > 0) {
      const maxAssembledAddr = Math.max(...state.addressMap.map((m) => m.address));
      if (currentPc > maxAssembledAddr) {
        useErrorLogStore.getState().addEntries([
          {
            severity: 'info',
            message: `Execution reached uninitialized memory (NOP 0x00) beyond assembled program at address 0x${currentPc.toString(16).padStart(4, '0').toUpperCase()}. Stopping execution (missing HLT?).`,
            source: 'runtime',
          },
        ]);
        set({ halted: true, isRunning: false });
        if (runTimerHandle) {
          clearInterval(runTimerHandle);
          runTimerHandle = null;
        }
        return false;
      }
    }

    // Decode instruction operands from opcode byte and memory
    const operands = decodeOperands(opcodeByte, def, state.memory, currentPc);

    // Sync IN port value from ports store if IN instruction
    let currentState = state;
    if (def.mnemonic === 'IN') {
      const portNum = ((operands[0]?.value ?? 0) & 0xff) as PortNumber;
      const portVal = usePortsStore.getState().readFromPort(portNum);
      const newPorts = new Uint8Array(state.ports ?? new Uint8Array(256));
      newPorts[portNum] = portVal;
      currentState = { ...state, ports: newPorts };
    }

    // Execute pure instruction
    const nextState = executeInstruction(currentState, def, operands);

    // Sync OUT port value to ports store if OUT instruction
    if (def.mnemonic === 'OUT') {
      const portNum = ((operands[0]?.value ?? 0) & 0xff) as PortNumber;
      const portVal = nextState.ports?.[portNum] ?? 0;
      usePortsStore.getState().writeToPort(portNum, portVal);
    }

    // Track touched memory
    let touchedMemory = state.touchedMemory;
    if (nextState.memory !== state.memory) {
      touchedMemory = new Set(state.touchedMemory);
      for (let i = 0; i < 65536; i++) {
        if (nextState.memory[i] !== state.memory[i]) {
          touchedMemory.add(i);
        }
      }
    }

    // Determine final PC (branch handlers compute nextState.pc explicitly)
    const isControlFlow = [
      'branchUnconditional',
      'branchConditional',
      'callUnconditional',
      'callConditional',
      'returnUnconditional',
      'returnConditional',
      'restart',
      'pchl',
    ].includes(def.group);

    const finalPc = isControlFlow
      ? nextState.pc & 0xffff
      : (currentPc + def.sizeBytes) & 0xffff;

    set((state) => {
      const nextPartial = {
        ...nextState,
        pc: finalPc,
        touchedMemory,
      };
      const merged = { ...state, ...nextPartial };
      return {
        ...nextPartial,
        snapshotsByFile: {
          ...state.snapshotsByFile,
          [state.activeFileId]: buildSnapshotFromState(merged),
        },
      };
    });

    // Update line highlight in editor
    const entry = state.addressMap.find((m) => m.address === currentPc);
    state.executingLineCallback?.(entry?.sourceLine ?? null);

    if (nextState.halted) {
      if (runTimerHandle) {
        clearInterval(runTimerHandle);
        runTimerHandle = null;
      }
      set({ isRunning: false });
      useErrorLogStore.getState().addEntries([
        {
          severity: 'info',
          message: `CPU Halted cleanly via HLT instruction at address 0x${currentPc.toString(16).padStart(4, '0').toUpperCase()}.`,
          line: entry?.sourceLine,
          source: 'runtime',
        },
      ]);
      return false;
    }

    return true;
  },

  run: () => {
    const state = get();
    if (state.halted || !state.isAssembled || state.isRunning) return;

    set({ isRunning: true });

    runTimerHandle = setInterval(() => {
      const canContinue = get().stepOnce();
      if (!canContinue) {
        if (runTimerHandle) {
          clearInterval(runTimerHandle);
          runTimerHandle = null;
        }
        set({ isRunning: false });
      }
    }, state.executionDelayMs ?? 50);
  },

  pause: () => {
    if (runTimerHandle) {
      clearInterval(runTimerHandle);
      runTimerHandle = null;
    }
    set({ isRunning: false });
  },
}));
