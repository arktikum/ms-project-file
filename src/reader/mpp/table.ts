import type { LocalDateTime } from '../../types/project.ts'
import type { FieldLocation } from './fieldMap.ts'
import type { StoredRecord } from './records.ts'

import { META_HEADER_SIZE, readRecords } from './records.ts'
import { readDateTime, readText, toDataView } from './values.ts'

export interface Table {
  getStream: (name: string) => Uint8Array
  fields: ReadonlyMap<number, FieldLocation>
}

/** Reads the records of a table, without the deleted ones. */
export function readTable({ getStream, fields }: Table, entrySize: number): TableRecord[] {
  const meta = getStream('FixedMeta')
  const secondMeta = getStream('Fixed2Meta')
  // The size is different in each version of Microsoft Project, but both streams have the same number of entries.
  const entryCount = (meta.length - META_HEADER_SIZE) / entrySize
  const secondEntrySize = (secondMeta.length - META_HEADER_SIZE) / entryCount
  const secondBlocks = readRecords(secondMeta, getStream('Fixed2Data'), secondEntrySize)

  return readRecords(meta, getStream('FixedData'), entrySize).flatMap((firstBlock, index) => {
    const secondBlock = secondBlocks[index]
    return firstBlock.isEmpty || !secondBlock ? [] : [new TableRecord(fields, [firstBlock, secondBlock])]
  })
}

export interface SeparateValues {
  findUid: (field: number, text: string) => number | undefined
  getBytes: (uid: number, field: number) => Uint8Array | undefined
  getText: (uid: number, field: number) => string | undefined
  getDateTime: (uid: number, field: number) => LocalDateTime | undefined
}

/** Texts and dates of baselines are stored separately from records. They are found by the uid of the record. */
export function readSeparateValues({ getStream }: Pick<Table, 'getStream'>): SeparateValues {
  const metaView = toDataView(getStream('VarMeta'))
  const data = getStream('Var2Data')
  const dataView = toDataView(data)

  const offsets = new Map<string, number>()
  const uids = new Set<number>()
  for (let entry = 24; entry < metaView.byteLength; entry += 12) {
    const uid = metaView.getUint32(entry, true)
    const field = metaView.getUint16(entry + 8, true)
    offsets.set(`${uid}/${field}`, metaView.getUint32(entry + 4, true))
    uids.add(uid)
  }

  const getBytes = (uid: number, field: number): Uint8Array | undefined => {
    const offset = offsets.get(`${uid}/${field}`)
    if (offset === undefined) {
      return undefined
    }
    const start = offset + 4
    return data.subarray(start, start + dataView.getUint32(offset, true))
  }

  const getText = (uid: number, field: number): string | undefined => {
    const bytes = getBytes(uid, field)
    return bytes && (readText(bytes) || undefined)
  }

  return {
    findUid: (field, text) => [...uids].find((uid) => getText(uid, field) === text),
    getBytes,
    getText,
    getDateTime: (uid, field) => {
      const bytes = getBytes(uid, field)
      return bytes && readDateTime(toDataView(bytes), 0)
    },
  }
}

export class TableRecord {
  private readonly blocks: DataView[]
  private readonly bits: Uint8Array

  constructor(
    private readonly fields: Table['fields'],
    blocks: readonly [StoredRecord, StoredRecord]
  ) {
    this.blocks = blocks.map(({ data }) => toDataView(data))
    this.bits = new Uint8Array(blocks.flatMap(({ bits }) => [...bits]))
  }

  getInt32(field: number): number {
    const [view, offset] = this.locate(field)
    return view.getInt32(offset, true)
  }

  getUint16(field: number): number {
    const [view, offset] = this.locate(field)
    return view.getUint16(offset, true)
  }

  getFloat64(field: number): number {
    const [view, offset] = this.locate(field)
    return view.getFloat64(offset, true)
  }

  getDateTime(field: number): LocalDateTime | undefined {
    return readDateTime(...this.locate(field))
  }

  getFlag(field: number): boolean {
    const index = this.getLocation(field).index
    const byte = this.bits[Math.floor(index / 8)] ?? 0
    return ((byte >> index % 8) & 1) === 1
  }

  private locate(field: number): [DataView, number] {
    const { block, offset } = this.getLocation(field)
    return [this.blocks[block] as DataView, offset]
  }

  private getLocation(field: number): FieldLocation {
    const location = this.fields.get(field)
    if (!location) {
      throw new Error(`The file has no field ${field}`)
    }
    return location
  }
}
