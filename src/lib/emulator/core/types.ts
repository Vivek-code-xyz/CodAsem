export interface CpuRegisters {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
  H: number;
  L: number;
}

export interface CpuFlags {
  S: boolean;
  Z: boolean;
  AC: boolean;
  P: boolean;
  CY: boolean;
}

export interface CpuState {
  registers: CpuRegisters;
  flags: CpuFlags;
  pc: number; // 16-bit (0x0000 - 0xFFFF)
  sp: number; // 16-bit (0x0000 - 0xFFFF)
  memory: Uint8Array; // length 65536 (64KB)
  ports: Uint8Array; // length 256 (256 I/O ports)
  interruptsEnabled: boolean;
  halted: boolean;
}

export const createInitialCpuState = (): CpuState => ({
  registers: {
    A: 0 & 0xff,
    B: 0 & 0xff,
    C: 0 & 0xff,
    D: 0 & 0xff,
    E: 0 & 0xff,
    H: 0 & 0xff,
    L: 0 & 0xff,
  },
  flags: {
    S: false,
    Z: false,
    AC: false,
    P: false,
    CY: false,
  },
  pc: 0x0000 & 0xffff,
  sp: 0xffff & 0xffff,
  memory: new Uint8Array(65536),
  ports: new Uint8Array(256),
  interruptsEnabled: true,
  halted: false,
});
