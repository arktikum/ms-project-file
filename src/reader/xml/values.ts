import type { XmlElement } from './xmlElement.ts'

/** Returns children of the list element, like every `Task` in `Tasks`. */
export function getItems(element: XmlElement, list: string, item: string): XmlElement[] {
  return element.children.get(list)?.[0]?.children.get(item) ?? []
}

/** Microsoft Project writes an empty element when there is no value. */
export function getText(element: XmlElement, name: string): string | undefined {
  return element.children.get(name)?.[0]?.text || undefined
}

export function getNumber(element: XmlElement, name: string): number | undefined {
  const text = getText(element, name)
  return text === undefined ? undefined : Number(text)
}

export function getFlag(element: XmlElement, name: string): boolean | undefined {
  const text = getText(element, name)
  return text === undefined ? undefined : text === '1' || text === 'true'
}

/** Durations look like `PT8H30M0S`. Days are written as hours too. */
export function getMinutes(element: XmlElement, name: string): number | undefined {
  const match = /^PT(\d+)H(\d+)M(\d+)S$/.exec(getText(element, name) ?? '')
  return match ? Number(match[1]) * 60 + Number(match[2]) + Number(match[3]) / 60 : undefined
}
