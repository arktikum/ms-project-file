import type { MsProject } from '../../types/project.ts'

import { readCalendar } from './calendar.ts'
import { readAssignments, readResources } from './resources.ts'
import { readDependencies, readTasks } from './tasks.ts'
import { getNumber, getText } from './values.ts'
import { parseXml } from './xmlElement.ts'

const DEFAULT_MINUTES_PER_DAY = 480

/** Parses the text of an `.xml` file exported from Microsoft Project 2002 or later. */
export function parseProjectXml(source: string): MsProject {
  const project = parseXml(source).children.get('Project')?.[0]
  if (!project) {
    throw new Error('This is not a Microsoft Project file')
  }

  return {
    title: getText(project, 'Title'),
    start: getText(project, 'StartDate'),
    minutesPerDay: getNumber(project, 'MinutesPerDay') ?? DEFAULT_MINUTES_PER_DAY,
    calendar: readCalendar(project),
    tasks: readTasks(project, readAssignments(project)),
    dependencies: readDependencies(project),
    resources: readResources(project),
  }
}
