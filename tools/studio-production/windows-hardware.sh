#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export PLAYWRIGHT_ROOT="${PLAYWRIGHT_ROOT:-C:\Users\abuba\ab-digital-solutions\package.json}"
export QA_OUTPUT_DIR="$(wslpath -w "$PWD/.asset-cache/p2/${1:-hardware}")"
export AB_PROBE="$(wslpath -w "$PWD/tools/studio-production/hardware.mjs")"
export WSLENV="PLAYWRIGHT_ROOT:QA_OUTPUT_DIR:AB_PROBE:${WSLENV:-}"
powershell.exe -NoProfile -Command 'node.exe $env:AB_PROBE; exit $LASTEXITCODE'
