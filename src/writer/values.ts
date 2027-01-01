/** Durations look like `PT8H30M0S`. Days are written as hours too. */
export function toDuration(minutes: number | undefined): string | undefined {
  if (minutes === undefined) {
    return undefined
  }
  const seconds = Math.round(minutes * 60)
  return `PT${Math.floor(seconds / 3600)}H${Math.floor(seconds / 60) % 60}M${seconds % 60}S`
}
