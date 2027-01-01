import { deepEqual } from 'node:assert/strict'
import { describe, it } from 'vitest'

import { parseProject } from '../src/index.ts'
import { parseSample } from './samples.ts'

describe('parseProject with XML', () => {
  it.each([
    ['mspdiresource.xml', 'mpp14resource.mpp'],
    ['mspdinulltasks.xml', 'mpp14nulltasks.mpp'],
    [
      'generated/assignment-text/assignment-text-project2019-mspdi.xml',
      'generated/assignment-text/assignment-text-project2019-mpp14.mpp',
    ],
    [
      'generated/task-textvalues/task-textvalues-project2019-mspdi.xml',
      'generated/task-textvalues/task-textvalues-project2019-mpp14.mpp',
    ],
    ...[2010, 2013, 2016].map((version) => [
      `generated/calendar-recurring-exceptions/calendar-recurring-exceptions-project${version}-mspdi.xml`,
      `generated/calendar-recurring-exceptions/calendar-recurring-exceptions-project${version}-mpp14.mpp`,
    ]),
    ...[2010, 2013, 2016, 2019].map((version) => [
      `generated/task-baselines/task-baselines-project${version}-mspdi.xml`,
      `generated/task-baselines/task-baselines-project${version}-mpp14.mpp`,
    ]),
  ])('reads the same from %s as from the .mpp file', async (xmlPath, mppPath) => {
    const xml = await parseSample(xmlPath)
    const mpp = await parseSample(mppPath)

    // The title isn't exported to these files.
    deepEqual({ ...xml, title: mpp.title }, mpp)
  })

  it.each([2003, 2007, 2019])('reads types and lags of dependencies exported from Project %i', async (version) => {
    const xml = await parseSample(`generated/task-links/task-links-project${version}-mspdi.xml`)
    const mpp = await parseSample('generated/task-links/task-links-project2019-mpp14.mpp')

    deepEqual(xml.dependencies, mpp.dependencies)
  })

  it('finds parents by the outline level', () => {
    const { tasks } = parseTasks(`
      <Task><UID>0</UID><OutlineLevel>0</OutlineLevel><Summary>1</Summary></Task>
      <Task><UID>5</UID><OutlineLevel>1</OutlineLevel><Summary>1</Summary></Task>
      <Task><UID>3</UID><OutlineLevel>2</OutlineLevel><Summary>1</Summary></Task>
      <Task><UID>8</UID><OutlineLevel>3</OutlineLevel></Task>
      <Task><UID>2</UID><OutlineLevel>2</OutlineLevel><Milestone>1</Milestone></Task>
      <Task><UID>9</UID><OutlineLevel>1</OutlineLevel></Task>
    `)

    deepEqual(
      tasks.map(({ uid, parentUid, type }) => [uid, parentUid, type]),
      [
        [5, null, 'summary'],
        [3, 5, 'summary'],
        [8, 3, 'task'],
        [2, 5, 'milestone'],
        [9, null, 'task'],
      ]
    )
  })

  it('returns only custom WBS codes', () => {
    const { tasks } = parseTasks(`
      <Task><UID>1</UID><WBS>1</WBS><OutlineNumber>1</OutlineNumber></Task>
      <Task><UID>2</UID><WBS>API-2</WBS><OutlineNumber>2</OutlineNumber></Task>
    `)

    deepEqual(
      tasks.map(({ wbs }) => wbs),
      [undefined, 'API-2']
    )
  })

  it('reads inactive tasks and lags in percent', () => {
    const { tasks, dependencies } = parseTasks(`
      <Task><UID>1</UID><Active>0</Active></Task>
      <Task>
        <UID>2</UID>
        <Active>1</Active>
        <PredecessorLink>
          <PredecessorUID>1</PredecessorUID><Type>3</Type><LinkLag>-50</LinkLag><LagFormat>20</LagFormat>
        </PredecessorLink>
      </Task>
    `)

    deepEqual(
      tasks.map(({ isActive }) => isActive),
      [false, true]
    )
    deepEqual(dependencies, [
      { predecessorUid: 1, successorUid: 2, type: 'SS', lag: { value: -50, unit: 'percent', elapsed: true } },
    ])
  })

  it('decodes special characters in names', () => {
    const { tasks } = parseTasks(`
      <Task><UID>1</UID><Name>R&amp;D &lt;Q1&gt; &#8211; caf&#xE9;</Name></Task>
      <!-- <Task><UID>2</UID></Task> -->
      <Task><UID>3</UID><Name><![CDATA[A & <B>]]></Name></Task>
    `)

    deepEqual(
      tasks.map(({ name }) => name),
      ['R&D <Q1> – café', 'A & <B>']
    )
  })
})

function parseTasks(tasks: string) {
  const xml = `<?xml version="1.0"?><Project xmlns="http://schemas.microsoft.com/project"><Tasks>${tasks}</Tasks></Project>`
  return parseProject(new TextEncoder().encode(xml))
}
