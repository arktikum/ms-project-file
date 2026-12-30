import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

import type { MsProject } from '../src/index.ts'

import { parseProject } from '../src/index.ts'

const SAMPLES_DIR = join(import.meta.dirname, 'samples')

/** Test files of MPXJ. They have their own license, so they are downloaded and not stored here. */
const SAMPLES_URL = 'https://raw.githubusercontent.com/joniles/mpxj/92faa9a8697b1e47f92c7e1cb59920b776b74266/junit/data'

export async function parseSample(path: string): Promise<MsProject> {
  const file = join(SAMPLES_DIR, basename(path))
  if (!existsSync(file)) {
    const response = await fetch(`${SAMPLES_URL}/${path}`)
    if (!response.ok) {
      throw new Error(`Can't download ${path}: ${response.status}`)
    }
    await mkdir(SAMPLES_DIR, { recursive: true })
    // Test files run in parallel, so another one must not see a sample that isn't fully written yet.
    const temporaryFile = `${file}.${process.pid}`
    await writeFile(temporaryFile, await response.bytes())
    await rename(temporaryFile, file)
  }
  return parseProject(await readFile(file))
}
