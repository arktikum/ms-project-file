import type { MsProjectCalendar, MsProjectWorkingHours } from '../../types/project.ts'
import type { XmlElement } from './xmlElement.ts'

import { STANDARD_HOURS, STANDARD_WEEK } from '../../standardWeek.ts'
import { getFlag, getItems, getNumber, getText } from './values.ts'

/** Days of the week are from 1 to 7. */
const EXCEPTION_DAY_TYPE = 0

export function readCalendar(project: XmlElement): MsProjectCalendar {
  const uid = getNumber(project, 'CalendarUID')
  const calendar = getItems(project, 'Calendars', 'Calendar').find((element) => getNumber(element, 'UID') === uid)
  const days = calendar ? getItems(calendar, 'WeekDays', 'WeekDay') : []

  return {
    name: (calendar && getText(calendar, 'Name')) ?? 'Standard',
    weekDays: STANDARD_WEEK.map((standardHours, index) => {
      const day = days.find((element) => getNumber(element, 'DayType') === index + 1)
      return day ? getHours(day) : [...standardHours]
    }),
    // Newer files also have them as `Exceptions`, but there repeating ones are stored as a rule, and not as dates.
    exceptions: days
      .filter((element) => getNumber(element, 'DayType') === EXCEPTION_DAY_TYPE)
      .flatMap((element) => {
        const period = element.children.get('TimePeriod')?.[0]
        const start = period && getText(period, 'FromDate')
        const finish = period && getText(period, 'ToDate')
        return start && finish ? [{ start: toDate(start), finish: toDate(finish), hours: getHours(element) }] : []
      }),
  }
}

function getHours(day: XmlElement): MsProjectWorkingHours[] {
  if (!getFlag(day, 'DayWorking')) {
    return []
  }
  const hours = getItems(day, 'WorkingTimes', 'WorkingTime').map((element) => ({
    from: toTime(getText(element, 'FromTime')),
    to: toTime(getText(element, 'ToTime')),
  }))
  return hours.length > 0 ? hours : [...STANDARD_HOURS]
}

function toDate(dateTime: string): string {
  return dateTime.slice(0, 'YYYY-MM-DD'.length)
}

function toTime(time = '00:00:00'): string {
  return time.slice(0, 'HH:MM'.length)
}
