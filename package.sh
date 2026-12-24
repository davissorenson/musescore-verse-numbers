#!/bin/bash
# Builds verse-numbers.mext, which installs on any system when dragged onto MuseScore's window.
set -euo pipefail
cd "$(dirname "$0")/verse-numbers"
rm -f ../verse-numbers.mext
zip -q -X ../verse-numbers.mext manifest.json window.qml core.js
echo "Built verse-numbers.mext"
