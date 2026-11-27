/**
 * Fractional Indexing implementation.
 * Vendored from David Greenspan's fractional indexing algorithm (CC0 / Public Domain),
 * as utilized by Excalidraw for conflict-free, single-mutation element ordering.
 * https://observablehq.com/@dgreensp/implementing-fractional-indexing
 *
 * Strict TypeScript compliant with noUncheckedIndexedAccess.
 */

export const BASE_62_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function midpoint(a: string, b: string | null | undefined, digits: string): string {
  const zero = digits[0] ?? '0';
  if (b != null && a >= b) {
    throw new Error(`${a} >= ${b}`);
  }
  if (a.slice(-1) === zero || (b && b.slice(-1) === zero)) {
    throw new Error('trailing zero');
  }
  if (b) {
    // remove longest common prefix. pad `a` with 0s as we go.
    let n = 0;
    while ((a.charAt(n) || zero) === b.charAt(n)) {
      n++;
    }
    if (n > 0) {
      return b.slice(0, n) + midpoint(a.slice(n), b.slice(n), digits);
    }
  }

  // first digits (or lack of digit) are different
  const charA = a.charAt(0);
  const digitA = charA ? digits.indexOf(charA) : 0;
  const charB = b != null ? b.charAt(0) : '';
  const digitB = charB ? digits.indexOf(charB) : digits.length;
  if (digitB - digitA > 1) {
    const midDigit = Math.round(0.5 * (digitA + digitB));
    return digits[midDigit] ?? zero;
  }

  // first digits are consecutive
  if (b && b.length > 1) {
    return b.slice(0, 1);
  }

  // `b` is null or has length 1 (a single digit).
  const lead = digits[digitA] ?? zero;
  return lead + midpoint(a.slice(1), null, digits);
}

function validateInteger(int: string): void {
  const head = int.charAt(0);
  if (!head || int.length !== getIntegerLength(head)) {
    throw new Error(`invalid integer part of order key: ${int}`);
  }
}

function getIntegerLength(head: string): number {
  if (head >= 'a' && head <= 'z') {
    return head.charCodeAt(0) - 'a'.charCodeAt(0) + 2;
  } else if (head >= 'A' && head <= 'Z') {
    return 'Z'.charCodeAt(0) - head.charCodeAt(0) + 2;
  }
  throw new Error(`invalid order key head: ${head}`);
}

function getIntegerPart(key: string): string {
  const head = key.charAt(0);
  if (!head) {
    throw new Error(`invalid order key: ${key}`);
  }
  const integerPartLength = getIntegerLength(head);
  if (integerPartLength > key.length) {
    throw new Error(`invalid order key: ${key}`);
  }
  return key.slice(0, integerPartLength);
}

export function validateOrderKey(key: string, digits: string = BASE_62_DIGITS): void {
  const zero = digits[0] ?? '0';
  const validChars = key.split('').every((char) => digits.includes(char));
  if (key === `A${zero.repeat(26)}` || !validChars) {
    throw new Error(`invalid order key: ${key}`);
  }
  const i = getIntegerPart(key);
  const f = key.slice(i.length);
  if (f.slice(-1) === zero) {
    throw new Error(`invalid order key: ${key}`);
  }
}

function incrementInteger(x: string, digits: string): string | null {
  validateInteger(x);
  const head = x.charAt(0);
  const digs = x.slice(1).split('');
  const zero = digits[0] ?? '0';

  let carry = true;
  for (let i = digs.length - 1; carry && i >= 0; i--) {
    const char = digs[i] ?? zero;
    const d = digits.indexOf(char) + 1;
    if (d === digits.length) {
      digs[i] = zero;
    } else {
      digs[i] = digits[d] ?? zero;
      carry = false;
    }
  }
  if (carry) {
    if (head === 'Z') {
      return `a${zero}`;
    }
    if (head === 'z') {
      return null;
    }
    const h = String.fromCharCode(head.charCodeAt(0) + 1);
    if (h > 'a') {
      digs.push(zero);
    } else {
      digs.pop();
    }
    return h + digs.join('');
  }
  return head + digs.join('');
}

function decrementInteger(x: string, digits: string): string | null {
  validateInteger(x);
  const head = x.charAt(0);
  const digs = x.slice(1).split('');
  const zero = digits[0] ?? '0';
  const lastDigit = digits.slice(-1);

  let borrow = true;
  for (let i = digs.length - 1; borrow && i >= 0; i--) {
    const char = digs[i] ?? zero;
    const d = digits.indexOf(char) - 1;
    if (d === -1) {
      digs[i] = lastDigit;
    } else {
      digs[i] = digits[d] ?? zero;
      borrow = false;
    }
  }
  if (borrow) {
    if (head === 'a') {
      return `Z${lastDigit}`;
    }
    if (head === 'A') {
      return null;
    }
    const h = String.fromCharCode(head.charCodeAt(0) - 1);
    if (h < 'Z') {
      digs.push(lastDigit);
    } else {
      digs.pop();
    }
    return h + digs.join('');
  }
  return head + digs.join('');
}

/**
 * Generates an order key lexicographically positioned between a and b.
 * - a == null: returns key before b
 * - b == null: returns key after a
 * - a == null && b == null: returns initial key "a0"
 */
export function generateKeyBetween(
  a: string | null | undefined,
  b: string | null | undefined,
  digits = BASE_62_DIGITS,
): string {
  const zero = digits[0] ?? '0';
  if (a != null) {
    validateOrderKey(a, digits);
  }
  if (b != null) {
    validateOrderKey(b, digits);
  }
  if (a != null && b != null && a >= b) {
    throw new Error(`${a} >= ${b}`);
  }
  if (a == null) {
    if (b == null) {
      return `a${zero}`;
    }

    const ib = getIntegerPart(b);
    const fb = b.slice(ib.length);
    if (ib === `A${zero.repeat(26)}`) {
      return ib + midpoint('', fb, digits);
    }
    if (ib < b) {
      return ib;
    }
    const res = decrementInteger(ib, digits);
    if (res == null) {
      throw new Error('cannot decrement any more');
    }
    return res;
  }

  if (b == null) {
    const ia = getIntegerPart(a);
    const fa = a.slice(ia.length);
    const i = incrementInteger(ia, digits);
    return i == null ? ia + midpoint(fa, null, digits) : i;
  }

  const ia = getIntegerPart(a);
  const fa = a.slice(ia.length);
  const ib = getIntegerPart(b);
  const fb = b.slice(ib.length);
  if (ia === ib) {
    return ia + midpoint(fa, fb, digits);
  }
  const i = incrementInteger(ia, digits);
  if (i == null) {
    throw new Error('cannot increment any more');
  }
  if (i < b) {
    return i;
  }
  return ia + midpoint(fa, null, digits);
}

/**
 * Returns an array of n distinct order keys between a and b in ascending order.
 */
export function generateNKeysBetween(
  a: string | null | undefined,
  b: string | null | undefined,
  n: number,
  digits = BASE_62_DIGITS,
): string[] {
  if (n <= 0) {
    return [];
  }
  if (n === 1) {
    return [generateKeyBetween(a, b, digits)];
  }
  if (b == null) {
    let c = generateKeyBetween(a, b, digits);
    const result = [c];
    for (let i = 0; i < n - 1; i++) {
      c = generateKeyBetween(c, b, digits);
      result.push(c);
    }
    return result;
  }
  if (a == null) {
    let c = generateKeyBetween(a, b, digits);
    const result = [c];
    for (let i = 0; i < n - 1; i++) {
      c = generateKeyBetween(a, c, digits);
      result.push(c);
    }
    result.reverse();
    return result;
  }
  const mid = Math.floor(n / 2);
  const c = generateKeyBetween(a, b, digits);
  return [
    ...generateNKeysBetween(a, c, mid, digits),
    c,
    ...generateNKeysBetween(c, b, n - mid - 1, digits),
  ];
}

export interface OrderedItem {
  id: string;
  index: string;
}

/**
 * Sorts elements by their fractional index in ascending order.
 * If two elements have identical indices, ties are broken deterministically by element id.
 */
export function orderByFractionalIndex<T extends OrderedItem>(elements: readonly T[]): T[] {
  return [...elements].sort((a, b) => {
    if (a.index < b.index) return -1;
    if (a.index > b.index) return 1;
    return a.id < b.id ? -1 : 1;
  });
}

/**
 * Ensures all elements have valid, strictly increasing fractional indices.
 * If any element lacks an index or violates order, all elements are re-indexed.
 */
export function normalizeFractionalIndices<T extends { id: string; index?: string }>(
  elements: readonly T[],
): (T & { index: string })[] {
  let needsSync = false;
  for (let i = 0; i < elements.length; i++) {
    const curr = elements[i];
    if (!curr || !curr.index) {
      needsSync = true;
      break;
    }
    if (i > 0) {
      const prev = elements[i - 1];
      if (prev?.index && curr.index <= prev.index) {
        needsSync = true;
        break;
      }
    }
  }

  if (!needsSync) {
    return elements as (T & { index: string })[];
  }

  const keys = generateNKeysBetween(null, null, elements.length);
  return elements.map((el, idx) => ({
    ...el,
    index: keys[idx] ?? 'a0',
  }));
}

/**
 * Synchronizes fractional indices for moved contiguous groups of elements.
 */
function syncMovedElements<T extends OrderedItem>(
  newArray: T[],
  movedElementIds: Set<string>,
): T[] {
  const result = [...newArray];
  let i = 0;
  while (i < result.length) {
    const current = result[i];
    if (current && movedElementIds.has(current.id)) {
      const start = i;
      while (i < result.length) {
        const item = result[i];
        if (item && movedElementIds.has(item.id)) {
          i++;
        } else {
          break;
        }
      }
      const end = i - 1;
      const groupLength = end - start + 1;

      const prevElement = start > 0 ? result[start - 1] : undefined;
      const nextElement = end < result.length - 1 ? result[end + 1] : undefined;

      const prevIndex = prevElement ? prevElement.index : null;
      const nextIndex = nextElement ? nextElement.index : null;

      const firstEl = result[start];
      const lastEl = result[end];
      const needsUpdate =
        (firstEl != null && prevIndex != null && firstEl.index <= prevIndex) ||
        (lastEl != null && nextIndex != null && lastEl.index >= nextIndex);

      if (needsUpdate) {
        const newKeys = generateNKeysBetween(prevIndex, nextIndex, groupLength);
        for (let k = 0; k < groupLength; k++) {
          const target = result[start + k];
          if (target) {
            result[start + k] = {
              ...target,
              index: newKeys[k] ?? target.index,
            };
          }
        }
      }
    } else {
      i++;
    }
  }
  return result;
}

/**
 * Moves selected elements to the very top (front) of the canvas.
 * Only the selected elements receive updated fractional indices.
 */
export function bringToFront<T extends OrderedItem>(
  elements: readonly T[],
  selectedIds: string[],
): T[] {
  const selectedSet = new Set(selectedIds);
  if (selectedSet.size === 0 || elements.length <= 1) return [...elements];

  const unselected = elements.filter((el) => !selectedSet.has(el.id));
  const selected = elements.filter((el) => selectedSet.has(el.id));

  if (unselected.length === 0 || selected.length === 0) return [...elements];

  const lastUnselected = unselected[unselected.length - 1];
  if (!lastUnselected) return [...elements];

  const newKeys = generateNKeysBetween(lastUnselected.index, null, selected.length);

  const updatedSelected = selected.map((el, idx) => ({
    ...el,
    index: newKeys[idx] ?? el.index,
  }));

  return [...unselected, ...updatedSelected];
}

/**
 * Moves selected elements to the very bottom (back) of the canvas.
 * Only the selected elements receive updated fractional indices.
 */
export function sendToBack<T extends OrderedItem>(
  elements: readonly T[],
  selectedIds: string[],
): T[] {
  const selectedSet = new Set(selectedIds);
  if (selectedSet.size === 0 || elements.length <= 1) return [...elements];

  const selected = elements.filter((el) => selectedSet.has(el.id));
  const unselected = elements.filter((el) => !selectedSet.has(el.id));

  if (unselected.length === 0 || selected.length === 0) return [...elements];

  const firstUnselected = unselected[0];
  if (!firstUnselected) return [...elements];

  const newKeys = generateNKeysBetween(null, firstUnselected.index, selected.length);

  const updatedSelected = selected.map((el, idx) => ({
    ...el,
    index: newKeys[idx] ?? el.index,
  }));

  return [...updatedSelected, ...unselected];
}

/**
 * Moves selected elements one step forward (towards the top/front).
 */
export function bringForward<T extends OrderedItem>(
  elements: readonly T[],
  selectedIds: string[],
): T[] {
  const selectedSet = new Set(selectedIds);
  if (selectedSet.size === 0 || elements.length <= 1) return [...elements];

  const result = [...elements];
  let hasMoved = false;
  for (let i = result.length - 2; i >= 0; i--) {
    const elCurrent = result[i];
    const elNext = result[i + 1];
    if (elCurrent && elNext && selectedSet.has(elCurrent.id) && !selectedSet.has(elNext.id)) {
      result[i] = elNext;
      result[i + 1] = elCurrent;
      hasMoved = true;
    }
  }

  if (!hasMoved) return [...elements];
  return syncMovedElements(result, selectedSet);
}

/**
 * Moves selected elements one step backward (towards the bottom/back).
 */
export function sendBackward<T extends OrderedItem>(
  elements: readonly T[],
  selectedIds: string[],
): T[] {
  const selectedSet = new Set(selectedIds);
  if (selectedSet.size === 0 || elements.length <= 1) return [...elements];

  const result = [...elements];
  let hasMoved = false;
  for (let i = 1; i < result.length; i++) {
    const elCurrent = result[i];
    const elPrev = result[i - 1];
    if (elCurrent && elPrev && selectedSet.has(elCurrent.id) && !selectedSet.has(elPrev.id)) {
      result[i] = elPrev;
      result[i - 1] = elCurrent;
      hasMoved = true;
    }
  }

  if (!hasMoved) return [...elements];
  return syncMovedElements(result, selectedSet);
}
