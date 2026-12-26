import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import MuseScore
import Muse.Ui
import Muse.UiComponents

import "core.js" as Core

MuseScore {
    id: root

    width: 360
    height: content.implicitHeight + 32

    // Where numbers should appear: "every", "first" or "none".
    property string show: "none"
    // Where they go when shown: kept while they are off, to come back to.
    property string placement: "every"
    onShowChanged: if (show !== "none") placement = show
    property string shownScore: ""

    // Edits made last by automatic updating. If the very same edits are needed
    // again, they were undone, so leave the score as the user wants it.
    property string lastApplied: ""
    // Edits seen on the previous check; act only once they stop changing.
    property string pending: ""

    // "Custom" was picked but no character has been typed yet.
    property bool awaitingMark: false

    // Automatic updating is chosen score by score and is off until ticked. The
    // choice is saved in the score, as a property.
    readonly property string automaticTag: "verseNumbersAutomatic"

    function isAutomatic() {
        return Boolean(curScore) && curScore.metaTag(automaticTag) === "on"
    }

    function setAutomatic(on) {
        if (!curScore) return
        if (on !== isAutomatic()) curScore.setMetaTag(automaticTag, on ? "on" : "off")
        root.pending = ""
        root.lastApplied = ""
        tick()
    }

    // Hyphens are left alone unless this score has the option on.
    function withHyphens(options) {
        if (options.hyphens === undefined && Core.movesHyphens(curScore)) options.hyphens = true
        return options
    }

    function setHyphens(on) {
        if (!curScore) return
        curScore.setMetaTag(Core.HYPHENS_TAG, on ? "on" : "off")
        root.lastApplied = ""
        edit({ hyphens: on }, on ? "Move hyphens after verse numbers" : "Move hyphens back")
        tick()
    }

    function edit(options, title) {
        if (!curScore) return
        withHyphens(options)
        Core.apply(curScore, options, title, root.fraction)
        root.pending = ""
    }

    // The user picked where numbers should appear.
    function choose(show) {
        if (!curScore) return
        var options = { show: show }
        // Numbers added to a score that has none use the look on display.
        if (Core.currentShow(curScore) === "none") {
            options.numerals = Core.NUMERALS[numeralsControl.currentIndex].id
            options.mark = chosenMark()
            options.percent = spaceControl.currentValue
        }
        root.show = show
        if (show !== "every" && isAutomatic()) curScore.setMetaTag(automaticTag, "off")
        root.lastApplied = ""
        edit(options, show === "every" ? "Number every line"
                    : show === "first" ? "Number first line only"
                    : "Remove verse numbers")
        tick()
    }

    function setGap(percent) {
        spaceControl.currentValue = percent
        edit({ percent: percent }, "Change gap after verse numbers")
    }

    function customPicked() {
        return markControl.currentIndex === Core.MARKS.length
    }

    function chosenMark() {
        return customPicked() ? (customMark.currentText || ".") : Core.MARKS[markControl.currentIndex].id
    }

    function useCustomMark(mark) {
        if (mark === "") return
        customMark.currentText = mark
        root.awaitingMark = false
        edit({ mark: mark }, "Change mark after verse numbers")
    }

    // Show the look the score's numbers have now.
    function showLook(withGap) {
        var look = Core.currentLook(curScore)
        if (!look) return
        numeralsControl.currentIndex = Core.NUMERALS.findIndex(function(n) { return n.id === look.numerals })
        if (withGap) root.awaitingMark = false
        // Leave the field alone while a character is being typed into it.
        if (!root.awaitingMark && !customMark.activeFocus) {
            var listed = Core.isListedMark(look.mark)
            markControl.currentIndex = listed ? Core.MARKS.findIndex(function(m) { return m.id === look.mark })
                                              : Core.MARKS.length
            if (!listed) customMark.currentText = look.mark
        }
        if (withGap) spaceControl.currentValue = look.percent
    }

    // A single selected lyric or text may be open for typing.
    function typing() {
        var selected = curScore.selection ? curScore.selection.elements : []
        return selected.length === 1 && typeof selected[0].text === "string"
    }

    // Bring the window in line with the score in front, and update that score if
    // automatic updating is on for it.
    function tick() {
        var name = curScore ? curScore.scoreName : ""
        var switched = name !== root.shownScore
        if (switched) {
            root.shownScore = name
            root.pending = ""
            root.lastApplied = ""
        }

        content.enabled = Boolean(curScore)
        if (!curScore) {
            showState(false, false, "Open a score to number its verses.")
            return
        }

        var automatic = isAutomatic()
        var numbering = Core.currentShow(curScore)
        var changes = Core.planChanges(curScore, withHyphens({ show: root.show }))
        if (automatic) {
            root.show = "every"
        } else if (switched || (changes.length > 0 && numbering !== root.show)) {
            // The score was numbered or undone some other way: show what is there.
            root.show = numbering
        }
        changes = Core.planChanges(curScore, withHyphens({ show: root.show }))
        showLook(switched)

        var wanted = Core.signature(changes)
        if (wanted === "") {
            root.pending = ""
            // Keep lastApplied: an undo brings the same edits back.
            showState(automatic, false,
                      root.show === "none" ? "This score has no verse numbers."
                      : numbering === "none" ? "No line has words for two or more verses yet."
                      : "Verse numbers are up to date.")
        } else if (!automatic) {
            showState(automatic, true, "The score has changed. Verse numbers are out of date.")
        } else if (wanted === root.lastApplied) {
            showState(automatic, true, "You undid the last update. Press Update now to bring it back.")
        } else if (typing()) {
            root.pending = ""
            showState(automatic, true, "Will update when you click away from the text.")
        } else if (wanted !== root.pending) {
            root.pending = wanted
        } else {
            root.lastApplied = wanted
            edit({ show: "every" }, "Update verse numbers")
            showState(automatic, false, "Verse numbers are up to date.")
        }
    }

    function showState(automatic, outdated, message) {
        showBox.checked = root.show !== "none"
        hyphensBox.checked = Boolean(curScore) && Core.movesHyphens(curScore)
        everyButton.checked = root.placement === "every"
        firstButton.checked = root.placement === "first"
        automaticBox.checked = automatic
        updateButton.enabled = outdated
        status.text = message
    }

    onRun: tick()

    Timer {
        interval: 700
        repeat: true
        running: true
        onTriggered: root.tick()
    }

    ColumnLayout {
        id: content
        anchors.fill: parent
        anchors.margins: 16
        spacing: 12

        ButtonGroup { id: showGroup }

        CheckBox {
            id: showBox
            Layout.fillWidth: true
            font: ui.theme.bodyBoldFont
            text: "Show verse numbers"
            onClicked: root.choose(checked ? "none" : root.placement)
        }

        RoundedRadioButton {
            id: everyButton
            Layout.fillWidth: true
            Layout.leftMargin: 28
            enabled: root.show !== "none"
            ButtonGroup.group: showGroup
            text: "On every line"
            onToggled: root.choose("every")
        }

        CheckBox {
            id: automaticBox
            Layout.fillWidth: true
            Layout.leftMargin: 56
            enabled: root.show === "every"
            text: "Keep up to date as I edit"
            onClicked: root.setAutomatic(!checked)
        }

        StyledTextLabel {
            Layout.fillWidth: true
            Layout.leftMargin: 84
            Layout.topMargin: -8
            horizontalAlignment: Text.AlignLeft
            wrapMode: Text.WordWrap
            enabled: root.show === "every"
            text: "For this score, while this window is open"
        }

        RoundedRadioButton {
            id: firstButton
            Layout.fillWidth: true
            Layout.leftMargin: 28
            enabled: root.show !== "none"
            ButtonGroup.group: showGroup
            text: "On the first line only"
            onToggled: root.choose("first")
        }

        SeparatorLine { Layout.topMargin: 4 }

        RowLayout {
            Layout.fillWidth: true
            enabled: root.show !== "none"
            spacing: 8

            StyledTextLabel {
                Layout.fillWidth: true
                horizontalAlignment: Text.AlignLeft
                text: "Numerals"
            }

            StyledDropdown {
                id: numeralsControl
                Layout.preferredWidth: 230
                model: Core.NUMERALS.map(function(n) { return { text: n.label, value: n.id } })
                currentIndex: 0
                onActivated: function(index, value) {
                    currentIndex = index
                    root.edit({ numerals: value }, "Change verse numerals")
                }
            }
        }

        RowLayout {
            Layout.fillWidth: true
            enabled: root.show !== "none"
            spacing: 8

            StyledTextLabel {
                Layout.fillWidth: true
                horizontalAlignment: Text.AlignLeft
                text: "After the number"
            }

            StyledDropdown {
                id: markControl
                Layout.preferredWidth: root.customPicked() ? 130 : 180
                model: Core.MARKS.map(function(m) { return { text: m.label, value: m.id } })
                                 .concat([{ text: "Custom…", value: "custom" }])
                currentIndex: 0
                onActivated: function(index, value) {
                    currentIndex = index
                    root.awaitingMark = root.customPicked()
                    if (root.awaitingMark) {
                        customMark.currentText = ""
                        customMark.ensureActiveFocus()
                    } else {
                        root.edit({ mark: value }, "Change mark after verse numbers")
                    }
                }
            }

            TextInputField {
                id: customMark
                Layout.preferredWidth: 42
                visible: root.customPicked()
                currentText: ""
                maximumLength: 1
                validator: RegularExpressionValidator { regularExpression: new RegExp("^" + Core.CUSTOM_MARK + "?$") }
                onTextEdited: function(newTextValue) { root.useCustomMark(newTextValue) }
            }
        }

        RowLayout {
            Layout.fillWidth: true
            enabled: root.show !== "none"
            spacing: 8

            StyledTextLabel {
                Layout.fillWidth: true
                horizontalAlignment: Text.AlignLeft
                text: "Gap after each number"
            }

            IncrementalPropertyControl {
                id: spaceControl
                Layout.preferredWidth: 90
                currentValue: 100
                minValue: 10
                maxValue: 1000
                step: 10
                decimals: 0
                measureUnitsSymbol: "%"
                onValueEdited: function(newValue) { root.setGap(newValue) }
            }

            FlatButton {
                id: resetGapButton
                Layout.preferredWidth: 30
                enabled: spaceControl.currentValue !== 100
                icon: IconCode.UNDO
                toolTipTitle: "Reset gap to 100%"
                onClicked: root.setGap(100)
            }
        }

        CheckBox {
            id: hyphensBox
            Layout.fillWidth: true
            enabled: root.show === "every" && Core.NUMERALS[numeralsControl.currentIndex].id === "latin"
            text: "Put hyphens of split words after the number"
            onClicked: root.setHyphens(!checked)
        }

        StyledTextLabel {
            Layout.fillWidth: true
            Layout.leftMargin: 28
            Layout.topMargin: -8
            horizontalAlignment: Text.AlignLeft
            wrapMode: Text.WordWrap
            enabled: hyphensBox.enabled
            text: "Experimental and prone to breaking. After opening a score, update it here before you save, or the hyphens move back. Check them before you print."
        }

        SeparatorLine { Layout.topMargin: 4 }

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            StyledTextLabel {
                id: status
                Layout.fillWidth: true
                Layout.preferredHeight: 36
                horizontalAlignment: Text.AlignLeft
                verticalAlignment: Text.AlignVCenter
                wrapMode: Text.WordWrap
                maximumLineCount: 2
            }

            FlatButton {
                id: updateButton
                accentButton: enabled
                enabled: false
                text: "Update now"
                onClicked: root.choose(root.show)
            }
        }
    }
}
