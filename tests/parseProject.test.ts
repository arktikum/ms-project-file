import { deepEqual, equal } from 'node:assert/strict'
import { describe, it } from 'vitest'

import { parseSample } from './samples.ts'

/** Each of them stores some of the data differently. */
const VERSIONS = [2010, 2013, 2016, 2019]

describe('parseProject', () => {
  it('reads tasks in the order of rows, with their hierarchy and progress', async () => {
    const { title, start, minutesPerDay, tasks } = await parseSample('mpp14baseline.mpp')

    deepEqual(
      { title, start, minutesPerDay },
      {
        title: 'MPP12BaselineTest-9',
        start: '2006-08-24T08:00:00',
        minutesPerDay: 480,
      }
    )
    deepEqual(
      tasks.map(({ uid, parentUid, name, type, percentComplete }) => [uid, parentUid, name, type, percentComplete]),
      [
        [1, null, 'Base Task', 'summary', 57],
        [2, 1, 'Subtask 1', 'task', 100],
        [3, 1, 'Subtask 2', 'task', 100],
        [4, 1, 'Subtask 3', 'task', 0],
        [7, 1, 'Subtask 4', 'task', 50],
        [6, 1, 'Subtask 5', 'task', 0],
        [5, 1, 'Complete', 'milestone', 0],
        [8, null, 'Complex Outline Number', 'summary', 0],
        [9, 8, 'Subtask A', 'summary', 0],
        [10, 9, 'Subtask A1', 'task', 0],
        [11, 9, 'Subtask A2', 'task', 0],
        [12, 8, 'Subtask B', 'summary', 0],
        [13, 12, 'Subtask B1', 'summary', 0],
        [14, 13, 'Subtask B1a', 'task', 0],
      ]
    )
  })

  it('skips blank rows', async () => {
    const { tasks } = await parseSample('mpp14nulltasks.mpp')

    deepEqual(
      tasks.map(({ id, name }) => [id, name]),
      [
        [1, 'Task 1'],
        [3, 'Task 2'],
        [4, 'Task 3'],
        [6, 'Task 4'],
        [8, 'Task 5'],
      ]
    )
  })

  it('skips deleted tasks that are still in the file', async () => {
    const { tasks } = await parseSample('task/task-deletion/task-deletion2-project2013-mpp14.mpp')

    deepEqual(
      tasks.map(({ name }) => name),
      ['T1', 'T2', 'T4', 'T5']
    )
  })

  it.each(VERSIONS)('uses the entered dates of manually scheduled tasks in Project %i', async (version) => {
    const { tasks } = await parseSample(`generated/assignment-text/assignment-text-project${version}-mpp14.mpp`)

    equal(tasks.length, 30)
    // The calculated dates are in 2018.
    for (const { start, finish } of tasks) {
      deepEqual([start, finish], ['2016-01-04T08:00:00', '2016-01-15T17:00:00'])
    }
  })

  it('uses the entered dates of manually scheduled tasks in Microsoft 365', async () => {
    const { tasks } = await parseSample('mpp14timephasedsegmentsmanual.mpp')

    // The calculated dates start at 08:00.
    deepEqual([...new Set(tasks.map(({ start }) => start))], ['2011-02-07T07:00:00'])
  })

  it('ignores the entered dates of a task that is scheduled automatically again', async () => {
    const { tasks } = await parseSample('generated/data-links/data-links-project2010-mpp14.mpp')

    equal(tasks[0]?.start, '2014-01-01T09:00:00')
    equal(tasks[0]?.finish, '2014-01-08T09:00:00')
  })

  it('reads deadlines, constraints, priority and work', async () => {
    const { tasks } = await parseSample('mpp14task.mpp')

    const { deadline, constraint, priority, workMinutes } = tasks[0]!
    deepEqual(
      { deadline, constraint, priority, workMinutes },
      {
        deadline: '2006-08-30T17:00:00',
        constraint: { type: 'MSO', date: '2006-08-23T08:00:00' },
        priority: 600,
        workMinutes: 2400,
      }
    )
  })

  it('reads the dates of a baseline', async () => {
    const { tasks } = await parseSample('mpp14baseline.mpp')

    deepEqual(tasks[1]?.baselines, [{ number: 0, start: '2006-08-24T08:00:00', finish: '2006-08-28T17:00:00' }])
  })

  it('reads additional baselines', async () => {
    const { tasks } = await parseSample('mpp14baselines.mpp')

    // The main one has no dates. In the others, the day is the number of the baseline.
    deepEqual(
      tasks[0]?.baselines.map(({ number, start, finish }) => [number, start?.slice(0, 10), finish?.slice(0, 10)]),
      Array.from({ length: 10 }, (_, index) => {
        const day = String(index + 1).padStart(2, '0')
        return [index + 1, `2001-01-${day}`, `2000-01-${day}`]
      })
    )
  })

  it('reads working hours and holidays', async () => {
    const { calendar } = await parseSample('mpp14exceptions.mpp')

    const day = [
      { from: '08:00', to: '12:00' },
      { from: '13:00', to: '17:00' },
    ]
    equal(calendar.name, 'Standard')
    // Saturday is a working day, and Tuesday is a day off.
    deepEqual(calendar.weekDays, [[], day, [], day, day, day, day])
    deepEqual(calendar.exceptions.slice(0, 2), [
      { start: '2008-03-05', finish: '2008-03-05', hours: [] },
      { start: '2008-03-09', finish: '2008-03-09', hours: day },
    ])
  })

  it.each(['daily', 'yearly', 'monthly', 'weekly'])(
    'uses the %s exception, and not the more frequent ones on the same day',
    async (type) => {
      const { calendar } = await parseSample(`calendar-exception-precedence-${type}.mpp`)

      // Only this one is a day off.
      deepEqual(
        calendar.exceptions.find(({ start }) => start === '2023-05-12'),
        { start: '2023-05-12', finish: '2023-05-12', hours: [] }
      )
    }
  )

  it('reads texts that are entered instead of dates and durations', async () => {
    const { tasks } = await parseSample('generated/task-textvalues/task-textvalues-project2019-mpp14.mpp')

    deepEqual(
      tasks.slice(0, 3).map(({ startText, finishText, durationText }) => [startText, finishText, durationText]),
      [
        ['AAA', undefined, undefined],
        [undefined, 'BBB', undefined],
        [undefined, undefined, 'CCC'],
      ]
    )
  })

  it.each([2010, 2013])('reads inactive tasks in Project %i', async (version) => {
    const { tasks } = await parseSample(`taskFlags-mpp14Project${version}.mpp`)

    // The names say what is set in the task.
    deepEqual(
      tasks.filter(({ isActive }) => !isActive).map(({ name }) => name),
      ['Active: Off', 'Active: Off']
    )
  })

  it('reads resources and who works on a task', async () => {
    const { resources, tasks } = await parseSample('mpp14resource.mpp')

    deepEqual(resources, [
      { uid: 1, name: 'Wade Golden', isWork: true },
      { uid: 2, name: 'Jon Iles', isWork: true },
      { uid: 3, name: 'Brian Leach', isWork: true },
      { uid: 4, name: 'Concrete', isWork: false },
    ])
    deepEqual(
      tasks.find(({ uid }) => uid === 2)?.assignments.map(({ resourceUid }) => resourceUid),
      [1, 2, 3]
    )
  })

  it('skips deleted assignments that are still in the file', async () => {
    const { tasks } = await parseSample(
      'assignment/assignment-deletion/deleted-resource-assignments-mpp14-project2013.mpp'
    )

    deepEqual(
      tasks[0]?.assignments.map(({ resourceUid }) => resourceUid),
      [1, 3, 5, 7, 9]
    )
  })

  it.each(VERSIONS)('reads types and lags of dependencies in Project %i', async (version) => {
    const { dependencies } = await parseSample(`generated/task-links/task-links-project${version}-mpp14.mpp`)

    deepEqual(
      dependencies.map(({ predecessorUid, successorUid, type, lag }) => [
        predecessorUid,
        successorUid,
        type,
        lag.value,
      ]),
      [
        [1, 2, 'FS', 0],
        [3, 4, 'FS', 480],
        [5, 6, 'FS', 960],
        [7, 8, 'FS', 2400],
        [9, 10, 'FS', 4800],
        [11, 12, 'SF', 960],
        [13, 14, 'SS', 960],
        [15, 16, 'FF', 960],
      ]
    )
  })
})
