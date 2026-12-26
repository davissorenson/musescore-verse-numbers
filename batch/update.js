var core = require("core.js")

function main() {
    if (!curScore) return
    var options = { show: "every" }
    if (core.movesHyphens(curScore)) options.hyphens = true
    core.apply(curScore, options, "Update verse numbers", fraction)
}
