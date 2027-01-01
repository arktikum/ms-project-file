import type { MsProject, MsProjectDependency, MsProjectTask } from '../types/project.ts'
import type { XmlNode } from './xmlText.ts'

import { CONSTRAINT_TYPES, DEPENDENCY_TYPES, fromLag } from '../codes.ts'
import { toDuration } from './values.ts'

const DAYS = 7

/** The schema of Microsoft Project requires this order of elements. */
export function createTasks({ tasks, dependencies }: Pick<MsProject, 'dependencies' | 'tasks'>): XmlNode[] {
  const levels = new Map<number | null, number>([[null, 0]])
  const dependenciesBySuccessor = new Map<number, MsProjectDependency[]>()
  for (const dependency of dependencies) {
    const { successorUid } = dependency
    dependenciesBySuccessor.set(successorUid, [...(dependenciesBySuccessor.get(successorUid) ?? []), dependency])
  }

  return tasks.map((task, index) => {
    const level = (levels.get(task.parentUid) ?? 0) + 1
    levels.set(task.uid, level)
    return createTask(task, index + 1, level, dependenciesBySuccessor.get(task.uid) ?? [])
  })
}

function createTask(
  task: MsProjectTask,
  id: number,
  level: number,
  dependencies: readonly MsProjectDependency[]
): XmlNode {
  const { start, finish, durationMinutes, percentComplete, constraint } = task
  const duration = toDuration(durationMinutes)
  const actualMinutes = durationMinutes && (durationMinutes * percentComplete) / 100

  return [
    'Task',
    [
      ['UID', task.uid],
      // Without gaps, because blank rows aren't written.
      ['ID', id],
      ['Name', task.name],
      ['Active', task.isActive],
      ['Manual', task.isManual],
      ['WBS', task.wbs],
      ['OutlineLevel', level],
      ['Priority', task.priority],
      ['StartText', task.startText],
      ['FinishText', task.finishText],
      ['DurationText', task.durationText],
      ['Start', start],
      ['Finish', finish],
      ['Duration', duration],
      ...(task.isManual
        ? ([
            ['ManualStart', start],
            ['ManualFinish', finish],
            ['ManualDuration', duration],
          ] as const)
        : []),
      ['DurationFormat', DAYS],
      ['Work', toDuration(task.workMinutes)],
      ['Milestone', task.type === 'milestone'],
      ['Summary', task.type === 'summary'],
      ['PercentComplete', percentComplete],
      ['ActualDuration', toDuration(actualMinutes)],
      ['RemainingDuration', toDuration(durationMinutes && durationMinutes - (actualMinutes ?? 0))],
      ['ConstraintType', CONSTRAINT_TYPES.indexOf(constraint.type)],
      ['ConstraintDate', constraint.date],
      ['Deadline', task.deadline],
      ...dependencies.map(createDependency),
      ...task.baselines.map(
        ({ number, start, finish }): XmlNode => [
          'Baseline',
          [
            ['Number', number],
            ['Start', start],
            ['Finish', finish],
          ],
        ]
      ),
    ],
  ]
}

function createDependency({ predecessorUid, type, lag }: MsProjectDependency): XmlNode {
  const { value, unit } = fromLag(lag)
  return [
    'PredecessorLink',
    [
      ['PredecessorUID', predecessorUid],
      ['Type', DEPENDENCY_TYPES.indexOf(type)],
      ['LinkLag', value],
      ['LagFormat', unit],
    ],
  ]
}
