import type { MsProjectAssignment } from '../../types/project.ts'
import type { Table } from './table.ts'

import { readTable } from './table.ts'
import { WORK_UNITS_PER_MINUTE } from './values.ts'

const FIELD = {
  taskUid: 1,
  resourceUid: 2,
  units: 7,
  work: 8,
} as const

const ENTRY_SIZE = 34
const UNITS_PER_PERCENT = 100

/** Returns assignments by the uid of their task. */
export function readAssignments(table: Table): Map<number, MsProjectAssignment[]> {
  const assignmentsByTask = new Map<number, MsProjectAssignment[]>()
  for (const record of readTable(table, ENTRY_SIZE)) {
    const taskUid = record.getInt32(FIELD.taskUid)
    const resourceUid = record.getInt32(FIELD.resourceUid)
    // Tasks without resources have an assignment too, with a negative number.
    if (resourceUid > 0) {
      const assignment = {
        resourceUid,
        percent: record.getFloat64(FIELD.units) / UNITS_PER_PERCENT,
        workMinutes: record.getFloat64(FIELD.work) / WORK_UNITS_PER_MINUTE,
      }
      assignmentsByTask.set(taskUid, [...(assignmentsByTask.get(taskUid) ?? []), assignment])
    }
  }
  return assignmentsByTask
}
