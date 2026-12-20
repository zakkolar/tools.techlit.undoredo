# AI Disclosure

This project was developed with the use of Claude Code. I began with the following prompt:

```aiignore
I am a digital learning teacher. I want to make a game for kids to practice undo/redo on their computers. In the game, they are running a banner shop with picky (but silly) customers. Each customer will start by telling them what they want the banner to say. This text will be pre-filled on the banner; players will not have to type anything. The customers will then ask for a series of edits to the sign, one at a time. Edits will all have to do with formatting, including bold, italics, underline, font, text color, and background color. The background color applies universally, the other edits can apply to the whole sign or individual words. Formatting tools should behave like a typical wysiwyg editor, with buttons and keyboard shortcuts (ctrl + B, ctrl + I, and ctrl + U) for bold, italics, and underline. Students have to select the text they want to format before using the buttons/keyboard shortcuts. However, they cannot edit the text itself.

The app should use a stack to track edit history to make undo/redo possible. To help students conceptualize this, each step in history should be represented vertically on the right side of the screen as a list of edits with a visual representation of the change + very brief caption (ideally just 1-3 words). A few examples:

- ABCabc written in the new font with "changed font" in a neutral UI font written below it

- "A" icon written in the new color with "changed color" in a neutral UI color/font written below it

- Bolded "B" icon with "bolded text" written in a neutral UI color/font written below it

When a student makes an edit, the next entry in the step list should subtly animate from the top of the list (perhaps slide in from the top?). The current step should also be marked with a border. When a student presses undo (either ctrl + Z or a UI button), the border box should slide down to the step below it and any "undone" steps should be grayed out at the top of the list. If the list exceeds the size of the screen, just that part can scroll. If the student presses "undo" enough times that the current step is beyond the edge of the screen, the step list should automatically scroll to keep the current step in view. (This is just a one-time scroll on each undo or redo - the students can scroll the box freely after the animation). If they press redo (UI or ctrl + y), the frame should animate in the opposite direction. (all edits should be appropriately applied to the sign on undo or redo). If there are undone steps in the list and a student manually makes new edits, the undone steps should have a subtle animation as they are removed to reinforce that making manual changes clears out the undo list.

Each customer should ask for one banner. Within a banner, they should ask for 3-5 formatting edits one step at a time. They should give the student feedback as they play. If the student does not apply the edit correctly, the customer should ask them to undo the edit and make the same request again. Customers should also randomly "change their minds" from time-to time, asking them to undo an edit so they can try something different. Let's set a percentage for how often they should ask for undos starting at 25% of the time. I may tweak this percentage after play-testing. When they request an undo, they should also occasionally re-change their mind and ask for a redo. Set that as an adjustable percentage as well. Initially, let's begin with 25% of undo requests result in a redo request. 

The customers will be represented by Beanheads avatars: https://beanheads-vue.heunsig.com/

Customer dialogue should be randomly selected from a list of options. For their initial requests, they should chose from a list of introductory statements (e.g. "I need you to make a banner for my friend's birthday"). Within each use-case, they should select from a list of signs that fit that request (e.g. "Happy Birthday, Flappy!", with a few variations of birthday phrases/names). When it comes to names, I'd like to stick to silly, cartoony words that aren't necessarily real names. I'd like to be able to see the list of dialog/sign choices and edit as necessary. There should be enough variations that the game is fun to play multiple times over with different silly requests.

The customers should have a silly (but not overtly rude) sense of urgency. When they're giving feedback on steps, they might say something like "Waaaaaiiiit!!!" followed by the feedback (e.g. "I didn't want it to be bold. Undo and try again!" for mistakes or "I changed my mind... undo that" for undos or "I changed my mind AGAIN... redo that"). Each type of edit can have one type of mistake feedback. The exclamation at the beginning can be pulled from a randomized list, as can the undo/redo requests. The customer should have a speech bubble for dialog. The exclamation can be displayed with an animation on the letters to convey the urgency. After the exclamation is displayed for a brief period of time, the instructional text should replace it and remain in the speech bubble until the user completes the step. Once the sign is done, the customer should thank the player with a randomly selected phrase. After they leave, a new customer/banner should automatically transition in.

The screen should have the customer on the left, the sign editor in the middle, and the step history on the right.

Help me write a plan for the best way to organize this in the backend (classes, etc) as well as any questions to clarify the layout. Once we have a working prototype, we may need to make changes and/or focus on specific UI design elements. Ask me any questions you need to clarify things I said or fill in gaps I missed.
```

which produced a game that looked like this:

![The first version of the Banner Shop game. On the left, a cartoon customer in a red knit hat asks for a banner in the Typewriter font. In the middle, a plain white banner reads "Go Team Go!" below a
▎ formatting toolbar with undo and redo buttons. On the right, a History panel lists one step, "original banner."](original-output.png)

From there, I used Claude for incremental changes to the visual design, UI/layout, and game mechanics through visual inspections and lots of playtesting. I manually refined the dialogue. I asked Claude to implemlent the teacher instructions and game customization from other TechLit.Tools games I've developed, specifically referring it to [Mouse Games](https://github.com/zakkolar/tools.techlit.mouse).