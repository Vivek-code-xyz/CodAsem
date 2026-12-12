import { describe, it, expect } from 'vitest';
import {
  toHex8Pad,
  toHex16Pad,
  toHex8Prefix,
  toHex16Prefix,
  toHex8Suffix,
  toHex16Suffix,
} from './formatters';

import { parseMemoryAddressInput } from '@/features/memory/MemoryControls';

describe('Formatters & Memory Input utility tests', () => {
  it('toHex8Pad formats numbers to 2-digit uppercase hex without prefix', () => {
    expect(toHex8Pad(0)).toBe('00');
    expect(toHex8Pad(5)).toBe('05');
    expect(toHex8Pad(15)).toBe('0F');
    expect(toHex8Pad(255)).toBe('FF');
    expect(toHex8Pad(0x105)).toBe('05'); // 8-bit mask
  });

  it('toHex16Pad formats numbers to 4-digit uppercase hex without prefix', () => {
    expect(toHex16Pad(0)).toBe('0000');
    expect(toHex16Pad(0x800)).toBe('0800');
    expect(toHex16Pad(65535)).toBe('FFFF');
    expect(toHex16Pad(0x1ffff)).toBe('FFFF'); // 16-bit mask
  });

  it('toHex8Prefix formats numbers with 0x prefix', () => {
    expect(toHex8Prefix(5)).toBe('0x05');
    expect(toHex8Prefix(255)).toBe('0xFF');
  });

  it('toHex16Prefix formats numbers with 0x prefix', () => {
    expect(toHex16Prefix(0x800)).toBe('0x0800');
    expect(toHex16Prefix(65535)).toBe('0xFFFF');
  });

  it('toHex8Suffix formats numbers with H suffix', () => {
    expect(toHex8Suffix(5)).toBe('05H');
    expect(toHex8Suffix(0xab)).toBe('ABH');
  });

  it('toHex16Suffix formats numbers with H suffix', () => {
    expect(toHex16Suffix(0x800)).toBe('0800H');
    expect(toHex16Suffix(0x2050)).toBe('2050H');
  });

  it('parseMemoryAddressInput parses 4050 as 4050H (0x4050) when HEX mode is active', () => {
    expect(parseMemoryAddressInput('4050', 'HEX')).toBe(0x4050);
    expect(parseMemoryAddressInput('2000', 'HEX')).toBe(0x2000);
    expect(parseMemoryAddressInput('ABCD', 'HEX')).toBe(0xabcd);
    expect(parseMemoryAddressInput('4050H', 'HEX')).toBe(0x4050);
    expect(parseMemoryAddressInput('0x4050', 'HEX')).toBe(0x4050);
  });

  it('parseMemoryAddressInput parses 4050 as 4050 decimal when DEC mode is active', () => {
    expect(parseMemoryAddressInput('4050', 'DEC')).toBe(4050);
    expect(parseMemoryAddressInput('2000', 'DEC')).toBe(2000);
    expect(parseMemoryAddressInput('4050H', 'DEC')).toBe(0x4050); // explicit H suffix
  });
});
