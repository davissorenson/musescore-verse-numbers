#!/bin/bash
# Copies the extension to where MuseScore 4 looks for it, for working on the code.
# Restart MuseScore afterwards. On Windows, run it in Git Bash.
set -euo pipefail
case "$(uname -s)" in
    Darwin) data="$HOME/Library/Application Support" ;;
    MINGW*|MSYS*|CYGWIN*) data=$(cygpath -u "$LOCALAPPDATA") ;;
    *) data="${XDG_DATA_HOME:-$HOME/.local/share}" ;;
esac
extensions="$data/MuseScore/MuseScore4/extensions"
# A copy installed from a .mext file has its own folder; two copies would clash.
for other in "$extensions"/verse-numbers_*; do
    if [ -d "$other" ]; then echo "Remove the copy already installed in $other first (Home > Plugins)."; exit 1; fi
done
target="$extensions/verse-numbers"
mkdir -p "$target"
rm -f "$target/update.js" "$target/remove.js"     # from version 1
cp "$(dirname "$0")"/verse-numbers/* "$target/"
echo "Installed to $target"
