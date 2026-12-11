#!/bin/sh
# Cloudflare frontend build (OpenNext).
# The proxy lives at src/proxy.ts (Next 16 convention when src/ exists);
# standalone output is required by OpenNext's tracing.
set -e
NEXT_OUTPUT_STANDALONE=1 exec npx --no-install opennextjs-cloudflare build "$@"
