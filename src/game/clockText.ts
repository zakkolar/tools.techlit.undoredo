/** Seconds as a clock shows them: 95 is 1:35. Zeros are added in front to reach `length` characters. */
export function clockText(seconds: number, length = 4): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`.padStart(length, '0')
}
