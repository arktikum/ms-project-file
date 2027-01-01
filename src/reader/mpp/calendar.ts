import type { MsProjectCalendar, MsProjectCalendarException, MsProjectWorkingHours } from '../../types/project.ts'
import type { Table } from './table.ts'

import { STANDARD_WEEK } from '../../standardWeek.ts'
import { createRepeatRule, ONE_TIME } from './repeatRule.ts'
import { readSeparateValues } from './table.ts'
import { FIRST_DAY_NUMBER, toDataView } from './values.ts'

const FIELD = {
  name: 1,
  days: 8,
} as const

const WEEK_DAY_SIZE = 60
const EXCEPTIONS_OFFSET = WEEK_DAY_SIZE * 7
const EXCEPTION_HEADER_SIZE = 92
const MINUTES_PER_DAY = 24 * 60
const TENTHS_PER_MINUTE = 10

interface StoredException {
  type: number
  /** Numbers of days since 1970. */
  days: number[]
  hours: MsProjectWorkingHours[]
}

/** Reads the calendar of the project. Calendars of single tasks and resources are skipped. */
export function readCalendar(table: Pick<Table, 'getStream'>, name: string): MsProjectCalendar {
  const values = readSeparateValues(table)
  const uid = values.findUid(FIELD.name, name)
  const bytes = uid === undefined ? undefined : values.getBytes(uid, FIELD.days)
  const view = bytes && toDataView(bytes)

  return {
    name,
    weekDays: STANDARD_WEEK.map((standardHours, index) => {
      const offset = index * WEEK_DAY_SIZE
      const isStandard = !view || view.getUint16(offset, true) === 1
      return isStandard ? [...standardHours] : readHours(view, offset)
    }),
    exceptions: view && view.byteLength > EXCEPTIONS_OFFSET ? toExceptions(readExceptions(view)) : [],
  }
}

function readHours(view: DataView, offset: number): MsProjectWorkingHours[] {
  return Array.from({ length: view.getUint16(offset + 2, true) }, (_, index) => {
    const from = view.getUint16(offset + 8 + index * 2, true) / TENTHS_PER_MINUTE
    const duration = view.getUint32(offset + 20 + index * 4, true) / TENTHS_PER_MINUTE
    return { from: toTime(from), to: toTime(from + duration) }
  })
}

function readExceptions(view: DataView): StoredException[] {
  let offset = EXCEPTIONS_OFFSET + 4
  return Array.from({ length: view.getUint32(EXCEPTIONS_OFFSET, true) }, () => {
    const start = FIRST_DAY_NUMBER + view.getUint16(offset, true)
    const finish = FIRST_DAY_NUMBER + view.getUint16(offset + 2, true)
    const { type, isRepeated } = createRepeatRule(view, offset + 72, start)
    const exception = {
      type,
      days: Array.from({ length: finish - start + 1 }, (_, index) => start + index).filter(isRepeated),
      hours: readHours(view, offset + 12),
    }
    const nameSize = view.getUint32(offset + 88, true)
    offset += EXCEPTION_HEADER_SIZE + Math.ceil(nameSize / 4) * 4
    return exception
  })
}

/** When there are several exceptions on the same day, the one that repeats less often is used. */
function toExceptions(stored: readonly StoredException[]): MsProjectCalendarException[] {
  const usedDays = new Set<number>()
  return stored
    .toSorted((a, b) => a.type - b.type)
    .flatMap(({ type, days, hours }) => {
      const freeDays = days.filter((day) => !usedDays.has(day))
      freeDays.forEach((day) => usedDays.add(day))
      const [first, last] = [freeDays[0], freeDays.at(-1)]
      if (type === ONE_TIME && first !== undefined && last !== undefined) {
        return [{ start: toDate(first), finish: toDate(last), hours }]
      }
      return freeDays.map((day) => ({ start: toDate(day), finish: toDate(day), hours }))
    })
    .sort((a, b) => a.start.localeCompare(b.start))
}

function toDate(day: number): string {
  return new Date(day * MINUTES_PER_DAY * 60_000).toISOString().slice(0, 'YYYY-MM-DD'.length)
}

function toTime(minutes: number): string {
  const time = minutes % MINUTES_PER_DAY
  return [Math.floor(time / 60), Math.floor(time % 60)].map((part) => String(part).padStart(2, '0')).join(':')
}
