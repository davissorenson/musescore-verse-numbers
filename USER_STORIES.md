# User stories

The user is an editor preparing scores in MuseScore.

## Finding the tool
**As an editor, I want one obvious place for everything about verse numbers,** so I don't have to work out which command does what.
- The Plugins menu has a single entry, "Verse numbers", which opens a window.
- When the window opens, it shows how the score in front is numbered now. Opening it changes nothing.

## Adding verse numbers
**As an editor, I want to say where numbers should appear,** so singers can find their verse on every line.
- I tick "Show verse numbers" and the numbers appear on every line straight away. I can choose the first line only instead.
- Refrains stay unnumbered, and numbers line up even when a verse starts with a quote mark.
- If line breaks or lyrics change later, the window tells me the numbers are out of date and offers "Update now".

## Toggling automatic updates
**As an editor, I want numbers to follow my line breaks while I work,** so I don't have to keep updating them.
- "Keep up to date as I edit" belongs to "On every line", because that is the only choice line breaks affect.
- It is off until I tick it, and is remembered for each score separately.
- It never interrupts typing, and if I undo an update it does not fight me.
- The window says that it has to stay open for this to work.

## Choosing how numbers look
**As an editor, I want to choose the numerals and what follows them,** so the book matches the language and style I publish in.
- I can pick 1 2 3 or the numerals of the score's own script, and a period, a parenthesis, another mark, nothing, or a character I type myself.
- The window shows what the score uses now. A new choice changes every number in the score straight away.
- Changing the look never adds or removes numbers. If I take the numbers out and put them back, they keep their look.

## Adjusting spacing
**As an editor, I want to set the gap after the number,** so the page looks the way I want.
- I change one value and every number in the score follows immediately.
- One click puts the gap back to 100%.
- Changing the gap never adds or removes numbers.
- The gap is unavailable when the score has no numbers.

## Words split by a line break
**As an editor, I want the hyphen between the number and the word,** so a split word reads `1. -mään`, not `-1. mään`.
- I can turn this on for each score. It is off until I do.
- The window warns me that it is prone to breaking, and what to do before I save.
- The hyphen at the end of the previous line stays, and the numbers still line up.
- Turning it off puts everything back. Hyphens I moved by hand are left alone unless they follow a number.

## Removing verse numbers
**As an editor, I want to take numbers out again,** either the repeats or all of them.
- "On the first line only" keeps one number per verse.
- Unticking "Show verse numbers" removes every verse number, including ones I typed myself, and grays out the other options.
- Ticking it again brings the numbers back the way I had them, or I can undo.
