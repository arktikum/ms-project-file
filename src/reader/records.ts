import { toDataView } from './values.ts'

export interface StoredRecord {
  /** The record of a deleted item or a blank row. */
  isEmpty: boolean
  /** Values of yes/no fields. */
  bits: Uint8Array
  /** Starts with the record, and goes on with the rest of the stream. Records can be stored in any order. */
  data: Uint8Array
}

export const META_HEADER_SIZE = 16
const ENTRY_HEADER_SIZE = 8
const DELETED = 0x02
const BLANK = 0x04

/** Splits data into records. The `meta` stream has an entry for each of them. */
export function readRecords(meta: Uint8Array, data: Uint8Array, entrySize: number): StoredRecord[] {
  const view = toDataView(meta)
  // There can be more entries, but those are leftovers.
  const count = view.getUint32(8, true)

  return Array.from({ length: count }, (_, index) => {
    const entry = META_HEADER_SIZE + index * entrySize
    return {
      isEmpty: (view.getUint32(entry, true) & (DELETED | BLANK)) !== 0,
      bits: meta.subarray(entry + ENTRY_HEADER_SIZE, entry + entrySize),
      data: data.subarray(view.getUint32(entry + 4, true)),
    }
  })
}
