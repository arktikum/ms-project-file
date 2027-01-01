/** Local date and time without a time zone, as Microsoft Project stores it: `2027-01-11T08:00:00`. */
export type LocalDateTime = string

export interface MsProject {
  title?: string
  start?: LocalDateTime
  /** Length of a working day. Turns durations and lags into days. */
  minutesPerDay: number
  calendar: MsProjectCalendar
  /** In the same order as in Microsoft Project. */
  tasks: MsProjectTask[]
  dependencies: MsProjectDependency[]
  resources: MsProjectResource[]
}

/** Working hours and days off of the project. Times of tasks follow from them. */
export interface MsProjectCalendar {
  name: string
  /** From Sunday to Saturday. A day off has no hours. */
  weekDays: MsProjectWorkingHours[][]
  /** Holidays and other days with different hours. A repeating one is listed for each of its dates. */
  exceptions: MsProjectCalendarException[]
}

/** Local times, like from `13:00` to `17:00`. Midnight is always `00:00`, also at the end of a day. */
export interface MsProjectWorkingHours {
  from: string
  to: string
}

export interface MsProjectCalendarException {
  /** Local date, like `2027-12-25`. */
  start: string
  /** The last day. */
  finish: string
  /** A day off has no hours. */
  hours: MsProjectWorkingHours[]
}

export interface MsProjectTask {
  /** Stays the same when tasks are moved. Dependencies and parents refer to it. */
  uid: number
  /** Row number in Microsoft Project. Blank rows leave gaps. */
  id: number
  parentUid: number | null
  name: string
  type: MsProjectTaskType
  /** Inactive tasks stay in the plan, but don't affect it. */
  isActive: boolean
  /** The user sets the dates. Otherwise, Microsoft Project calculates them from dependencies and constraints. */
  isManual: boolean
  /** Manually scheduled tasks can have no dates and duration. */
  start?: LocalDateTime
  finish?: LocalDateTime
  /** Working time. */
  durationMinutes?: number
  /** What the user has entered instead of a date or duration, like `TBD`. The value itself is a placeholder then. */
  startText?: string
  finishText?: string
  durationText?: string
  deadline?: LocalDateTime
  constraint: MsProjectConstraint
  /** Only the saved ones that have a date. */
  baselines: MsProjectBaseline[]
  percentComplete: number
  /** Total work of all resources. */
  workMinutes: number
  /** From 0 to 1000, where 500 is the default. */
  priority: number
  /** Only a custom code. By default, Microsoft Project shows the position in the hierarchy, like `1.2`. */
  wbs?: string
  assignments: MsProjectAssignment[]
}

export type MsProjectTaskType = 'task' | 'summary' | 'milestone'

/** The dates of a task at the time when the user saved the baseline. */
export interface MsProjectBaseline {
  /** 0 is `Baseline`, and the others are from `Baseline 1` to `Baseline 10`. */
  number: number
  start?: LocalDateTime
  finish?: LocalDateTime
}

export interface MsProjectConstraint {
  type: MsProjectConstraintType
  /** `ASAP` and `ALAP` have no date. */
  date?: LocalDateTime
}

/**
 * As soon as possible, as late as possible, must start on, must finish on, start no earlier than, start no later than,
 * finish no earlier than, finish no later than.
 */
export type MsProjectConstraintType = 'ASAP' | 'ALAP' | 'MSO' | 'MFO' | 'SNET' | 'SNLT' | 'FNET' | 'FNLT'

export interface MsProjectAssignment {
  resourceUid: number
  /** Share of the resource's working time: 50 is half of the day. */
  percent: number
  workMinutes: number
}

export interface MsProjectDependency {
  predecessorUid: number
  successorUid: number
  type: MsProjectDependencyType
  lag: MsProjectLag
}

/** The first letter is for the predecessor, the second one is for the successor: `FS` is finish-to-start. */
export type MsProjectDependencyType = 'FF' | 'FS' | 'SF' | 'SS'

export interface MsProjectLag {
  /** Negative for a lead. */
  value: number
  /** `percent` is a share of the predecessor's duration. */
  unit: 'minutes' | 'percent'
  /** Counts all the time, and not only the working time. */
  elapsed: boolean
}

export interface MsProjectResource {
  uid: number
  name: string
  /** People and equipment do work. Materials and costs don't. */
  isWork: boolean
}
