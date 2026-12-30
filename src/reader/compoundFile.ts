import { toDataView } from './values.ts'

const SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]
const HEADER_SIZE = 512
const HEADER_FAT_ENTRIES = 109
const DIRECTORY_ENTRY_SIZE = 128
/** Sector numbers above it are markers, like the end of a chain. */
const MAX_SECTOR = 0xfffffffa
const NO_ENTRY = 0xffffffff

const STORAGE = 1
const STREAM = 2

interface DirectoryEntry {
  name: string
  type: number
  left: number
  right: number
  child: number
  firstSector: number
  size: number
}

export function isCompoundFile(bytes: Uint8Array): boolean {
  return bytes.length >= HEADER_SIZE && SIGNATURE.every((byte, index) => bytes[index] === byte)
}

/**
 * Reads an OLE compound file, which is a small file system inside of a file.
 * Returns the content of its streams by path, for example `folder/stream`.
 */
export function readCompoundFile(bytes: Uint8Array): Map<string, Uint8Array> {
  const header = toDataView(bytes)
  const sectorSize = 1 << header.getUint16(30, true)
  const miniSectorSize = 1 << header.getUint16(32, true)
  const miniStreamCutoff = header.getUint32(56, true)

  // The header takes the place of the first sector.
  const getSector = (sector: number) => bytes.subarray((sector + 1) * sectorSize, (sector + 2) * sectorSize)

  const fat = readUint32List(concat(readFatSectorNumbers(header, getSector).map(getSector)))
  const readSectors = (firstSector: number) => concat(getChain(fat, firstSector).map(getSector))

  const entries = readDirectory(readSectors(header.getUint32(48, true)))
  const root = entries[0]
  if (!root) {
    throw new Error('The compound file has no root entry')
  }

  // Small streams are stored together in one stream, which has its own sectors.
  const miniFat = readUint32List(readSectors(header.getUint32(60, true)))
  const miniStream = readSectors(root.firstSector)
  const readMiniSectors = (firstSector: number) =>
    concat(
      getChain(miniFat, firstSector).map((sector) =>
        miniStream.subarray(sector * miniSectorSize, (sector + 1) * miniSectorSize)
      )
    )

  const streams = new Map<string, Uint8Array>()
  const collectStreams = (index: number, parentPath: string): void => {
    const entry = entries[index]
    if (index === NO_ENTRY || !entry) {
      return
    }
    collectStreams(entry.left, parentPath)
    collectStreams(entry.right, parentPath)

    const path = parentPath + entry.name
    if (entry.type === STORAGE) {
      collectStreams(entry.child, `${path}/`)
    } else if (entry.type === STREAM) {
      const read = entry.size < miniStreamCutoff ? readMiniSectors : readSectors
      streams.set(path, read(entry.firstSector).subarray(0, entry.size))
    }
  }
  collectStreams(root.child, '')

  return streams
}

/** The header has the first numbers. The rest are in a chain of sectors that end with the number of the next one. */
function readFatSectorNumbers(header: DataView, getSector: (sector: number) => Uint8Array): number[] {
  const numbers = Array.from({ length: HEADER_FAT_ENTRIES }, (_, index) => header.getUint32(76 + index * 4, true))
  let nextSector = header.getUint32(68, true)
  for (let count = header.getUint32(72, true); count > 0 && nextSector <= MAX_SECTOR; count -= 1) {
    const sectorNumbers = readUint32List(getSector(nextSector))
    nextSector = sectorNumbers.pop() ?? NO_ENTRY
    numbers.push(...sectorNumbers)
  }
  return numbers.filter((sector) => sector <= MAX_SECTOR)
}

function getChain(fat: readonly number[], firstSector: number): number[] {
  const chain: number[] = []
  let sector = firstSector
  while (sector <= MAX_SECTOR) {
    if (chain.length > fat.length) {
      throw new Error('The compound file is damaged')
    }
    chain.push(sector)
    sector = fat[sector] ?? NO_ENTRY
  }
  return chain
}

function readDirectory(bytes: Uint8Array): DirectoryEntry[] {
  const view = toDataView(bytes)
  const entries: DirectoryEntry[] = []
  for (let offset = 0; offset < bytes.length; offset += DIRECTORY_ENTRY_SIZE) {
    const nameSize = view.getUint16(offset + 64, true)
    entries.push({
      name: new TextDecoder('utf-16le').decode(bytes.subarray(offset, offset + Math.max(nameSize - 2, 0))),
      type: view.getUint8(offset + 66),
      left: view.getUint32(offset + 68, true),
      right: view.getUint32(offset + 72, true),
      child: view.getUint32(offset + 76, true),
      firstSector: view.getUint32(offset + 116, true),
      size: view.getUint32(offset + 120, true),
    })
  }
  return entries
}

function readUint32List(bytes: Uint8Array): number[] {
  const view = toDataView(bytes)
  return Array.from({ length: Math.floor(bytes.length / 4) }, (_, index) => view.getUint32(index * 4, true))
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((size, part) => size + part.length, 0))
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}
