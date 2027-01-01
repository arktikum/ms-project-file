import type { MsProjectAssignment, MsProjectBaseline, MsProjectTask, MsProjectTaskType } from '../../types/project.ts'
import type { SeparateValues, Table, TableRecord } from './table.ts'

import { CONSTRAINT_TYPES, PROJECT_SUMMARY_UID } from '../../codes.ts'
import { readSeparateValues, readTable } from './table.ts'
import { WORK_UNITS_PER_MINUTE } from './values.ts'

/** The same numbers as in `PjField` of Microsoft Project VBA, without the prefix `0x0B40`. */
const FIELD = {
  work: 0,
  name: 14,
  wbs: 16,
  constraintType: 17,
  constraintDate: 18,
  id: 23,
  milestone: 24,
  priority: 25,
  duration: 29,
  percentComplete: 32,
  start: 35,
  finish: 36,
  uid: 86,
  summary: 92,
  parentUid: 160,
  deadline: 437,
  manualStart: 1283,
  manualFinish: 1284,
  startText: 1285,
  finishText: 1286,
  durationText: 1287,
  manualDuration: 1288,
} as const

/**
 * These fields have changed between versions of Microsoft Project, from the newest to the oldest one. Newer versions keep
 * the older fields with a different meaning, so the first `manual` field that a file has tells its version.
 */
const VERSION_FIELDS = [
  { manual: 1408, active: 1332 },
  { manual: 1379, active: 1332 },
  { manual: 1250, active: 1173 },
]

/** Start dates of `Baseline` and of the ones from `Baseline 1` to `Baseline 10`. The finish is always the next field. */
const BASELINE_START_FIELDS = [43, 482, 493, 504, 515, 526, 544, 555, 566, 577, 588]

const ENTRY_SIZE = 47
const NO_DURATION = -1
const TENTHS_PER_MINUTE = 10

export function readTasks(
  table: Table,
  assignmentsByTask: ReadonlyMap<number, MsProjectAssignment[]>
): MsProjectTask[] {
  const values = readSeparateValues(table)
  const { getText } = values
  const versionFields = VERSION_FIELDS.find(({ manual }) => table.fields.has(manual))
  if (!versionFields) {
    throw new Error('Unknown version of Microsoft Project')
  }

  return readTable(table, ENTRY_SIZE)
    .map((record): MsProjectTask => {
      const uid = record.getInt32(FIELD.uid)
      const parentUid = record.getInt32(FIELD.parentUid)
      const isManual = record.getFlag(versionFields.manual)
      return {
        uid,
        id: record.getInt32(FIELD.id),
        parentUid: parentUid === PROJECT_SUMMARY_UID ? null : parentUid,
        name: getText(uid, FIELD.name) ?? '',
        type: getType(record),
        isActive: record.getFlag(versionFields.active),
        isManual,
        ...getSchedule(record, isManual),
        startText: getText(uid, FIELD.startText),
        finishText: getText(uid, FIELD.finishText),
        durationText: getText(uid, FIELD.durationText),
        deadline: record.getDateTime(FIELD.deadline),
        constraint: {
          type: CONSTRAINT_TYPES[record.getUint16(FIELD.constraintType)] ?? 'ASAP',
          date: record.getDateTime(FIELD.constraintDate),
        },
        baselines: getBaselines(values, uid),
        percentComplete: record.getUint16(FIELD.percentComplete),
        workMinutes: record.getFloat64(FIELD.work) / WORK_UNITS_PER_MINUTE,
        priority: record.getUint16(FIELD.priority),
        wbs: getText(uid, FIELD.wbs),
        assignments: assignmentsByTask.get(uid) ?? [],
      }
    })
    .filter(({ uid }) => uid !== PROJECT_SUMMARY_UID)
    .sort((a, b) => a.id - b.id)
}

/** Microsoft Project shows the values that the user has entered, and keeps its own calculated ones next to them. */
function getSchedule(
  record: TableRecord,
  isManual: boolean
): Pick<MsProjectTask, 'start' | 'finish' | 'durationMinutes'> {
  const duration = record.getInt32(isManual ? FIELD.manualDuration : FIELD.duration)
  return {
    start: record.getDateTime(isManual ? FIELD.manualStart : FIELD.start),
    finish: record.getDateTime(isManual ? FIELD.manualFinish : FIELD.finish),
    durationMinutes: duration === NO_DURATION ? undefined : duration / TENTHS_PER_MINUTE,
  }
}

function getBaselines({ getDateTime }: SeparateValues, uid: number): MsProjectBaseline[] {
  return BASELINE_START_FIELDS.map((field, number) => ({
    number,
    start: getDateTime(uid, field),
    finish: getDateTime(uid, field + 1),
  })).filter(({ start, finish }) => start !== undefined || finish !== undefined)
}

function getType(record: TableRecord): MsProjectTaskType {
  if (record.getFlag(FIELD.summary)) {
    return 'summary'
  }
  return record.getFlag(FIELD.milestone) ? 'milestone' : 'task'
}
