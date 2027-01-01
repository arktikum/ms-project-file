import type { MsProjectResource } from '../../types/project.ts'
import type { Table } from './table.ts'

import { UNNAMED_RESOURCE_UID } from '../../codes.ts'
import { readSeparateValues, readTable } from './table.ts'

const FIELD = {
  id: 0,
  name: 1,
  uid: 27,
  work: 163,
} as const

const ENTRY_SIZE = 37

export function readResources(table: Table): MsProjectResource[] {
  const { getText } = readSeparateValues(table)
  return readTable(table, ENTRY_SIZE)
    .sort((a, b) => a.getInt32(FIELD.id) - b.getInt32(FIELD.id))
    .map((record) => {
      const uid = record.getInt32(FIELD.uid)
      return { uid, name: getText(uid, FIELD.name) ?? '', isWork: record.getFlag(FIELD.work) }
    })
    .filter(({ uid }) => uid !== UNNAMED_RESOURCE_UID)
}
