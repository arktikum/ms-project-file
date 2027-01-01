import type { MsProjectConstraintType, MsProjectDependencyType, MsProjectLag } from './types/project.ts'

/** The numbers that Microsoft Project uses in both formats. */

export const PROJECT_SUMMARY_UID = 0
/** A resource that Microsoft Project adds to every file. */
export const UNNAMED_RESOURCE_UID = 0

export const CONSTRAINT_TYPES: readonly MsProjectConstraintType[] = [
  'ASAP',
  'ALAP',
  'MSO',
  'MFO',
  'SNET',
  'SNLT',
  'FNET',
  'FNLT',
]

export const DEPENDENCY_TYPES: readonly MsProjectDependencyType[] = ['FF', 'FS', 'SF', 'SS']

const MINUTES_IN_DAYS = 7
const ELAPSED_MINUTES_IN_DAYS = 8
const PERCENT = 19
const ELAPSED_PERCENT = 20
const ELAPSED_UNITS = [4, 6, ELAPSED_MINUTES_IN_DAYS, 10, 12, ELAPSED_PERCENT]
const TENTHS_PER_MINUTE = 10

/** A lag in percent is stored as is, and any other one in tenths of a minute. The unit is only for display then. */
export function toLag(lag: number, unit: number): MsProjectLag {
  const isPercent = unit === PERCENT || unit === ELAPSED_PERCENT
  return {
    value: isPercent ? lag : lag / TENTHS_PER_MINUTE,
    unit: isPercent ? 'percent' : 'minutes',
    elapsed: ELAPSED_UNITS.includes(unit),
  }
}

export function fromLag({ value, unit, elapsed }: MsProjectLag): { value: number; unit: number } {
  return unit === 'percent'
    ? { value, unit: elapsed ? ELAPSED_PERCENT : PERCENT }
    : { value: Math.round(value * TENTHS_PER_MINUTE), unit: elapsed ? ELAPSED_MINUTES_IN_DAYS : MINUTES_IN_DAYS }
}
