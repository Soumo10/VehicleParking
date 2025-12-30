#!/bin/bash
set -euo pipefail

# Local SMTP debug server (prints emails to the terminal)
# Runs on 127.0.0.1:1025 to match application/mail.py defaults.

cd "$(dirname "$0")"

if [ ! -x ".venv/bin/python3" ]; then
  echo "Missing .venv. Create it and install requirements first." >&2
  exit 1
fi

echo "🚀 Starting local SMTP debug server on 127.0.0.1:1025"
.venv/bin/python3 -m aiosmtpd -n -l 127.0.0.1:1025
