import { toDataView } from './values.ts'

export const PROPERTY = {
  projectStart: 0x02400002,
  title: 0x02400008,
  calendarName: 0x0240000e,
  minutesPerDay: 0x0240001d,
  taskFields: 0x00020014,
  resourceFields: 0x00020015,
  dependencyFields: 0x00020016,
  assignmentFields: 0x00020017,
} as const

const HEADER_SIZE = 16
const ENTRY_HEADER_SIZE = 12

/** Reads the project properties by their numbers. */
export function readPropertyList(bytes: Uint8Array): Map<number, Uint8Array> {
  const view = toDataView(bytes)
  const properties = new Map<number, Uint8Array>()
  let offset = HEADER_SIZE
  for (let count = view.getUint16(12, true); count > 0; count -= 1) {
    const size = view.getUint32(offset, true)
    const start = offset + ENTRY_HEADER_SIZE
    properties.set(view.getUint32(offset + 4, true), bytes.subarray(start, start + size))
    // Entries start at even offsets.
    offset = start + size + (size % 2)
  }
  return properties
}
