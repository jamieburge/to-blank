export type Status = 'todo' | 'doing' | 'done' | 'dropped'
/** 3 = high, 2 = medium, 1 = low */
export type Priority = 1 | 2 | 3
export type Source = 'series' | 'movie' | 'book' | 'none'
export type ProgressKind = 'episodes' | 'pages' | 'percent' | 'none'

export interface List {
  id: string
  name: string
  /** Fills the blank in "To ____" */
  verb: string
  colour: string
  source: Source
  progress: ProgressKind
  createdAt: number
}

export interface Progress {
  season?: number
  episode?: number
  /** Episode count of each season, in order */
  seasons?: number[]
  page?: number
  pages?: number
  percent?: number
}

export interface Item {
  id: string
  listId: string
  title: string
  creator: string
  year: string
  image: string
  description: string
  genres: string[]
  status: Status
  priority: Priority
  why: string
  recommendedBy: string
  progress: Progress
  addedAt: number
  finishedAt: number | null
}

export interface Data { lists: List[]; items: Item[] }
