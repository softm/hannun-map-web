#!/usr/bin/env bash
set -euo pipefail
suite="$(cd "$(dirname "$0")" && pwd)"
export PYTHONDONTWRITEBYTECODE=1
case "${1:?service name required}" in
  dolbomhannun)
    node scripts/build-member-shell.mjs --check
    node --test tests/new-*.test.mjs
    ;;
  evchargingstation|hydrogenstation|juyuhannun)
    npm run build
    ;;
  bunyanghannun)
    npm run build
    node scripts/seo.mjs
    ;;
  huyanghannun)
    HUYANG_NAVER_CLIENT_ID=ciwebtests node scripts/build-production.mjs
    # Use identical input for the static pages and the simulated remote snapshot.
    PYTHONPATH="$suite" python -c 'import json, fixtures; print(json.dumps(fixtures.forest_data()[:2]))' |
      node --input-type=module -e '
        import {readFileSync} from "node:fs";
        import {buildSeo} from "./scripts/seo.mjs";
        const [rows,manifest]=JSON.parse(readFileSync(0));
        await buildSeo(".production",rows,manifest.dataVersion)'
    ;;
  *) echo "Unsupported service: $1" >&2; exit 2 ;;
esac
python "$suite/run.py" "$1"
