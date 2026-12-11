import type { DesignColor } from '../services/designService';

export function isValidHexColor(hexCode: string) {
  return /^#[0-9a-f]{6}$/i.test(hexCode.trim());
}

export function getSwatchColor({ hexCode }: DesignColor) {
  return hexCode && isValidHexColor(hexCode)
    ? hexCode.trim().toUpperCase()
    : '#D9D9D9';
}
