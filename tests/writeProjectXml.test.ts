import { deepEqual, equal } from 'node:assert/strict'
import { describe, it } from 'vitest'

import type { MsProject, MsProjectLag } from '../src/index.ts'

import { parseProjectXml, writeProjectXml } from '../src/index.ts'
import { parseSample } from './samples.ts'

describe('writeProjectXml', () => {
  it.each([
    'mpp14task.mpp',
    'mpp14resource.mpp',
    'mpp14baselines.mpp',
    'calendar-exception-precedence.mpp',
    'taskFlags-mpp14Project2013.mpp',
    'generated/assignment-text/assignment-text-project2019-mpp14.mpp',
    'generated/task-links/task-links-project2019-mpp14.mpp',
    'generated/task-textvalues/task-textvalues-project2019-mpp14.mpp',
  ])('writes everything that is read from %s', async (path) => {
    const project = await parseSample(path)

    deepEqual(parseProjectXml(writeProjectXml(project)), withoutBlankRows(project))
  })

  it('writes special characters and all kinds of lags', async () => {
    const project = await parseSample('generated/task-links/task-links-project2019-mpp14.mpp')
    const [task] = project.tasks
    const lags: MsProjectLag[] = [
      { value: -50, unit: 'percent', elapsed: false },
      { value: 50, unit: 'percent', elapsed: true },
      { value: 90, unit: 'minutes', elapsed: true },
    ]
    const changed: MsProject = {
      ...project,
      tasks: [{ ...task!, name: 'R&D <Q1>\u0000 – café' }, ...project.tasks.slice(1)],
      dependencies: lags.map((lag, index) => ({ predecessorUid: 1, successorUid: index + 2, type: 'FS', lag })),
    }

    const { tasks, dependencies } = parseProjectXml(writeProjectXml(changed))
    equal(tasks[0]?.name, 'R&D <Q1> – café')
    deepEqual(dependencies, changed.dependencies)
  })
})

function withoutBlankRows(project: MsProject): MsProject {
  return { ...project, tasks: project.tasks.map((task, index) => ({ ...task, id: index + 1 })) }
}
