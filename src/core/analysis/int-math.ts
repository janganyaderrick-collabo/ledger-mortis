// Exact integer helpers. No division here ever produces a fraction.

// Floor of a / b for integers a >= 0 and b >= 1.
export function floorDiv(a: number, b: number): number {
  return (a - (a % b)) / b;
}

// Integer base-2 logarithm (floor) of an integer n >= 1. Returns 0 for n < 2.
export function floorLog2(n: number): number {
  let rest = n;
  let log = 0;
  while (rest >= 2) {
    rest = floorDiv(rest, 2);
    log += 1;
  }
  return log;
}
