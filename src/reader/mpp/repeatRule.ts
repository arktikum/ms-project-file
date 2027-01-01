/** From the rarest to the most frequent one. */
export const ONE_TIME = 1
const YEARLY_BY_DATE = 2
const YEARLY_BY_WEEK_DAY = 3
const MONTHLY_BY_DATE = 4
const MONTHLY_BY_WEEK_DAY = 5
const WEEKLY = 6
const EVERY_FEW_DAYS = 7

const MS_PER_DAY = 24 * 60 * 60 * 1000
/** 1 January 1970 was a Thursday. */
const FIRST_WEEK_DAY = 4

/** In "the second Friday", 1 is the position. */
const LAST_POSITION = 4

interface RepeatRule {
  type: number
  /** Expects the number of a day since 1970, not earlier than the start. */
  isRepeated: (day: number) => boolean
}

/** Repeating holidays are stored as a rule, like "the last Monday of May". */
export function createRepeatRule(view: DataView, offset: number, start: number): RepeatRule {
  const type = view.getUint16(offset, true)
  const [first, second, third] = [4, 5, 6].map((index) => view.getUint8(offset + index)) as [number, number, number]
  const period = view.getUint16(offset + 6, true)
  const isMonthRepeated = (day: number) => (getMonthNumber(day) - getMonthNumber(start)) % period === 0

  const rules: Record<number, RepeatRule['isRepeated']> = {
    [ONE_TIME]: () => true,
    [YEARLY_BY_DATE]: (day) => toDate(day).getUTCMonth() === first && toDate(day).getUTCDate() === second,
    [YEARLY_BY_WEEK_DAY]: (day) => toDate(day).getUTCMonth() === first && isDayOfMonth(day, third, second),
    [MONTHLY_BY_DATE]: (day) => isMonthRepeated(day) && toDate(day).getUTCDate() === first,
    [MONTHLY_BY_WEEK_DAY]: (day) => isMonthRepeated(day) && isDayOfMonth(day, second, first),
    [WEEKLY]: (day) =>
      (getWeekNumber(day) - getWeekNumber(start)) % period === 0 && ((first >> getWeekDay(day)) & 1) === 1,
    [EVERY_FEW_DAYS]: (day) => (day - start) % view.getUint16(offset + 4, true) === 0,
  }
  return { type, isRepeated: rules[type] ?? (() => false) }
}

/** Is it, for example, the second Friday of its month? */
function isDayOfMonth(day: number, kind: number, position: number): boolean {
  const date = toDate(day)
  const firstDay = day - date.getUTCDate() + 1
  const dayCount = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  const days = Array.from({ length: dayCount }, (_, index) => firstDay + index).filter((it) => isOfKind(it, kind))
  return day === (position === LAST_POSITION ? days.at(-1) : days[position])
}

/** 0 is any day, 1 is from Monday to Friday, 2 is a weekend, and the others are from Sunday to Saturday. */
function isOfKind(day: number, kind: number): boolean {
  const weekDay = getWeekDay(day)
  const isWeekend = weekDay === 0 || weekDay === 6
  return kind === 0 || (kind === 1 && !isWeekend) || (kind === 2 && isWeekend) || kind - 3 === weekDay
}

function getWeekDay(day: number): number {
  return (day + FIRST_WEEK_DAY) % 7
}

function getWeekNumber(day: number): number {
  return Math.floor((day + FIRST_WEEK_DAY) / 7)
}

function getMonthNumber(day: number): number {
  return toDate(day).getUTCFullYear() * 12 + toDate(day).getUTCMonth()
}

function toDate(day: number): Date {
  return new Date(day * MS_PER_DAY)
}
