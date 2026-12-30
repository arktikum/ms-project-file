# Roadmap

What the parser doesn't support yet. The effort is a rough estimate.

## Project data

| Feature                        | Why                                                                             | Effort                                                           | Priority    |
| ------------------------------ | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------- |
| Task notes                     | Descriptions and context of tasks                                               | Medium: they are stored as RTF, and have to be converted to text | Next        |
| Custom fields                  | Teams often keep a status or department there                                   | Medium                                                           | Later       |
| Working calendars and holidays | Needed to reschedule tasks around days off                                      | Large                                                            | Later       |
| Material and cost resources    | Now they only differ from people and equipment by `isWork: false`               | Small: the field depends on the version of Microsoft Project     | Later       |
| Baselines                      | Compare the original plan with the current one                                  | Medium: up to 11 for each task                                   | Not planned |
| Costs                          | Budget tracking                                                                 | Medium: spread over tasks, resources and assignments             | Not planned |
| Split tasks                    | Pauses inside of a task. Now it has only the start and finish of the whole task | Medium to large                                                  | Not planned |
| Views and formatting           | Colors, filters and columns of Microsoft Project itself                         | Large                                                            | Not planned |

## Files

| Feature                            | Why                                                                                       | Effort                             | Priority    |
| ---------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------- | ----------- |
| Reading Microsoft Project XML      | Covers files that the `.mpp` parser can't read, because Microsoft Project can export them | Medium: the format is documented   | Later       |
| Writing Microsoft Project XML      | Export to Microsoft Project                                                               | Medium                             | Later       |
| Error for password-protected files | Now they fail with an unclear error or a wrong result                                     | Small, but needs a sample file     | Later       |
| Tasks of linked subprojects        | Now a subproject is one summary task. Its tasks are in another file                       | Medium                             | Not planned |
| Microsoft Project 2007 and older   | The data is stored differently. These files can be exported to XML instead                | Large                              | Not planned |
| Writing `.mpp`                     | Export without XML                                                                        | Large: the format isn't documented | Not planned |
