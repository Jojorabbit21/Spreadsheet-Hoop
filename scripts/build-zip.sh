#!/bin/sh
# Package extension/ for the Chrome Web Store: release/spreadsheet-hoop-<version>.zip
# (the dev-only preview.html is left out).
set -e
cd "$(dirname "$0")/.."
VERSION=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' extension/manifest.json)
OUT="release/spreadsheet-hoop-$VERSION.zip"
mkdir -p release
rm -f "$OUT"
cd extension
zip -qrX "../$OUT" manifest.json api.js i18n.js background.js popup.html popup.css popup.js icons _locales -x '*.DS_Store'
cd ..
echo "$OUT"
