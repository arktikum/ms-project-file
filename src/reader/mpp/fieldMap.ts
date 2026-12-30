import { toDataView } from './values.ts'

export interface FieldLocation {
  /** Position in the field map. A yes/no field is stored in the bit with this number. */
  index: number
  /** Records are split between two streams. */
  block: number
  offset: number
}

const ENTRY_SIZE = 28
const NO_OFFSET = 0xffff
/** Fields of these categories are only stored as bits. */
const BIT_CATEGORIES = [0x0b, 0x64]

/** Reads where each field is in a record. It depends on the version of Microsoft Project that saved the file. */
export function readFieldMap(bytes: Uint8Array): Map<number, FieldLocation> {
  const view = toDataView(bytes)
  const fields = new Map<number, FieldLocation>()
  let block = 0
  let lastOffset = 0
  for (let index = 0; index < Math.floor(bytes.length / ENTRY_SIZE); index += 1) {
    const entry = index * ENTRY_SIZE
    const offset = view.getUint16(entry + 4, true)
    const field = view.getUint16(entry + 12, true)
    const category = view.getUint16(entry + 20, true)

    if (offset !== NO_OFFSET && !BIT_CATEGORIES.includes(category)) {
      // Offsets only grow inside of a block, so a smaller one starts the next block.
      if (offset < lastOffset) {
        block += 1
      }
      lastOffset = offset
    }
    fields.set(field, { index, block, offset })
  }
  return fields
}
