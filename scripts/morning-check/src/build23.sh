#!/usr/bin/env bash
# Builds the function form of the morning check, v23 (../README.md v23): the four .fn.sql files in the folder above and the three migrations. Reads ../pairs1h-v21.min.sql,
# ../gold1h-v21.min.sql, ../stocks-v22.min.sql (src/build21.sh, src/build22.sh) and morning-v23.part; changes no other file.
#   bash build23.sh            MC23_OUT / MC23_MIG: other folders to write to (the bench compares them with the committed files)
set -euo pipefail
cd "$(dirname "$0")"
python3 -I mk23.py "${MC23_OUT:-..}" "${MC23_MIG:-../../../supabase/migrations}"
