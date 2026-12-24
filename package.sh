#!/bin/bash
# Builds verse-numbers.mext, which installs on any system when dragged onto MuseScore's window.
set -euo pipefail
cd "$(dirname "$0")"
rm -f verse-numbers.mext
zip -q -X -j -MM verse-numbers.mext verse-numbers/{manifest.json,window.qml,core.js} LICENSE
echo "Built verse-numbers.mext"
