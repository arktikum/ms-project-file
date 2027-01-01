/** Elements without a value are skipped. */
export type XmlNode = readonly [name: string, value: string | number | boolean | undefined | readonly XmlNode[]]

/** Every element is on a new line, like in the files of Microsoft Project. */
export function toXmlText(nodes: readonly XmlNode[], indent = ''): string {
  return nodes
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => {
      const content = Array.isArray(value)
        ? `\n${toXmlText(value, `${indent}\t`)}${indent}`
        : escapeXml(String(typeof value === 'boolean' ? Number(value) : value))
      return `${indent}<${name}>${content}</${name}>\n`
    })
    .join('')
}

function escapeXml(text: string): string {
  return (
    text
      // XML can't have control characters, except for tabs and new lines.
      .replace(/[^\P{Cc}\t\n\r]/gu, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  )
}
