#!/bin/bash
# Usage: ./install.sh YOUR-GITHUB-USERNAME
# Fills in the add-in's web address and installs it into Word for Mac.
set -e
cd "$(dirname "$0")"
USER_NAME="$1"
if [ -z "$USER_NAME" ]; then echo "Usage: ./install.sh YOUR-GITHUB-USERNAME"; exit 1; fi
BASE="https://${USER_NAME}.github.io/bluebook-addin"
sed "s#__BASE__#${BASE}#g" manifest.template.xml > manifest.xml
WEF="$HOME/Library/Containers/com.microsoft.Word/Data/Documents/wef"
mkdir -p "$WEF"
cp manifest.xml "$WEF/bluebook-citations.xml"
echo "Installed. The add-in loads from: ${BASE}/taskpane.html"
echo "Quit Word completely (Cmd+Q) and reopen it. Look for Citations in the Brilliant Bluebook group on the Home tab."
