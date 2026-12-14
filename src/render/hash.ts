/** Shared noise. Same formula the street, particles, and skyline already used. */
export function hash(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}
