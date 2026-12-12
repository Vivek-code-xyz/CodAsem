import { encodeInstructions, AddressMapEntry, PlacedChunk } from './encoder';
import { parseAssembly, ErrorEntry } from './parser';

export type { ErrorEntry, AddressMapEntry, PlacedChunk };

export interface AssembleResult {
  success: boolean;
  startAddress?: number;
  bytes?: Uint8Array;
  placedChunks?: PlacedChunk[];
  addressMap?: AddressMapEntry[];
  symbols?: Record<string, number>;
  errors: ErrorEntry[];
}

/**
 * Pure, framework-free single-entry point assembler function
 */
export function assemble(sourceText: string): AssembleResult {
  const parseRes = parseAssembly(sourceText);

  if (!parseRes.success || parseRes.errors.length > 0) {
    return {
      success: false,
      errors: parseRes.errors,
    };
  }

  const encoded = encodeInstructions(parseRes.startAddress, parseRes.instructions);

  const symbolsRecord: Record<string, number> = {};
  if (parseRes.symbols?.labels) {
    parseRes.symbols.labels.forEach((addr, label) => {
      symbolsRecord[label] = addr;
    });
  }
  if (parseRes.symbols?.constants) {
    parseRes.symbols.constants.forEach((val, name) => {
      symbolsRecord[name] = val;
    });
  }

  return {
    success: true,
    startAddress: encoded.startAddress,
    bytes: encoded.bytes,
    placedChunks: encoded.placedChunks,
    addressMap: encoded.addressMap,
    symbols: symbolsRecord,
    errors: [],
  };
}
