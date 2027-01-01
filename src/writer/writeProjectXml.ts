import type { MsProject, MsProjectTask } from '../types/project.ts'
import type { XmlNode } from './xmlText.ts'

import { CALENDAR_UID, createCalendar } from './calendar.ts'
import { createTasks } from './tasks.ts'
import { toDuration } from './values.ts'
import { toXmlText } from './xmlText.ts'

/** Microsoft Project 2010 and later. Older versions don't have tasks that are scheduled manually. */
const FORMAT_VERSION = 14
const WORK_TYPE = 1
const MATERIAL_TYPE = 0

/**
 * Returns the text of an `.xml` file, which Microsoft Project can open.
 * It may move tasks that aren't `isManual`, because it schedules them itself.
 */
export function writeProjectXml(project: MsProject): string {
  const { title, start, minutesPerDay, calendar, tasks, resources } = project
  const nodes: XmlNode[] = [
    ['SaveVersion', FORMAT_VERSION],
    ['Title', title],
    ['ScheduleFromStart', true],
    ['StartDate', start],
    ['CalendarUID', CALENDAR_UID],
    ['MinutesPerDay', minutesPerDay],
    ['MinutesPerWeek', minutesPerDay * calendar.weekDays.filter((hours) => hours.length > 0).length],
    ['Calendars', [createCalendar(calendar)]],
    ['Tasks', createTasks(project)],
    [
      'Resources',
      resources.map(({ uid, name, isWork }, index) => [
        'Resource',
        [
          ['UID', uid],
          ['ID', index + 1],
          ['Name', name],
          ['Type', isWork ? WORK_TYPE : MATERIAL_TYPE],
        ],
      ]),
    ],
    ['Assignments', createAssignments(tasks)],
  ]

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Project xmlns="http://schemas.microsoft.com/project">
${toXmlText(nodes, '\t')}</Project>
`
}

function createAssignments(tasks: readonly MsProjectTask[]): XmlNode[] {
  return tasks
    .flatMap(({ uid, assignments }) => assignments.map((assignment) => ({ taskUid: uid, ...assignment })))
    .map(({ taskUid, resourceUid, percent, workMinutes }, index) => [
      'Assignment',
      [
        ['UID', index + 1],
        ['TaskUID', taskUid],
        ['ResourceUID', resourceUid],
        ['Units', percent / 100],
        ['Work', toDuration(workMinutes)],
      ],
    ])
}
