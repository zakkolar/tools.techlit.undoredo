import type { DialogueContent } from "../types"

/**
 * EVERYTHING CUSTOMERS SAY LIVES HERE (English). Edit freely!
 *
 * Placeholders in {curly braces} are filled in by the game:
 *   {name}   a silly name from `signNames` (only used in banner text)
 *   {word}   the word on the banner the customer wants changed
 *   {color}  a color name from ./palette.ts (e.g. "purple")
 *   {font}   a font name from ./palette.ts (e.g. "Spooky")
 *   {change} in redoRequests: one word for the edit to bring back (a color or font
 *            name, or a word from `toggleNames`)
 *   {target} in wrongWordFeedback: the word in quotes, or `wholeSignTarget`
 *
 * Markup in the speech bubble:
 *   **text**    the banner word the customer means (shown in a gray pill)
 *   [[text]]    shown WITH the requested change: [[bold]] in bold, [[{color}]]
 *               in that color, [[{font}]] in that font, and so on
 *   {{undo}}    a small copy of the Undo button (icon + label), so students
 *   {{redo}}    can match the instruction to the button. The label comes from
 *               ui.ts, so write the sentence around it: "{{undo}} that!"
 * Each list needs at least one entry. More entries = more variety.
 */

export const dialogue: DialogueContent = {
  /** The shop owner explains the game before it starts, and says how it went when time runs out. */
  shopOwner: {
    instructions: "Welcome to my banner shop! Edit each banner by following customer's requests.",
    undoAndRedo: "If they change their minds, use {{undo}} and {{redo}}.",
    undoOnly: "If they change their minds, use {{undo}}.",
    timed: "Help as many as you can before time runs out!",
    gameOver: {
      none: "Time's up! Thanks for helping out in my shop today!",
      one: "Time's up! You helped 1 customer. Great work!",
      many: "Time's up! You helped {count} customers. Great work!",
    },
  },

  scenarios: [
    {
      id: "birthday",
      intros: [
        "I need a banner for my friend's birthday party!",
        "It's my buddy's birthday and I forgot to get a present. A banner will do!",
        "My friend's birthday party starts in five minutes! I need a banner, PRONTO!",
        "My hamster's birthday is today and she deserves a banner!",
      ],
      signs: [
        "Happy Birthday, {name}!",
        "Happy Birthday {name}!",
        "{name} Is Turning Ten!",
        "Hooray for {name}!",
        "Best Birthday Ever, {name}!",
        "Cake Time for {name}!",
        "Party Like {name}!",
      ],
    },
    {
      id: "lost-pet",
      intros: [
        "My pet ran away and I need a sign to find them!",
        "Have you seen my pet? No? Then I need a banner!",
        "My pet escaped through the doggy door. Again!",
      ],
      signs: [
        "Lost Hamster Named {name}",
        "Have You Seen {name}?",
        "Lost Goldfish: {name}",
        "Come Home, {name}!",
        "Missing Llama Named {name}",
        "Reward for {name}!",
      ],
    },
    {
      id: "bake-sale",
      intros: [
        "I'm having a bake sale and nobody knows about it yet!",
        "I baked way too many desserts. I need to sell them!",
        "My bakery is famous. Well, it will be once I have a banner!",
      ],
      signs: [
        "Bake Sale Today!",
        "Cookies for Sale!",
        "Fresh Muffins Here",
        "{name}'s Famous Pies",
        "Cupcakes for a Dollar",
        "Free Crumbs!",
      ],
    },
    {
      id: "grand-opening",
      intros: [
        "I'm opening a brand new store and I need a banner, pronto!",
        "My shop opens in one hour and I have no sign!",
        "I just opened a store! It sells... um... I will figure that out later.",
      ],
      signs: [
        "Grand Opening!",
        "{name}'s Sock Shop",
        "Now Open: Noodle World",
        "Pickles and More",
        "{name}'s Hat Emporium",
        "Free Balloons Today!",
      ],
    },
    {
      id: "sports",
      intros: [
        "My team has a big game today and we need a cheer banner!",
        "I'm the loudest fan in the stands. I need the loudest banner!",
        "Our team is going to the finals! I need a banner right now!",
      ],
      signs: [
        "Go Team Go!",
        "Go Go Gophers!",
        "We Love You, {name}!",
        "Rubber Ducks Rule!",
        "Number One Fans",
        "Score a Goal, {name}!",
      ],
    },
    {
      id: "welcome-home",
      intros: [
        "My friend is coming home from a big trip today!",
        "My neighbor is coming back from work and I want to surprise them!",
        "My cousin just got back from space camp!",
      ],
      signs: [
        "Welcome Home, {name}!",
        "We Missed You, {name}!",
        "Welcome Back!",
        "Home Sweet Home",
        "Welcome Back from Space!",
      ],
    },
    {
      id: "lemonade",
      intros: [
        "I'm starting a lemonade stand and I need customers!",
        "It's super hot outside. People need lemonade. And a banner!",
        "My lemonade is pink. That needs a banner.",
      ],
      signs: [
        "Ice Cold Lemonade",
        "Lemonade for Sale!",
        "{name}'s Lemon Stand",
        "Pink Lemonade Here!",
        "Fifty Cents a Cup",
      ],
    },
    {
      id: "pet-show",
      intros: [
        "My bearded dragon is in the pet show and she's going to win!",
        "The pet show is today and my alligator needs fans!",
        "My ostrich can do a backflip. Everyone needs to know!",
      ],
      signs: [
        "Go {name}, Go!",
        "{name} Is the Best Pet",
        "Vote for {name}!",
        "Super Star {name}",
        "Best in Show: {name}",
      ],
    },
    {
      id: "talent-show",
      intros: [
        "I'm in the talent show and I need a banner for my act!",
        "Tonight I will juggle fourteen spoons. I need a banner!",
        "My band is playing our first show ever!",
      ],
      signs: [
        "The Amazing {name}!",
        "{name} and the Wobbles",
        "Talent Show Tonight!",
        "Live on Stage: {name}",
        "Spoon Juggling Show",
      ],
    },
    {
      id: "get-well",
      intros: [
        "My friend has a cold and I want to cheer them up!",
        "My buddy has the hiccups. They've had them for three days!",
        "My great uncle stubbed his toe and needs a get well banner!",
      ],
      signs: [
        "Get Well Soon, {name}!",
        "Feel Better, {name}!",
        "Get Well Soon!",
        "Sending Hugs to {name}",
      ],
    },
  ],

  /** Silly names that appear ON the banners (the {name} placeholder). */
  signNames: [
    "Flappy",
    "Snorkel",
    "Flopsy",
    "Pickle",
    "Bubbles",
    "Noodle",
    "Ziggy",
    "Waffles",
    "Sprinkle",
    "Gizmo",
    "Biscuit",
    "Mochi",
    "Tater Tot",
    "Doodle",
    "Pudding",
  ],


  /**
   * The button the student clicks after the customer explains what they need.
   * It's the STUDENT talking, so write it in their voice.
   */
  startButtonLabels: ["Let's get started!", "I'm on it!", "Ready when you are!", "Let's do this!", "What should it look like?"],

  /** Said after a correct edit, before the next request. */
  praise: ["Perfect!", "Ooh, nice!", "Yes! Love it!", "Beautiful!", "Wow, great!", "Yesss!"],

  /**
   * How each kind of request is worded. `whole` = the whole sign, `word` = one word.
   * Wrap the formatting word in [[double brackets]] so students SEE the change:
   * [[bold]] shows in bold, [[{color}]] in that color, [[{font}]] in that font.
   */
  requestTemplates: {
    bold: {
      whole: ["Make the whole sign [[bold]]!", "Make everything [[bold]]!", "[[Bold]] it all! Make it [[bold]]!"],
      word: ["Make **{word}** [[bold]]!", "Can you make **{word}** [[bold]]?", "I want **{word}** in [[bold]]!"],
    },
    italic: {
      whole: ["Make the whole sign [[italic]]!"],
      word: ["Make **{word}** [[italic]]!", "Can you make **{word}** [[italic]]?", "Slant **{word}**! Make it [[italic]]!"],
    },
    underline: {
      whole: ["[[Underline]] the whole sign!", "[[Underline]] everything!"],
      word: ["[[Underline]] the word **{word}**!", "Can you [[underline]] **{word}**?"],
    },
    font: {
      whole: ["Change the whole sign to the [[{font}]] font!", "Make everything [[{font}]]!"],
      word: ["Make **{word}** use the [[{font}]] font!", "Change **{word}** to the [[{font}]] font!"],
    },
    textColor: {
      whole: ["Make all the words [[{color}]]!", "Make the text [[{color}]]!"],
      word: ["Make **{word}** [[{color}]]!", "Can you color **{word}** [[{color}]]?", "I want **{word}** to be [[{color}]]!"],
    },
    background: {
      whole: ["Make the background [[{color}]]!", "Change the background to [[{color}]]!", "Paint the background [[{color}]]!"],
      word: [], // background always applies to the whole sign
    },
  },

  /** The STUDENT made a mistake: shown with a worried face and a shaky animation, before the feedback. */
  mistakeExclamations: [
    "Waaaaaiiiit!!!",
    "Whoa whoa whoa!",
    "Hold the noodles!",
    "Stoooop!",
    "Uh-oh!",
    "Oopsie-daisy!",
    "Wait wait wait!",
    "Hold your horses!",
    "Yikes!",
    "Nooooo!",
  ],

  /**
   * The CUSTOMER is changing their mind (the student did nothing wrong): shown calmly
   * with a thinking face, after a line from `praise` and before the new request.
   * Keep these gentle, with no shouting, so they don't sound like a mistake.
   */
  changeOfMindOpeners: ["Hmmmm...", "Ummmm...", "Well...", "Let me think...", "Then again...", "Buuuut..."],

  /**
   * Mistake feedback. The game picks ONE line, checking in this order:
   *   1. wrong tool        → mistakeFeedback, keyed by what the STUDENT did
   *                          (they used italic when bold was wanted → the `italic` line).
   *                          If that tool took formatting OFF, turnedOffFeedback instead.
   *                          Text color and background mixed up → colorAreaFeedback.
   *   2. wrong word        → wrongWordFeedback
   *   3. turned it OFF     → turnedOffFeedback (clicked Bold on letters that were already bold)
   *   4. right word + more → tooMuchFeedback
   *   5. part of the word  → partialWordFeedback
   *   6. right place, wrong color/font → wrongValueFeedback
   */
  mistakeFeedback: {
    // bold/italic/underline: only used when the student ADDED it (taking it off uses turnedOffFeedback).
    bold: "I didn't ask for bold! {{undo}} and try again!",
    italic: "I didn't ask for italics! {{undo}} and try again!",
    underline: "I didn't ask for an underline! {{undo}} and try again!",
    font: "I didn't ask for a new font! {{undo}} and try again!",
    textColor: "I didn't ask for a new text color! {{undo}} and try again!",
    background: "I didn't ask for a new background! {{undo}} and try again!",
  },

  /**
   * Text color and background mixed up, keyed by what the STUDENT changed.
   * {color} is the color the customer asked for; [[...]] shows it in that color.
   */
  colorAreaFeedback: {
    textColor: "Not the letters! I wanted the BACKGROUND [[{color}]]. {{undo}} and try again!",
    background: "Not the background! I wanted the LETTERS [[{color}]]. {{undo}} and try again!",
  },

  /** The right kind of change in the right place, but the wrong font or color was picked. */
  wrongValueFeedback: {
    font: "That's not the font I wanted! {{undo}} and try again!",
    textColor: "That's the wrong color! {{undo}} and try again!",
    background: "That's the wrong background color! {{undo}} and try again!",
  },

  /** Right kind of edit, but on the wrong part of the sign. {target} is the word (in a gray pill), or "the whole sign". */
  wrongWordFeedback: "Not THAT part! I wanted {target}. {{undo}} and try again!",

  /** How {target} reads when the request was for the whole sign. */
  wholeSignTarget: "the whole sign",

  /** Right kind of edit, but only part of the word or sign got it. */
  partialWordFeedback: "You missed some letters! {{undo}} and try again!",

  /** Right kind of edit on the right word, but other letters got it too. {target} works as above. */
  tooMuchFeedback: "Too much! I only wanted {target}. {{undo}} and try again!",

  /**
   * The student clicked Bold/Italic/Underline on letters that already had it, which turns it OFF.
   * Used whether or not that was the tool the customer asked for.
   */
  turnedOffFeedback: {
    bold: "Oops, that took the bold off! {{undo}} and try again!",
    italic: "Oops, that took the italics off! {{undo}} and try again!",
    underline: "Oops, that took the underline off! {{undo}} and try again!",
  },

  /** Said once the mistake is undone, before repeating the request. */
  retryPrefixes: ["Phew. Okay, try again!", "Okay! Let's try that again.", "Much better. One more try!", "Alright, one more time!"],

  /** Customer changes their mind and wants the last edit undone. */
  undoRequests: [
    "I changed my mind about the [[{change}]]... {{undo}} that!",
    "Actually, I don't like the [[{change}]]. {{undo}} it!",
    "On second thought... {{undo}} the [[{change}]], please!",
    "I'm not a fan of the [[{change}]]. {{undo}} it!"
  ],

  /** What {change} says for a bold, italic or underline edit. (Colors and fonts use their names from ./palette.ts.) */
  toggleNames: { bold: "bold", italic: "italics", underline: "underline" },

  /** After undoing, they change their mind AGAIN and want it back. [[{change}]] names the edit, e.g. "pink", shown in pink. */
  redoRequests: [
    "I changed my mind AGAIN... {{redo}} the [[{change}]]!",
    "Actually, I liked the [[{change}]]! {{redo}} it!",
    "Actually, put it back! {{redo}} the [[{change}]]!",
    "I miss the [[{change}]]. Put it back with {{redo}}!",
  ],

  /** After a change-of-mind undo (no redo), said before the replacement request. */
  insteadPrefixes: ["Hmm... let's do something else.", "Okay, new idea!", "Better idea!"],

  /** The super picky customer wants to undo EVERYTHING back to the start. */
  undoAllRequests: [
    "Ugh, I steered you wrong. {{undo}} everything back to the start!",
    "I changed my mind! {{undo}} everything until it's back to the original!",
  ],

  /** Said after the picky customer gets their banner back to the start. */
  freshStartPrefixes: ["Ahh, a fresh start!", "Okay, let's try this from the top!", "Much better. Okay, new plan!"],

  /** The student undid an edit the customer liked (without being asked). */
  restoreRequests: ["I liked that! {{redo}} it!", "Put that back! {{redo}} it!", "Where did it go? {{redo}} that!"],

  /**
   * The customer wanted a redo, but the student made a new change, which erased
   * the redo steps. Undo/redo can't get back there now, so the customer asks to
   * undo all the way back to the original banner. (Their progress is kept.)
   */
  confusedRequests: [
    "Wait a minute... I'm all confused. {{undo}} back to the beginning and let's try one more time!",
    "Now I'm all mixed up. {{undo}}, {{undo}}, {{undo}}, back to the very beginning!",
  ],

  /** Said once the confused customer's banner is back to the original, before the next request. */
  confusedRestartPrefixes: ["Phew! Okay, where were we?", "Ahh, that's better. Let's keep going!", "Okay, I remember now!"],

  /** The customer wants an undo, but the student made ANOTHER change. Now that needs undoing too. */
  extraEditUndoNudges: [
    "Hey! Now you'll have to {{undo}} that one too!",
    "No no no, don't change more stuff! Keep pressing {{undo}}!",
    "Oops, now there are even more things to {{undo}}!",
  ],

  /** The customer wants an undo, but the student pressed redo. */
  wrongWayUndoNudges: ["Wrong way! Press {{undo}}!", "Nope, other way! {{undo}}!", "Go back, not forward! {{undo}}!"],

  /** The customer wants a redo, but the student pressed undo. */
  wrongWayRedoNudges: ["Wrong way! Press {{redo}}!", "Nope, other way! {{redo}}!", "Go forward, not back! {{redo}}!"],

  /** Said when the banner is finished. */
  thankYous: [
    "It's perfect! Thank you sooo much!",
    "I love it! You are the best banner maker ever!",
    "WOW! This is the most beautiful banner in the universe!",
    "Yay! Thank you! I have to run, bye!",
    "This is exactly what I wanted. Thanks!",
    "Amazing! I owe you a cookie!",
  ],
}
