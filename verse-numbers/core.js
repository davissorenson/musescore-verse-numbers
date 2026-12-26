// Shared logic for the Verse numbers extension.
// Loaded by window.qml with import and by batch/update.js with require().

var NBSP = "\u00A0"          // Option+Space on a Mac, Ctrl+Space elsewhere
var EN_SPACE = "\u2002"      // twice as wide in Edwin
var WIDE_SPACE = "\u3000"    // Chinese and Japanese space
// Added after the usual gap to make room for a hyphen. The plugin uses this kind
// of space for nothing else, so it can tell the room from the gap.
var ROOM_RE = /(?:<font size="[^"]*"\/>)?\u2002(?:<font size="[^"]*"\/>)?$/
var ROOM_SCALE = 0.6         // of an en space at the size of the lyrics
var HYPHEN_PAD = 0.15        // between the hyphen and the word, in staff spaces
var POINTS_PER_SPACE = 5     // font sizes are for a staff space of 5 pt
var MAX_PASSES = 8

// Ways of writing 1, 2, 3. "digits" lists 0 to 9, or 1 to 9 where "tens" is set
// (those scripts have no zero and write tens separately).
var NUMERALS = [
    { id: "latin",      digits: "0123456789", label: "1 2 3" },
    { id: "devanagari", digits: "०१२३४५६७८९", label: "१ २ ३  Hindi, Marathi, Nepali" },
    { id: "bengali",    digits: "০১২৩৪৫৬৭৮৯", label: "১ ২ ৩  Bengali, Assamese" },
    { id: "burmese",    digits: "၀၁၂၃၄၅၆၇၈၉", label: "၁ ၂ ၃  Burmese" },
    { id: "khmer",      digits: "០១២៣៤៥៦៧៨៩", label: "១ ២ ៣  Khmer" },
    { id: "thai",       digits: "๐๑๒๓๔๕๖๗๘๙", label: "๑ ๒ ๓  Thai" },
    { id: "lao",        digits: "໐໑໒໓໔໕໖໗໘໙", label: "໑ ໒ ໓  Lao" },
    { id: "chinese",    digits: "一二三四五六七八九", tens: "十", label: "一 二 三  Chinese, Japanese" },
    { id: "ethiopic",   digits: "፩፪፫፬፭፮፯፰፱", tens: "፲፳፴፵፶፷፸፹፺", label: "፩ ፪ ፫  Amharic, Tigrinya" }
]

// What can follow the number.
var MARKS = [
    { id: ".", label: "Period  ." },
    { id: ")", label: "Closing parenthesis  )" },
    { id: ":", label: "Colon  :" },
    { id: "、", label: "Chinese comma  、" },
    { id: "।", label: "Danda  ।" },
    { id: "။", label: "Burmese full stop  ။" },
    { id: "", label: "Nothing" }
]

// Any other mark is a custom one: a single punctuation mark or symbol. Letters,
// digits and spaces would make the number impossible to tell from the lyrics.
var CUSTOM_MARK = "[!-/:-@\\[-`{-~\u00A1-\u00A9\u00AB-\u00B1\u00B4\u00B6-\u00B8\u00BB\u00BF\u00D7\u00F7"
    + "\u0964\u0965\u104A-\u104F\u1361-\u1368\u17D4-\u17D6\u17D8-\u17DA\u2010-\u2027\u2030-\u205E\u20A0-\u20C0"
    + "\u2190-\u2BFF\u2E00-\u2E2E\u2E30-\u2E5D\u3001-\u3003\u3008-\u3020\u30FB\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65]"
var ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }

function isListedMark(mark) {
    return MARKS.some(function (m) { return m.id === mark })
}

// Lyrics are stored as marked-up text, where a few characters are escaped.
function readMark(written) {
    for (var c in ENTITIES) if (ENTITIES[c] === written) return c
    return written
}

function isWide(mark) {
    return mark >= "\u2E80"
}

function writeNumber(number, id) {
    var system = NUMERALS.filter(function (n) { return n.id === id })[0]
    if (!system.tens) {
        return String(number).replace(/\d/g, function (d) { return system.digits.charAt(Number(d)) })
    }
    var tens = Math.floor(number / 10), units = number % 10
    var out = ""
    if (tens > 0 && id === "chinese") out = (tens > 1 ? system.digits.charAt(tens - 1) : "") + system.tens
    else if (tens > 0) out = system.tens.charAt(tens - 1)
    return out + (units > 0 ? system.digits.charAt(units - 1) : "")
}

// Returns { number, numerals }, or null if this is not a number.
function readNumber(written) {
    for (var i = 0; i < NUMERALS.length; i++) {
        var system = NUMERALS[i], number = 0, k
        if ((system.digits + (system.tens || "")).indexOf(written.charAt(0)) < 0) continue
        if (system.tens) {
            for (k = 1; k < 100; k++) {
                if (writeNumber(k, system.id) === written) return { number: k, numerals: system.id }
            }
            return null
        }
        for (k = 0; k < written.length; k++) {
            var digit = system.digits.indexOf(written.charAt(k))
            if (digit < 0) return null
            number = number * 10 + digit
        }
        return { number: number, numerals: system.id }
    }
    return null
}

// Leading formatting tags, number, mark, then spaces and their font sizes.
var NUMBER_RE = new RegExp(
    "^((?:<[^>]*>)*)"
    + "([" + NUMERALS.map(function (n) { return n.digits + (n.tens || "") }).join("") + "]+)"
    + "(&(?:amp|lt|gt|quot);|(?![&<])" + CUSTOM_MARK + "|)"
    + "((?:<font size=\"[^\"]*\"/>)*[ \u00A0\u2002\u3000](?:[ \u00A0\u2002\u3000]|<font size=\"[^\"]*\"/>)*)?")

function parseNumber(text) {
    var m = NUMBER_RE.exec(text)
    var read = m ? readNumber(m[2]) : null
    if (!read) return null
    var space = m[4] || "", mark = readMark(m[3])
    // The Chinese comma has a gap built in, so it needs no space after it.
    if (space === "" && mark !== "、") return null
    // With no mark or a custom one, only a non-breaking space tells a verse number from a word.
    if ((mark === "" || !isListedMark(mark)) && space.charAt(0) !== NBSP && space.charAt(0) !== "<") return null
    var gap = space.replace(ROOM_RE, "")
    var room = gap !== "" && gap !== space
    if (room) space = gap
    return { tags: m[1], number: read.number, room: room, numerals: read.numerals, written: m[2],
             mark: mark, space: space, length: m[0].length }
}

// A verse number only counts if it belongs to the verse line it is on.
function ownNumber(lyric) {
    var p = parseNumber(lyric.text)
    return p && p.number === lyric.verse + 1 ? p : null
}

// Spacing is a percentage of one ordinary non-breaking space. Edwin has no narrow
// space characters, so in-between widths use a space at a smaller font size.
function makeSpace(percent, fontSize) {
    var whole = Math.floor(percent / 100)
    var rest = percent - whole * 100
    var out = ""
    for (var i = 0; i < whole; i++) out += NBSP
    if (rest > 0) {
        out += '<font size="' + (fontSize * rest / 100).toFixed(2) + '"/>' + NBSP
             + '<font size="' + fontSize + '"/>'
    }
    return out
}

function spacePercent(space, fontSize) {
    var total = 0, size = fontSize
    var re = /<font size="([^"]*)"\/>|[ \u00A0\u2002\u3000]/g
    for (var m = re.exec(space); m; m = re.exec(space)) {
        if (m[1] !== undefined) size = parseFloat(m[1])
        else total += (m[0] === EN_SPACE ? 200 : m[0] === WIDE_SPACE ? 360 : 100) * size / fontSize
    }
    return Math.round(total)
}

// MuseScore reports -1 for lyrics that follow the style, so ask the style.
function lyricSize(score, lyric) {
    if (lyric.fontSize > 0) return lyric.fontSize
    var name = lyric.verse % 2 === 0 ? "lyricsOddFontSize" : "lyricsEvenFontSize"
    return Number(score.style.value(name)) || 10
}

// Listed by hand because letters in many scripts have no upper case to test for.
var MARK_RE = /[!-\/:-@\[-`{-~\u00A0-\u00A9\u00AB-\u00B4\u00B6-\u00B9\u00BB-\u00BF\u2000-\u206F\u2E00-\u2E7F\u3000-\u3004\u3008-\u3020\uFF01-\uFF0F\uFF1A-\uFF20\s]/

// Quotes, brackets, dashes and so on between the number and the first letter.
function leadingMarks(rest) {
    var i = 0
    while (i < rest.length) {
        var c = rest.charAt(i)
        if (c === "<") break
        if (c === "&") {
            var end = rest.indexOf(";", i)
            if (end < 0) break
            i = end + 1
        } else if (!MARK_RE.test(c)) {
            break
        } else {
            i++
        }
    }
    return rest.substring(0, i)
}

// Every lyric in reading order, with its line, staff and verse.
function collect(score) {
    var found = []
    var systems = score.systems
    var tracks = score.ntracks
    for (var i = 0; i < systems.length; i++) {
        var measure = systems[i].firstMeasure
        var last = systems[i].lastMeasure
        while (measure) {
            for (var seg = measure.firstSegment; seg; seg = seg.nextInMeasure) {
                for (var t = 0; t < tracks; t++) {
                    var el = seg.elementAt(t)
                    var lyrics = el ? el.lyrics : null
                    if (!lyrics) continue
                    for (var k = 0; k < lyrics.length; k++) {
                        found.push({
                            lyric: lyrics[k],
                            line: i,
                            staff: Math.floor(t / 4),
                            verse: lyrics[k].verse,
                            tick: seg.tick
                        })
                    }
                }
            }
            if (measure.is(last)) break
            measure = measure.nextMeasure
        }
    }
    return found
}

// The look most of the score's numbers already have, or null if it has none.
function commonLook(score, items) {
    var counts = {}, best = null, bestCount = 0
    for (var i = 0; i < items.length; i++) {
        var p = ownNumber(items[i].lyric)
        if (!p) continue
        var percent = spacePercent(p.space, lyricSize(score, items[i].lyric))
        var key = p.numerals + "/" + p.mark + "/" + percent
        counts[key] = (counts[key] || 0) + 1
        if (counts[key] > bestCount) {
            best = { numerals: p.numerals, mark: p.mark, percent: percent }
            bestCount = counts[key]
        }
    }
    return best
}

function currentLook(score) {
    return commonLook(score, collect(score))
}

function numberText(score, lyric, look) {
    // Without a space the number could not be told apart from the word.
    var percent = look.percent < 10 && look.mark !== "、" ? 100 : look.percent
    return writeNumber(lyric.verse + 1, look.numerals) + (ENTITIES[look.mark] || look.mark)
           + makeSpace(percent, lyricSize(score, lyric))
}

// MuseScore lines up the first letter of each verse, which pushes the number
// left when a quote mark comes before that letter. Move those syllables so
// their number lines up with the verses that have no such mark.
function planAlignment(numbersAt) {
    var changes = []
    for (var spot in numbersAt) {
        var group = numbersAt[spot]
        var plain = group.filter(function (n) { return !n.marks })
        if (plain.length === group.length) continue
        var target = Math.max.apply(null, (plain.length > 0 ? plain : group).map(function (n) {
            return n.lyric.pagePos.x
        }))
        group.forEach(function (n) {
            var shift = target - n.lyric.pagePos.x
            if (n.marks && Math.abs(shift) > 0.05) {
                changes.push({ lyric: n.lyric, id: n.id, offsetX: n.lyric.offsetX + shift })
            }
        })
    }
    return changes
}

// MuseScore only left-aligns syllables that start with 0-9. With any other
// numerals it centers each syllable, so the numbers do not line up. Move them
// level with the narrowest syllable, which stays centered under its note.
function planOtherAlignment(score, numbersAt) {
    var changes = []
    for (var spot in numbersAt) {
        var group = numbersAt[spot]
        group.forEach(function (n) {
            var lyric = n.lyric, box = lyric.bbox
            // Chinese numerals are letters to MuseScore, so it counts the number
            // as part of the word. Every character is as wide as the font size.
            n.hang = 0
            if (n.own.numerals === "chinese") {
                var size = lyricSize(score, lyric)
                var ems = n.own.written.length + (n.own.mark === "" ? 0 : isWide(n.own.mark) ? 1 : 0.3)
                          + 0.278 * spacePercent(n.own.space, size) / 100
                var centered = box.x < -0.05
                n.hang = ems * size / POINTS_PER_SPACE * (centered ? 0.5 : 1)
            }
            // Where the number would start if nothing had been moved.
            n.start = lyric.pagePos.x + box.x - lyric.offsetX - n.hang
        })
        var target = Math.max.apply(null, group.map(function (n) { return n.start }))
        group.forEach(function (n) {
            var offsetX = target - n.start - n.hang
            if (Math.abs(offsetX - n.lyric.offsetX) > 0.05) {
                changes.push({ lyric: n.lyric, id: n.id, offsetX: offsetX })
            }
        })
    }
    return changes
}

// Does this syllable continue a word that the line break split?
function continuesWord(lyric) {
    return lyric.syllabic === 2 || lyric.syllabic === 3     // end or middle
}

// MuseScore repeats the hyphen of a split word at the start of the new line, in
// front of the number. Move that piece between the number and the word, or back
// if there is no number. The hyphen belongs to the syllable before the break.
// Moving a hyphen sets both its offsets to the same value; dragging one by hand
// does not. Only hyphens moved by the plugin are ever put back.
function wasMoved(piece) {
    return piece.offsetX !== 0 && Math.abs(piece.offsetX - piece.userOff2.x) < 0.01
}

function planHyphens(score, words) {
    var changes = []
    var longest = Number(score.style.value("lyricsDashMaxLength")) || 0.6
    words.forEach(function (word) {
        var line = word.before.separator
        var pieces = line ? line.spannerSegments : null
        for (var i = 0; pieces && i < pieces.length; i++) {
            var piece = pieces[i]
            if (word.moved && i > 0 && i === pieces.length - 1) {
                var width = piece.bbox.width - piece.userOff2.x
                var middle = piece.pagePos.x - piece.offsetX + width / 2
                var wordX = word.lyric.parent.pagePos.x + word.lyric.offsetX
                var shift = wordX - HYPHEN_PAD - Math.min(width, longest) / 2 - middle
                // MuseScore takes hyphens in a score it has opened for its own and
                // would leave them out when saving. Moving them again prevents that.
                if (Math.abs(shift - piece.offsetX) > 0.1 || line.generated) {
                    changes.push({ hyphen: piece, shift: shift, id: word.id + "hyphen" })
                }
            } else if (wasMoved(piece)) {
                changes.push({ hyphen: piece, shift: 0, id: word.id + "hyphenback" })
            }
        }
    })
    return changes
}

// Works out the edits needed, without making them.
//   options.show    "every" = on every line, "first" = on the first line only,
//                   "none" = nowhere; omit to add and remove nothing
//   options.numerals, options.mark, options.percent
//                   numerals, following mark and spacing for every number;
//                   omit any of them to leave it as it is
//   options.hyphens true = put the hyphen of a split word after the number,
//                   false = where MuseScore puts it; omit to leave hyphens alone
function planChanges(score, options) {
    var items = collect(score)
    var firstInScore = {}, firstOnLine = {}
    var versesOnLine = {}, versesOnStaff = {}, firstVerseLine = {}
    var i, item, lineKey

    for (i = 0; i < items.length; i++) {
        item = items[i]
        lineKey = item.line + "/" + item.staff
        var verseKey = item.staff + "/" + item.verse
        if (firstInScore[verseKey] === undefined) {
            firstInScore[verseKey] = i
            versesOnStaff[item.staff] = (versesOnStaff[item.staff] || 0) + 1
        }
        if (firstOnLine[lineKey + "/" + item.verse] === undefined) {
            firstOnLine[lineKey + "/" + item.verse] = i
            versesOnLine[lineKey] = (versesOnLine[lineKey] || 0) + 1
        }
    }

    function isVerseLine(item) {
        // A line is numbered only if every verse has words on it. Refrains use
        // one or two rows of lyrics, so they are left alone.
        var verses = versesOnLine[item.line + "/" + item.staff]
        return verses > 1 && verses === versesOnStaff[item.staff]
    }
    for (i = 0; i < items.length; i++) {
        item = items[i]
        if (firstVerseLine[item.staff] === undefined && isVerseLine(item)) {
            firstVerseLine[item.staff] = item.line
        }
    }

    // With "first", a verse whose very first syllable is numbered needs no other.
    function alreadyNumbered(item) {
        return options.show === "first"
               && ownNumber(items[firstInScore[item.staff + "/" + item.verse]].lyric) !== null
    }

    function withOptions(look) {
        return {
            numerals: options.numerals !== undefined ? options.numerals : look.numerals,
            mark: options.mark !== undefined ? options.mark : look.mark,
            percent: options.percent !== undefined ? options.percent : look.percent
        }
    }

    var newLook = withOptions(commonLook(score, items) || { numerals: "latin", mark: ".", percent: 100 })
    // Words in several syllables, and whether a line break splits them. MuseScore
    // only keeps numbers written with 0-9 clear of the note, so others are left out.
    var words = [], roomAt = {}
    if (options.hyphens !== undefined) {
        var previous = {}
        for (i = 0; i < items.length; i++) {
            item = items[i]
            var row = item.staff + "/" + item.verse
            var before = previous[row]
            previous[row] = item
            if (before && continuesWord(item.lyric)) {
                var split = before.line < item.line
                words.push({ index: i, split: split, lyric: item.lyric, before: before.lyric })
                if (split && options.hyphens) roomAt[item.tick + "/" + item.staff] = true
            }
        }
    }

    function hyphenRoom(item, numerals, hasRoom) {
        if (options.hyphens !== undefined) {
            hasRoom = numerals === "latin" && roomAt[item.tick + "/" + item.staff] === true
        }
        if (!hasRoom) return ""
        var size = lyricSize(score, item.lyric)
        return '<font size="' + (size * ROOM_SCALE).toFixed(2) + '"/>' + EN_SPACE + '<font size="' + size + '"/>'
    }

    var changes = []
    var numbersAt = {}, otherNumbersAt = {}
    var movedAt = {}
    for (i = 0; i < items.length; i++) {
        item = items[i]
        lineKey = item.line + "/" + item.staff
        var text = item.lyric.text
        var own = ownNumber(item.lyric)
        var original = firstInScore[item.staff + "/" + item.verse] === i
        var lineStart = isVerseLine(item) && firstOnLine[lineKey + "/" + item.verse] === i
                        && (options.show === "every" || item.line === firstVerseLine[item.staff])
        var wanted
        if (options.show === undefined) wanted = own !== null
        else if (options.show === "none") wanted = false
        else if (own) wanted = original || (lineStart && !alreadyNumbered(item))
        else wanted = lineStart && !alreadyNumbered(item) && parseNumber(text) === null

        var result = text
        if (own && !wanted) {
            result = own.tags + text.substring(own.length)
        } else if (own) {
            var percent = spacePercent(own.space, lyricSize(score, item.lyric))
            var look = withOptions({ numerals: own.numerals, mark: own.mark, percent: percent })
            var room = hyphenRoom(item, look.numerals, own.room)
            if (look.numerals !== own.numerals || look.mark !== own.mark || Math.abs(look.percent - percent) > 1
                    || (room !== "") !== own.room) {
                result = own.tags + numberText(score, item.lyric, look) + room + text.substring(own.length)
            }
            if (options.hyphens && look.numerals === "latin") movedAt[i] = true
        } else if (wanted) {
            result = numberText(score, item.lyric, newLook) + hyphenRoom(item, newLook.numerals, false) + text
        }
        var id = item.tick + "/" + item.staff + "/" + item.verse + "/"
        var marks = own ? leadingMarks(text.substring(own.length)) : ""
        if (result !== text) {
            changes.push({ lyric: item.lyric, text: result, id: id + result,
                           offsetX: own && (own.numerals !== "latin" || (marks !== "" && !wanted)) ? 0 : undefined })
        } else if (own) {
            var spot = item.tick + "/" + item.staff
            var groups = own.numerals === "latin" ? numbersAt : otherNumbersAt
            // Longer numbers such as 10 hang further left, so keep them apart.
            if (own.numerals !== "latin") spot += "/" + own.written.length
            if (!groups[spot]) groups[spot] = []
            groups[spot].push({ lyric: item.lyric, own: own, marks: marks !== "", id: id + "align" })
        }
    }
    // Positions are only meaningful once the text is final and laid out.
    if (changes.length === 0) {
        changes = planAlignment(numbersAt).concat(planOtherAlignment(score, otherNumbersAt))
    }
    if (changes.length === 0 && words.length > 0) {
        words.forEach(function (word) {
            var item = items[word.index]
            word.moved = word.split && movedAt[word.index] === true
            word.id = item.tick + "/" + item.staff + "/" + item.verse + "/"
        })
        changes = planHyphens(score, words)
    }
    return changes
}

// How the score is numbered now: "every", "first" or "none".
function currentShow(score) {
    var seen = {}, any = false
    var items = collect(score)
    for (var i = 0; i < items.length; i++) {
        if (!ownNumber(items[i].lyric)) continue
        var verse = items[i].staff + "/" + items[i].verse
        if (seen[verse]) return "every"
        seen[verse] = any = true
    }
    return any ? "first" : "none"
}

function signature(changes) {
    return changes.map(function (c) { return c.id }).join("|")
}

// Applies the edits as one undo step. New numbers can move line breaks, so
// lay the score out again and re-check until nothing changes.
function apply(score, options, title, makeFraction) {
    var changes = planChanges(score, options)
    if (changes.length === 0) return { edits: 0, settled: true }

    var edits = 0, passes = 0
    score.startCmd(title)
    while (changes.length > 0 && passes < MAX_PASSES) {
        for (var i = 0; i < changes.length; i++) {
            var change = changes[i]
            if (change.hyphen) {
                // Move both ends, or MuseScore stretches the hyphen instead.
                var end = change.hyphen.userOff2
                end.x = change.shift
                change.hyphen.offsetX = 0
                change.hyphen.offsetX = change.shift
                change.hyphen.userOff2 = end
                continue
            }
            if (change.text !== undefined) change.lyric.text = change.text
            if (change.offsetX !== undefined) change.lyric.offsetX = change.offsetX
        }
        edits += changes.length
        passes++
        score.doLayout(makeFraction(0, 1), makeFraction(-1, 1))
        changes = planChanges(score, options)
    }
    score.endCmd()
    return { edits: edits, settled: changes.length === 0 }
}

// The choice to move hyphens is saved in the score, as a property.
var HYPHENS_TAG = "verseNumbersHyphens"

function movesHyphens(score) {
    return score.metaTag(HYPHENS_TAG) === "on"
}

if (typeof exports !== "undefined") {
    exports.apply = apply
    exports.movesHyphens = movesHyphens
}
