#!/bin/bash
# usage: runset.sh "a b [warm]" ...  (each arg a range, run in parallel, wait)
cd "$(dirname "$0")"; mkdir -p /tmp/logs
i=0; for r in "$@"; do set -- $r; WARM=$3 node render.js $1 $2 > /tmp/logs/${TAG:-r}$i.log 2>&1 & i=$((i+1)); done; wait; echo ALLDONE
