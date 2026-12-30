import type { MsProjectDependency, MsProjectDependencyType } from '../types/project.ts'
import type { Table } from './table.ts'

import { readRecords } from './records.ts'
import { toDataView } from './values.ts'

const TYPES: readonly MsProjectDependencyType[] = ['FF', 'FS', 'SF', 'SS']

/** The same numbers as in `LagFormat` of the Microsoft Project XML format. */
const PERCENT = 19
const ELAPSED_PERCENT = 20
const ELAPSED_UNITS = [4, 6, 8, 10, 12, ELAPSED_PERCENT]
const TENTHS_PER_MINUTE = 10

const ENTRY_SIZE = 10
const PROJECT_2010_FIRST_FIELD = 9

export function readDependencies({ getStream, fields }: Table): MsProjectDependency[] {
  const isProject2010 = fields.get(PROJECT_2010_FIRST_FIELD)?.offset === 0
  const [lagOffset, unitOffset] = isProject2010 ? [16, 14] : [14, 18]

  return readRecords(getStream('FixedMeta'), getStream('FixedData'), ENTRY_SIZE)
    .filter(({ isEmpty }) => !isEmpty)
    .map(({ data }) => {
      const view = toDataView(data)
      const lag = view.getInt32(lagOffset, true)
      const unit = view.getUint16(unitOffset, true)
      const isPercent = unit === PERCENT || unit === ELAPSED_PERCENT
      return {
        predecessorUid: view.getInt32(4, true),
        successorUid: view.getInt32(8, true),
        type: TYPES[view.getUint16(12, true)] ?? 'FS',
        lag: {
          value: isPercent ? lag : lag / TENTHS_PER_MINUTE,
          unit: isPercent ? 'percent' : 'minutes',
          elapsed: ELAPSED_UNITS.includes(unit),
        },
      }
    })
}
