import type { XmlNode } from './xmlText.ts'

export const CALENDAR_UID = 1

const DAYS_PER_WEEK = 7
const SUNDAY = 1
const SATURDAY = 7

const WORKING_TIMES: XmlNode = [
  'WorkingTimes',
  [
    [
      'WorkingTime',
      [
        ['FromTime', '08:00:00'],
        ['ToTime', '12:00:00'],
      ],
    ],
    [
      'WorkingTime',
      [
        ['FromTime', '13:00:00'],
        ['ToTime', '17:00:00'],
      ],
    ],
  ],
]

/** The calendar of a new project in Microsoft Project: 8 hours a day, from Monday to Friday. */
export const STANDARD_CALENDAR: XmlNode = [
  'Calendar',
  [
    ['UID', CALENDAR_UID],
    ['Name', 'Standard'],
    ['IsBaseCalendar', true],
    ['BaseCalendarUID', -1],
    ['WeekDays', Array.from({ length: DAYS_PER_WEEK }, (_, index) => createWeekDay(index + 1))],
  ],
]

function createWeekDay(day: number): XmlNode {
  const isWorking = day !== SUNDAY && day !== SATURDAY
  return ['WeekDay', [['DayType', day], ['DayWorking', isWorking], ...(isWorking ? [WORKING_TIMES] : [])]]
}
