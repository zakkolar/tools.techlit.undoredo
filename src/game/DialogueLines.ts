import type { DialogueContent } from '@/i18n/types'
import { RandomPicker, type Rng } from './random'

/** The parts of the dialogue that are plain lists of lines to choose from. */
export type LineList = {
  [K in keyof DialogueContent]: DialogueContent[K] extends string[] ? K : never
}[keyof DialogueContent]

/** Picks random lines from the dialogue's lists, avoiding each list's recent picks. */
export class DialogueLines {
  private readonly pickers = new Map<LineList, RandomPicker<string>>()

  constructor(
    private readonly dialogue: DialogueContent,
    private readonly rng: Rng,
  ) {}

  pick(list: LineList): string {
    let picker = this.pickers.get(list)
    if (!picker) {
      picker = new RandomPicker(this.dialogue[list], this.rng)
      this.pickers.set(list, picker)
    }
    return picker.pick()
  }
}
