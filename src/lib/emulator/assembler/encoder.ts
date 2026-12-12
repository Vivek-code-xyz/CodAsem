import { ParsedInstruction } from './parser';

export interface AddressMapEntry {
  address: number;
  sourceLine: number;
}

export interface PlacedChunk {
  address: number;
  bytes: number[];
}

export interface EncodedOutput {
  startAddress: number;
  bytes: Uint8Array;
  placedChunks: PlacedChunk[];
  addressMap: AddressMapEntry[];
}

/**
 * Encode parsed instructions into a flat byte array, placed chunks (multi-ORG safe), and line address map
 */
export function encodeInstructions(
  startAddress: number,
  instructions: ParsedInstruction[]
): EncodedOutput {
  const byteList: number[] = [];
  const addressMap: AddressMapEntry[] = [];
  const placedChunks: PlacedChunk[] = [];

  for (const inst of instructions) {
    addressMap.push({
      address: inst.address,
      sourceLine: inst.line,
    });

    const instBytes: number[] = [];
    if (inst.opcodeByte !== undefined) {
      instBytes.push(inst.opcodeByte & 0xff);
    }
    for (const b of inst.operandBytes) {
      instBytes.push(b & 0xff);
    }

    for (const b of instBytes) {
      byteList.push(b);
    }

    if (instBytes.length > 0) {
      placedChunks.push({
        address: inst.address,
        bytes: instBytes,
      });
    }
  }

  return {
    startAddress,
    bytes: new Uint8Array(byteList),
    placedChunks,
    addressMap,
  };
}
