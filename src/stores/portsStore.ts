import { create } from 'zustand';

export type PortNumber = number;

export interface PortData {
  boundLabel: string;
  outputLines: string[];
  inputValue: number; // For IN instruction
  isVisible: boolean; // Show/Hide output popup screen
}

function formatPortLabel(portNum: number): string {
  return `Port ${portNum.toString(16).padStart(2, '0').toUpperCase()}H`;
}

function createDefaultPort(portNum: number, label?: string): PortData {
  return {
    boundLabel: label?.trim() || formatPortLabel(portNum),
    outputLines: [],
    inputValue: 0x00,
    isVisible: false,
  };
}

interface PortsState {
  ports: Record<number, PortData>;
  /** Write 8-bit byte output to any I/O port (0x00-0xFF), auto-registering if needed */
  writeToPort: (portNumber: PortNumber, byteValue: number) => void;
  /** Read 8-bit byte input from any I/O port (0x00-0xFF) */
  readFromPort: (portNumber: PortNumber) => number;
  /** Add or ensure a port exists in the active port list */
  addPort: (portNumber: PortNumber, label?: string) => void;
  /** Remove a port from the active port list */
  removePort: (portNumber: PortNumber) => void;
  /** Set input byte value for specified hardware I/O port */
  setInputValue: (portNumber: PortNumber, value: number) => void;
  /** Toggle output screen visibility for port */
  toggleScreenVisible: (portNumber: PortNumber) => void;
  /** Explicitly set output screen visibility for port */
  setScreenVisible: (portNumber: PortNumber, visible: boolean) => void;
  /** Clear output console history for port */
  clearPort: (portNumber: PortNumber) => void;
  /** Set custom binding label for port */
  setBoundLabel: (portNumber: PortNumber, label: string) => void;
}

export const usePortsStore = create<PortsState>((set, get) => ({
  ports: {
    0: { boundLabel: 'Display', outputLines: [], inputValue: 0x00, isVisible: false },
    1: { boundLabel: 'Output', outputLines: [], inputValue: 0x00, isVisible: false },
    2: { boundLabel: 'Data', outputLines: [], inputValue: 0x00, isVisible: false },
    3: { boundLabel: 'Status', outputLines: [], inputValue: 0x00, isVisible: false },
  },

  writeToPort: (portNumber, byteValue) => {
    const port = portNumber & 0xff;
    set((state) => {
      const targetPort = state.ports[port] ?? createDefaultPort(port);

      const maskedValue = byteValue & 0xff;
      const hex = `0x${maskedValue.toString(16).padStart(2, '0').toUpperCase()}`;
      const decimal = maskedValue.toString(10).padStart(3, ' ');
      const asciiChar =
        maskedValue >= 32 && maskedValue <= 126
          ? `'${String.fromCharCode(maskedValue)}'`
          : 'NUL';
      const formattedLine = `${hex}  ${decimal}  ${asciiChar}`;

      return {
        ports: {
          ...state.ports,
          [port]: {
            ...targetPort,
            isVisible: true,
            outputLines: [...targetPort.outputLines.slice(-99), formattedLine],
          },
        },
      };
    });
  },

  readFromPort: (portNumber) => {
    const port = portNumber & 0xff;
    return get().ports[port]?.inputValue ?? 0x00;
  },

  addPort: (portNumber, label) => {
    const port = portNumber & 0xff;
    set((state) => {
      if (state.ports[port]) {
        if (!label?.trim()) return state;
        return {
          ports: {
            ...state.ports,
            [port]: { ...state.ports[port], boundLabel: label.trim() },
          },
        };
      }
      return {
        ports: {
          ...state.ports,
          [port]: createDefaultPort(port, label),
        },
      };
    });
  },

  removePort: (portNumber) => {
    const port = portNumber & 0xff;
    set((state) => {
      if (!state.ports[port]) return state;
      const next = { ...state.ports };
      delete next[port];
      return { ports: next };
    });
  },

  setInputValue: (portNumber, value) => {
    const port = portNumber & 0xff;
    set((state) => {
      const targetPort = state.ports[port] ?? createDefaultPort(port);
      return {
        ports: {
          ...state.ports,
          [port]: {
            ...targetPort,
            inputValue: value & 0xff,
          },
        },
      };
    });
  },

  toggleScreenVisible: (portNumber) => {
    const port = portNumber & 0xff;
    set((state) => {
      const targetPort = state.ports[port] ?? createDefaultPort(port);
      return {
        ports: {
          ...state.ports,
          [port]: {
            ...targetPort,
            isVisible: !targetPort.isVisible,
          },
        },
      };
    });
  },

  setScreenVisible: (portNumber, visible) => {
    const port = portNumber & 0xff;
    set((state) => {
      const targetPort = state.ports[port] ?? createDefaultPort(port);
      return {
        ports: {
          ...state.ports,
          [port]: {
            ...targetPort,
            isVisible: visible,
          },
        },
      };
    });
  },

  clearPort: (portNumber) => {
    const port = portNumber & 0xff;
    set((state) => {
      const targetPort = state.ports[port];
      if (!targetPort) return state;
      return {
        ports: {
          ...state.ports,
          [port]: {
            ...targetPort,
            outputLines: [],
          },
        },
      };
    });
  },

  setBoundLabel: (portNumber, label) => {
    const port = portNumber & 0xff;
    set((state) => {
      const targetPort = state.ports[port] ?? createDefaultPort(port);
      return {
        ports: {
          ...state.ports,
          [port]: {
            ...targetPort,
            boundLabel: label,
          },
        },
      };
    });
  },
}));
