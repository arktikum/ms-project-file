import type { MsProjectWorkingHours } from './types/project.ts'

export const STANDARD_HOURS: readonly MsProjectWorkingHours[] = [
  { from: '08:00', to: '12:00' },
  { from: '13:00', to: '17:00' },
]

/** From Sunday to Saturday. Microsoft Project doesn't store days that the user hasn't changed. */
export const STANDARD_WEEK: readonly (readonly MsProjectWorkingHours[])[] = [
  [],
  STANDARD_HOURS,
  STANDARD_HOURS,
  STANDARD_HOURS,
  STANDARD_HOURS,
  STANDARD_HOURS,
  [],
]
