export interface XmlElement {
  text: string
  /** Children by their name. */
  children: Map<string, XmlElement[]>
}

const TOKEN =
  /<!--.*?-->|<\?.*?\?>|<!\[CDATA\[(?<cdata>.*?)\]\]>|(?<closing><\/[^>]+>)|<(?<name>[^\s/>!]+)(?:"[^"]*"|'[^']*'|[^"'>])*>|(?<text>[^<]+)/gsy

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', apos: "'", gt: '>', lt: '<', quot: '"' }

/**
 * Browsers have `DOMParser`, but Node doesn't. This one reads only what Microsoft Project writes: attributes are skipped,
 * and a DOCTYPE is not supported. Returns the parent of the root element.
 */
export function parseXml(source: string): XmlElement {
  const document = createElement()
  const parents: XmlElement[] = []
  let current = document

  for (const [token, ...groups] of source.trim().matchAll(TOKEN)) {
    const [cdata, closing, name, text] = groups
    if (name !== undefined) {
      const element = createElement()
      const siblings = current.children.get(name)
      if (siblings) {
        siblings.push(element)
      } else {
        current.children.set(name, [element])
      }
      if (!token.endsWith('/>')) {
        parents.push(current)
        current = element
      }
    } else if (closing !== undefined) {
      current = parents.pop() ?? document
    } else {
      current.text += cdata ?? decodeEntities(text ?? '')
    }
  }

  // The rest of the file is missing, or has something that isn't XML.
  if (current !== document) {
    throw new Error('The XML file is damaged')
  }
  return document
}

function createElement(): XmlElement {
  return { text: '', children: new Map() }
}

function decodeEntities(text: string): string {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (entity, hex?: string, decimal?: string, name = '') => {
    if (hex !== undefined || decimal !== undefined) {
      return String.fromCodePoint(hex !== undefined ? parseInt(hex, 16) : Number(decimal))
    }
    return ENTITIES[name] ?? entity
  })
}
