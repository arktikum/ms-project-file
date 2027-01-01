<div align="center">

<h1>MS Project Parser</h1>

**Zero-dependency parser for Microsoft Project files (`.mpp` and `.xml`) in TypeScript.**<br>
Works in the browser and Node.

[![npm](https://img.shields.io/npm/v/%40arktikum%2Fms-project-file?style=flat-square&color=6366f1)](https://www.npmjs.com/package/@arktikum/ms-project-file)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

</div>

```bash
npm install @arktikum/ms-project-file
```

```ts
import { parseProject } from '@arktikum/ms-project-file'

const { tasks, dependencies, resources } = parseProject(new Uint8Array(await file.arrayBuffer()))
```

It reads tasks, dependencies, baselines, resources and assignments from `.mpp` files saved by Microsoft Project 2010 and later, and from
`.xml` files exported from Microsoft Project 2002 and later. The result is plain JSON, described in [`MsProject`](src/types/project.ts).

`parseProject` detects the format. When you know it, you can call `parseMpp(bytes)` or `parseProjectXml(text)` instead.

- Dates are local and have no time zone: `2027-01-11T08:00:00`.
- Durations are in working minutes. Divide them by `minutesPerDay` to get days.

## Writing XML

`writeProjectXml` turns an `MsProject` into the text of an `.xml` file, which Microsoft Project can open:

```ts
import { writeProjectXml } from '@arktikum/ms-project-file'

const xml = writeProjectXml(project)
```

- Tasks with `isManual: true` keep their dates. Microsoft Project schedules the other ones itself, and can move them.
- The file has the standard calendar: 8 hours a day, from Monday to Friday.
- Blank rows are left out.

See the [roadmap](docs/roadmap.md) for what is not supported yet.

## Development

```bash
pnpm install
pnpm test   # Downloads sample files on the first run
pnpm build
```

## Credits

Not affiliated with or endorsed by Microsoft.

## License

[MIT](LICENSE)
