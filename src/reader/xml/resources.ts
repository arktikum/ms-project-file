import type { MsProjectAssignment, MsProjectResource } from '../../types/project.ts'
import type { XmlElement } from './xmlElement.ts'

import { UNNAMED_RESOURCE_UID } from '../../codes.ts'
import { getFlag, getItems, getMinutes, getNumber, getText } from './values.ts'

const WORK_TYPE = 1

export function readResources(project: XmlElement): MsProjectResource[] {
  return getItems(project, 'Resources', 'Resource')
    .filter((element) => !getFlag(element, 'IsNull'))
    .map((element) => ({
      uid: Number(getText(element, 'UID')),
      name: getText(element, 'Name') ?? '',
      isWork: getNumber(element, 'Type') === WORK_TYPE,
    }))
    .filter(({ uid }) => uid !== UNNAMED_RESOURCE_UID)
}

/** Returns assignments by the uid of their task. */
export function readAssignments(project: XmlElement): Map<number, MsProjectAssignment[]> {
  const assignmentsByTask = new Map<number, MsProjectAssignment[]>()
  for (const element of getItems(project, 'Assignments', 'Assignment')) {
    const taskUid = Number(getText(element, 'TaskUID'))
    const resourceUid = Number(getText(element, 'ResourceUID'))
    // Tasks without resources have an assignment too, with a negative number.
    if (resourceUid > 0) {
      const assignment = {
        resourceUid,
        percent: Math.round((getNumber(element, 'Units') ?? 1) * 100),
        workMinutes: getMinutes(element, 'Work') ?? 0,
      }
      assignmentsByTask.set(taskUid, [...(assignmentsByTask.get(taskUid) ?? []), assignment])
    }
  }
  return assignmentsByTask
}
