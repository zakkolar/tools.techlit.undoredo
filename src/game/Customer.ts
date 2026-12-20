import type {
  AccessoryType,
  BodyType,
  ClothingType,
  FacialHairType,
  HairType,
  HatType,
} from 'beanheads-vue'
import type { DialogueContent, Scenario } from '@/i18n/types'
import { fill } from './fillTemplate'
import { pickOne, RandomPicker, type Rng } from './random'

export type Mood = 'neutral' | 'urgent' | 'thinking' | 'happy' | 'thrilled'

/** Props for the <Beanhead> component that stay the same for one customer. */
export interface AvatarLook {
  skin: 'light' | 'yellow' | 'brown' | 'dark' | 'red' | 'black'
  body: BodyType
  hair: HairType
  hairColor: 'blonde' | 'orange' | 'black' | 'white' | 'brown' | 'blue' | 'pink' | 'green' | 'red' | 'purple'
  clothing: ClothingType
  clothingColor: 'white' | 'blue' | 'black' | 'green' | 'red' | 'pink'
  accessory: AccessoryType
  facialHair: FacialHairType
  hat: HatType
  hatColor: 'white' | 'blue' | 'black' | 'green' | 'red' | 'pink'
  lipColor: 'red' | 'purple' | 'pink' | 'turquoise' | 'green'
  withLashes: boolean
}

/** Someone standing at the counter. */
export interface Person {
  id: number
  look: AvatarLook
}

export interface Customer extends Person {
  intro: string
  signText: string
}

let nextCustomerId = 1

/** Makes random customers, avoiding repeats of recent scenarios and sign names. */
export class CustomerFactory {
  private readonly signNamePicker: RandomPicker<string>
  private readonly scenarioPicker: RandomPicker<Scenario>

  constructor(
    dialogue: DialogueContent,
    private readonly rng: Rng = Math.random,
  ) {
    this.signNamePicker = new RandomPicker(dialogue.signNames, rng, 5)
    this.scenarioPicker = new RandomPicker(dialogue.scenarios, rng, 3)
  }

  create(): Customer {
    const scenario = this.scenarioPicker.pick()
    const signName = this.signNamePicker.pick()
    return {
      id: nextCustomerId++,
      look: randomLook(this.rng),
      intro: pickOne(scenario.intros, this.rng),
      signText: fill(pickOne(scenario.signs, this.rng), { name: signName }),
    }
  }
}

export function randomLook(rng: Rng): AvatarLook {
  const p = <T>(items: readonly T[]) => pickOne(items, rng)
  return {
    skin: p(['light', 'yellow', 'brown', 'dark', 'red', 'black'] as const),
    body: p(['chest'] as const),
    hair: p(['none', 'afro', 'balding', 'bob', 'bun', 'buzz', 'long', 'pixie', 'short'] as const),
    hairColor: p(['blonde', 'orange', 'black', 'white', 'brown', 'blue', 'pink', 'green', 'red', 'purple'] as const),
    clothing: p(['dress-shirt', 'shirt', 'tank-top', 'v-neck'] as const),
    clothingColor: p(['white', 'blue', 'black', 'green', 'red', 'pink'] as const),
    accessory: p(['none', 'none', 'round-glasses', 'tiny-glasses', 'shades'] as const),
    facialHair: 'none',
    hat: p(['none', 'none', 'none', 'beanie'] as const),
    hatColor: p(['white', 'blue', 'black', 'green', 'red', 'pink'] as const),
    lipColor: p(['red', 'purple', 'pink', 'turquoise', 'green'] as const),
    withLashes: rng() < 0.5,
  }
}
