# ms-project-file

Parser for Microsoft Project files (`.mpp`) in TypeScript. It has no dependencies, and works in the browser and Node.

```ts
import { parseProject } from '@arktikum/ms-project-file'

const project = parseProject(new Uint8Array(await file.arrayBuffer()))

for (const task of project.tasks) {
  console.log(task.name, task.start, task.finish)
}
```

The result is plain JSON. See [`MsProject`](src/types/project.ts) for all the fields.

## What it reads

- Files saved by Microsoft Project 2010 and later.
- Tasks: hierarchy, summaries, milestones, dates, duration, progress, work, deadlines, constraints, priority and WBS
  codes.
- Dependencies: all four types, with lag.
- Resources, and their assignments to tasks.

See the [roadmap](docs/roadmap.md) for what is not supported yet.

## Good to know

- **Dates have no time zone.** Microsoft Project stores local time, so dates are strings like `2027-01-11T08:00:00`.
- **Durations are in working minutes.** Divide them by `minutesPerDay` to get days.
- **Manually scheduled tasks** have the dates that the user has entered, like in Microsoft Project. They can be missing.
- **Dates can be placeholders.** If the user has entered a text like `TBD`, it is in `startText`, and `start` has the date
  that Microsoft Project uses for the bar.
- **Inactive tasks** are in the list too, with `isActive: false`.

## Development

```bash
pnpm install
pnpm test       # Downloads the sample files on the first run
pnpm build
```

## Credits

The format isn't documented by Microsoft. [MPXJ](https://github.com/joniles/mpxj) and
[pymppwriter](https://github.com/kevinmcaleer/pymppwriter) helped to understand it, and the tests use sample files of MPXJ.

This project is not affiliated with or endorsed by Microsoft. Microsoft Project is a trademark of Microsoft.

## License

[MIT](LICENSE)
