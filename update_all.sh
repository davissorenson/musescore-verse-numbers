#!/bin/bash
# Adds verse numbers to every score in a folder, writing to a new copy.
# Usage: ./update_all.sh test_scores numbered_scores
# On Windows, run it in Git Bash. Set MSCORE if MuseScore is somewhere unusual.
set -euo pipefail

if [ $# -ne 2 ]; then echo "Usage: $0 <folder of scores> <new folder>"; exit 1; fi
if [ -e "$2" ]; then echo "$2 already exists. Choose a new folder."; exit 1; fi

case "$(uname -s)" in
    Darwin) system=mac ;;
    MINGW*|MSYS*|CYGWIN*) system=windows ;;
    *) system=linux ;;
esac

find_musescore() {
    case $system in
        mac) echo "/Applications/MuseScore 4.app/Contents/MacOS/mscore" ;;
        windows) echo "$(cygpath -u "$PROGRAMFILES")/MuseScore 4/bin/MuseScore4.exe" ;;
        linux) command -v mscore4portable mscore4 musescore4 mscore musescore | head -n 1 ;;
    esac
}
export MSCORE="${MSCORE:-$(find_musescore)}"
if [ ! -x "$MSCORE" ]; then
    echo "MuseScore 4 was not found. Give its location, for example:"
    echo "  MSCORE=/path/to/MuseScore $0 $1 $2"
    exit 1
fi

here=$(cd "$(dirname "$0")" && pwd)
if [ $system = windows ]; then
    # Windows programs cannot be given a temporary profile, so the batch version
    # of the extension is added to your own and taken out again at the end.
    extension="$(cygpath -u "$LOCALAPPDATA")/MuseScore/MuseScore4/extensions/verse-numbers-batch"
    trap 'rm -rf "$extension"' EXIT
    export MSYS2_ARG_CONV_EXCL="musescore:"     # leave the extension's address alone
else
    # Run with a temporary MuseScore profile holding only the batch version of the
    # extension, so nothing needs installing and your settings are not touched.
    profile=$(mktemp -d)
    trap 'rm -rf "$profile"' EXIT
    if [ $system = mac ]; then
        extension="$profile/Library/Application Support/MuseScore/MuseScore4/extensions/verse-numbers-batch"
        fonts="Library/Fonts"
    else
        extension="$profile/.local/share/MuseScore/MuseScore4/extensions/verse-numbers-batch"
        fonts=".fonts .local/share/fonts .config/fontconfig"
        unset XDG_DATA_HOME XDG_CONFIG_HOME XDG_CACHE_HOME
        export QT_QPA_PLATFORM=offscreen MU_QT_QPA_PLATFORM=offscreen     # works without a screen
    fi
    for folder in $fonts; do
        if [ -d "$HOME/$folder" ]; then
            mkdir -p "$(dirname "$profile/$folder")"
            ln -s "$HOME/$folder" "$profile/$folder"
        fi
    done
    export HOME="$profile" CFFIXED_USER_HOME="$profile"
fi
mkdir -p "$extension"
cp "$here"/batch/* "$here/verse-numbers/core.js" "$extension/"

cp -R "$1" "$2"     # keeps the links to ../common

update() {
    result=0
    # MuseScore clears the folder it saves into, so save elsewhere first.
    tmp=$(mktemp -d); mkdir "$tmp/out"
    name=$(basename "$1")
    # Go by the saved file, not the exit code: on Linux, MuseScore can crash while
    # closing after running an extension. It saves nothing if the update fails.
    "$MSCORE" --extension "musescore://extensions/verse-numbers-batch?action=update" \
            -o "$tmp/out/$name" "$1" >/dev/null 2>&1 </dev/null || true
    if tail -c 100 "$tmp/out/$name" 2>/dev/null | grep -q '</museScore>'; then
        cat "$tmp/out/$name" > "$1"
    else
        echo "Not updated: $1"
        result=1
    fi
    rm -rf "$tmp"
    return $result
}
export -f update

if find "$2" -type f -name '*.mscx' -print0 | xargs -0 -P 6 -I{} bash -c 'update "$1"' _ {}; then
    echo "Finished. The numbered scores are in $2"
else
    echo "Some scores could not be updated; they are listed above. The rest are in $2"
    exit 1
fi
