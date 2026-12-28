#!/bin/bash
# Double-click this file on a Mac to start InternHub.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then echo "Node.js is not installed. Get it from https://nodejs.org"; exit 1; fi
[ -d node_modules/mysql2 ] || npm install || exit 1
node start.js
