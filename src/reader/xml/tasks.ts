import type {
  MsProjectAssignment,
  MsProjectBaseline,
  MsProjectDependency,
  MsProjectTask,
  MsProjectTaskType,
} from '../../types/project.ts'
import type { XmlElement } from './xmlElement.ts'

import { CONSTRAINT_TYPES, DEPENDENCY_TYPES, PROJECT_SUMMARY_UID, toLag } from '../../codes.ts'
import { getFlag, getItems, getMinutes, getNumber, getText } from './values.ts'

const DEFAULT_PRIORITY = 500

export function readTasks(
  project: XmlElement,
  assignmentsByTask: ReadonlyMap<number, MsProjectAssignment[]>
): MsProjectTask[] {
  // The last task of every level. Only the level says which task is the parent.
  const parentUids: number[] = []

  return getTaskElements(project).map((element): MsProjectTask => {
    const uid = getUid(element)
    const level = getNumber(element, 'OutlineLevel') ?? 1
    parentUids.length = level
    parentUids[level] = uid
    const wbs = getText(element, 'WBS')
    return {
      uid,
      id: getNumber(element, 'ID') ?? uid,
      parentUid: parentUids[level - 1] ?? null,
      name: getText(element, 'Name') ?? '',
      type: getType(element),
      isActive: getFlag(element, 'Active') ?? true,
      isManual: getFlag(element, 'Manual') ?? false,
      ...getSchedule(element),
      startText: getText(element, 'StartText'),
      finishText: getText(element, 'FinishText'),
      durationText: getText(element, 'DurationText'),
      deadline: getText(element, 'Deadline'),
      constraint: {
        type: CONSTRAINT_TYPES[getNumber(element, 'ConstraintType') ?? 0] ?? 'ASAP',
        date: getText(element, 'ConstraintDate'),
      },
      baselines: getBaselines(element),
      percentComplete: getNumber(element, 'PercentComplete') ?? 0,
      workMinutes: getMinutes(element, 'Work') ?? 0,
      priority: getNumber(element, 'Priority') ?? DEFAULT_PRIORITY,
      wbs: wbs === getText(element, 'OutlineNumber') ? undefined : wbs,
      assignments: assignmentsByTask.get(uid) ?? [],
    }
  })
}

export function readDependencies(project: XmlElement): MsProjectDependency[] {
  return getTaskElements(project).flatMap((element) =>
    (element.children.get('PredecessorLink') ?? []).map((link) => ({
      predecessorUid: Number(getText(link, 'PredecessorUID')),
      successorUid: getUid(element),
      type: DEPENDENCY_TYPES[getNumber(link, 'Type') ?? 1] ?? 'FS',
      lag: toLag(getNumber(link, 'LinkLag') ?? 0, getNumber(link, 'LagFormat') ?? 0),
    }))
  )
}

/** Without blank rows and the summary task of the whole project. */
function getTaskElements(project: XmlElement): XmlElement[] {
  return getItems(project, 'Tasks', 'Task').filter(
    (element) => !getFlag(element, 'IsNull') && getUid(element) !== PROJECT_SUMMARY_UID
  )
}

function getUid(element: XmlElement): number {
  return Number(getText(element, 'UID'))
}

/** Microsoft Project shows the values that the user has entered, and keeps its own calculated ones next to them. */
function getSchedule(element: XmlElement): Pick<MsProjectTask, 'start' | 'finish' | 'durationMinutes'> {
  const prefix = getFlag(element, 'Manual') ? 'Manual' : ''
  return {
    start: getText(element, `${prefix}Start`),
    finish: getText(element, `${prefix}Finish`),
    durationMinutes: getMinutes(element, `${prefix}Duration`),
  }
}

function getBaselines(element: XmlElement): MsProjectBaseline[] {
  return (element.children.get('Baseline') ?? [])
    .map((baseline) => ({
      number: getNumber(baseline, 'Number') ?? 0,
      start: getText(baseline, 'Start'),
      finish: getText(baseline, 'Finish'),
    }))
    .filter(({ start, finish }) => start !== undefined || finish !== undefined)
}

function getType(element: XmlElement): MsProjectTaskType {
  if (getFlag(element, 'Summary')) {
    return 'summary'
  }
  return getFlag(element, 'Milestone') ? 'milestone' : 'task'
}
