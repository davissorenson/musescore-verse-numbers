# Verse numbers for MuseScore

Repeats each verse number at the start of every line of music.

## Install
Needs MuseScore 4 on Mac, Windows or Linux.

Download `verse-numbers.mext` from the latest release and drag it onto MuseScore's window.
Restart MuseScore, then enable **Verse numbers** under Home > Plugins if it isn't already.

If you are working on the code, `./install.sh` copies it straight into MuseScore instead. Restart MuseScore afterwards.

## Use
Choose **Plugins > Lyrics > Verse numbers**. The window shows how the score is numbered now
and changes nothing until you do.

- **Show verse numbers:** on every line, or on the first line only. Unticking it
  removes all the numbers, including ones you typed yourself.
- **Keep up to date as I edit:** follows your line breaks while the window is open. It is off until
  you tick it, and is remembered for each score (as a score property, `verseNumbersAutomatic`, once you save).
- **Numerals:** 1 2 3, Devanagari, Bengali, Burmese, Khmer, Thai, Lao, Chinese or Ethiopic.
- **After the number:** a period, closing parenthesis, colon, Chinese comma (、), danda (।),
  Burmese full stop (။), nothing, or **Custom…** for any other punctuation mark or symbol.
  Letters, digits and spaces can't be used. With nothing or a custom mark, type your own numbers with a non-breaking
  space after them, as in `2` Option+Space or `2-` Option+Space, or they are taken for part of the lyrics.
- **Gap after each number:** 100% is one ordinary non-breaking space. The button next to it goes back to 100%.
- **Put hyphens of split words after the number (experimental):** see below.
- **Non-breaking space:** Option+Space on a Mac, Ctrl+Space on Windows and Linux.
- **Update now** is available when line breaks or lyrics have changed since the numbers were added.

`USER_STORIES.md` describes what the window is meant to do.

A line is numbered only if every verse has words on it, so refrains and
single-verse words under the bass staff are left alone.

If a verse starts with a quote mark or other punctuation, its first syllable is
moved right so that its number lines up with the others.

MuseScore only left-aligns syllables numbered with 0-9. With other numerals the
extension moves the numbered syllables so that they line up.

Right-to-left scripts are not supported.

### Hyphens of split words
When a line break splits a word, MuseScore repeats the hyphen in front of the number: `-1. mään`.
With this option the extension moves it: `1. -mään`. It is off until you tick it, is remembered for
each score, and only works with the numerals 1 2 3.

It is prone to breaking:
- MuseScore forgets the moved hyphens if you open a score and save it again. Press **Update now** before
  you save, or have **Keep up to date as I edit** on with the window open.
- The hyphens don't follow later changes to the layout or line breaks until the numbers are updated.

To hide those hyphens instead, turn off MuseScore's own style setting for showing a hyphen
before the first syllable of a line.

## Whole folder of scores
`./update_all.sh test_scores numbered_scores` writes a copy numbered on every line
and leaves the originals as they are. Each score keeps the numerals and mark it already uses. It does not need the extension to be installed.

On Windows, run it in [Git Bash](https://git-scm.com/downloads). If it can't find MuseScore, for example
because you use an AppImage, say where it is: `MSCORE=~/MuseScore.AppImage ./update_all.sh …`
The Flatpak and Snap versions of MuseScore are not supported by this script.

## Making a release
Raise `version` in `verse-numbers/manifest.json` and commit it, then push a matching tag:
`git tag v2.5 && git push origin main v2.5`. GitHub builds `verse-numbers.mext` and publishes it.
MuseScore only offers to update an installed copy if the version has changed.
To build the file yourself, run `./package.sh`.

## License
Copyright (C) 2026 Davis Sorenson. Licensed under the GNU General Public License, version 3. See `LICENSE`.
