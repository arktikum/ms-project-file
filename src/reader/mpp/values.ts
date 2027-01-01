import type { LocalDateTime } from '../../types/project.ts'

/** Work is stored in thousandths of a minute. */
export const WORK_UNITS_PER_MINUTE = 1000

const DAY = 24 * 60 * 60 * 1000
const TENTH_OF_MINUTE = 6 * 1000
/** Dates are stored as a number of days since this one. */
const FIRST_DAY = Date.UTC(1983, 11, 31)
/** The same day as a number of days since 1970. */
export const FIRST_DAY_NUMBER = FIRST_DAY / DAY
const NO_DATE = 0xffff

export function toDataView(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
}

export function readDateTime(view: DataView, offset: number): LocalDateTime | undefined {
  const time = view.getUint16(offset, true)
  const day = view.getUint16(offset + 2, true)
  if (day === NO_DATE) {
    return undefined
  }
  return new Date(FIRST_DAY + day * DAY + time * TENTH_OF_MINUTE).toISOString().slice(0, 'YYYY-MM-DDTHH:MM:SS'.length)
}

export function readText(bytes: Uint8Array): string {
  return new TextDecoder('utf-16le').decode(bytes).replace(/\0.*$/s, '')
}
