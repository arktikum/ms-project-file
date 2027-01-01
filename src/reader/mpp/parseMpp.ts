import type { MsProject } from '../../types/project.ts'
import type { Table } from './table.ts'

import { readAssignments } from './assignments.ts'
import { readCalendar } from './calendar.ts'
import { isCompoundFile, readCompoundFile } from './compoundFile.ts'
import { readDependencies } from './dependencies.ts'
import { readFieldMap } from './fieldMap.ts'
import { PROPERTY, readPropertyList } from './propertyList.ts'
import { readResources } from './resources.ts'
import { readTasks } from './tasks.ts'
import { readDateTime, readText, toDataView } from './values.ts'

/** The folder with project data. Older versions of Microsoft Project use other names, and store the data differently. */
const PROJECT_FOLDER = '   114'

/** Parses an `.mpp` file saved by Microsoft Project 2010 or later. */
export function parseMpp(bytes: Uint8Array): MsProject {
  if (!isCompoundFile(bytes)) {
    throw new Error('This is not an .mpp file')
  }
  const streams = readCompoundFile(bytes)
  if (!streams.has(`${PROJECT_FOLDER}/Props`)) {
    throw new Error('Only .mpp files of Microsoft Project 2010 and later are supported')
  }

  const getStream = (path: string): Uint8Array => {
    const stream = streams.get(`${PROJECT_FOLDER}/${path}`)
    if (!stream) {
      throw new Error(`The file has no ${path} stream`)
    }
    return stream
  }

  const properties = readPropertyList(getStream('Props'))
  const getProperty = (property: number): Uint8Array => {
    const value = properties.get(property)
    if (!value) {
      throw new Error(`The file has no property ${property}`)
    }
    return value
  }

  const getTable = (folder: string, fields: number): Table => ({
    getStream: (name) => getStream(`${folder}/${name}`),
    fields: readFieldMap(getProperty(fields)),
  })

  const title = properties.get(PROPERTY.title)
  const start = properties.get(PROPERTY.projectStart)
  const assignmentsByTask = readAssignments(getTable('TBkndAssn', PROPERTY.assignmentFields))
  return {
    title: title && readText(title),
    start: start && readDateTime(toDataView(start), 0),
    minutesPerDay: toDataView(getProperty(PROPERTY.minutesPerDay)).getUint32(0, true),
    calendar: readCalendar(
      { getStream: (name) => getStream(`TBkndCal/${name}`) },
      readText(getProperty(PROPERTY.calendarName))
    ),
    tasks: readTasks(getTable('TBkndTask', PROPERTY.taskFields), assignmentsByTask),
    dependencies: readDependencies(getTable('TBkndCons', PROPERTY.dependencyFields)),
    resources: readResources(getTable('TBkndRsc', PROPERTY.resourceFields)),
  }
}
