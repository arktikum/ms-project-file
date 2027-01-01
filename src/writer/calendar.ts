import type { MsProjectCalendar, MsProjectCalendarException, MsProjectWorkingHours } from '../types/project.ts'
import type { XmlNode } from './xmlText.ts'

export const CALENDAR_UID = 1

const EXCEPTION_DAY_TYPE = 0
const ONE_TIME = 1

export function createCalendar({ name, weekDays, exceptions }: MsProjectCalendar): XmlNode {
  return [
    'Calendar',
    [
      ['UID', CALENDAR_UID],
      ['Name', name],
      ['IsBaseCalendar', true],
      ['BaseCalendarUID', -1],
      [
        'WeekDays',
        [
          ...weekDays.map((hours, index): XmlNode => ['WeekDay', [['DayType', index + 1], ...createHours(hours)]]),
          // Microsoft Project writes exceptions twice, for its older and newer versions.
          ...exceptions.map((exception): XmlNode => {
            const [isWorking, ...workingTimes] = createHours(exception.hours)
            return ['WeekDay', [['DayType', EXCEPTION_DAY_TYPE], isWorking!, createPeriod(exception), ...workingTimes]]
          }),
        ],
      ],
      ['Exceptions', exceptions.length > 0 ? exceptions.map(createException) : undefined],
    ],
  ]
}

function createException(exception: MsProjectCalendarException): XmlNode {
  return [
    'Exception',
    [
      ['EnteredByOccurrences', false],
      createPeriod(exception),
      ['Occurrences', getDayCount(exception)],
      ['Type', ONE_TIME],
      ...createHours(exception.hours),
    ],
  ]
}

function createHours(hours: readonly MsProjectWorkingHours[]): XmlNode[] {
  return [
    ['DayWorking', hours.length > 0],
    [
      'WorkingTimes',
      hours.length > 0
        ? hours.map(({ from, to }) => [
            'WorkingTime',
            [
              ['FromTime', `${from}:00`],
              ['ToTime', `${to}:00`],
            ],
          ])
        : undefined,
    ],
  ]
}

function createPeriod({ start, finish }: MsProjectCalendarException): XmlNode {
  return [
    'TimePeriod',
    [
      ['FromDate', `${start}T00:00:00`],
      ['ToDate', `${finish}T23:59:00`],
    ],
  ]
}

function getDayCount({ start, finish }: MsProjectCalendarException): number {
  return (Date.parse(finish) - Date.parse(start)) / (24 * 60 * 60 * 1000) + 1
}
