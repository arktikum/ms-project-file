import type { MsProject } from '../types/project.ts'

import { isCompoundFile } from './mpp/compoundFile.ts'
import { parseMpp } from './mpp/parseMpp.ts'
import { parseProjectXml } from './xml/parseProjectXml.ts'

/** Detects the format of the file, `.mpp` or `.xml`, and parses it. */
export function parseProject(bytes: Uint8Array): MsProject {
  return isCompoundFile(bytes) ? parseMpp(bytes) : parseProjectXml(new TextDecoder().decode(bytes))
}
