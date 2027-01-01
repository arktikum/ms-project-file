import type { MsProjectDependency } from '../../types/project.ts'
import type { Table } from './table.ts'

import { DEPENDENCY_TYPES, toLag } from '../../codes.ts'
import { readRecords } from './records.ts'
import { toDataView } from './values.ts'

const ENTRY_SIZE = 10
const PROJECT_2010_FIRST_FIELD = 9

export function readDependencies({ getStream, fields }: Table): MsProjectDependency[] {
  const isProject2010 = fields.get(PROJECT_2010_FIRST_FIELD)?.offset === 0
  const [lagOffset, unitOffset] = isProject2010 ? [16, 14] : [14, 18]

  return readRecords(getStream('FixedMeta'), getStream('FixedData'), ENTRY_SIZE)
    .filter(({ isEmpty }) => !isEmpty)
    .map(({ data }) => {
      const view = toDataView(data)
      return {
        predecessorUid: view.getInt32(4, true),
        successorUid: view.getInt32(8, true),
        type: DEPENDENCY_TYPES[view.getUint16(12, true)] ?? 'FS',
        lag: toLag(view.getInt32(lagOffset, true), view.getUint16(unitOffset, true)),
      }
    })
}
