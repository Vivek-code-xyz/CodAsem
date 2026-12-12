/**
 * Standardized Hexadecimal & Value Formatting Utilities for 8085 Simulator
 */

/**
 * Format 8-bit number to 2-digit uppercase hex string without prefix (e.g. 5 -> '05')
 */
export function toHex8Pad(val: number): string {
  return (val & 0xff).toString(16).padStart(2, '0').toUpperCase();
}

/**
 * Format 16-bit number to 4-digit uppercase hex string without prefix (e.g. 2048 -> '0800')
 */
export function toHex16Pad(val: number): string {
  return (val & 0xffff).toString(16).padStart(4, '0').toUpperCase();
}

/**
 * Format 8-bit number with 0x prefix (e.g. 5 -> '0x05')
 */
export function toHex8Prefix(val: number): string {
  return `0x${toHex8Pad(val)}`;
}

/**
 * Format 16-bit number with 0x prefix (e.g. 2048 -> '0x0800')
 */
export function toHex16Prefix(val: number): string {
  return `0x${toHex16Pad(val)}`;
}

/**
 * Format 8-bit number with H suffix (e.g. 5 -> '05H')
 */
export function toHex8Suffix(val: number): string {
  return `${toHex8Pad(val)}H`;
}

/**
 * Format 16-bit number with H suffix (e.g. 2048 -> '0800H')
 */
export function toHex16Suffix(val: number): string {
  return `${toHex16Pad(val)}H`;
}
