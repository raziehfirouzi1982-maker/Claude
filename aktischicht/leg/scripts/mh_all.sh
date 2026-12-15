set -e
cd /home/claude/work
python3 -I mh_prep.py 2>&1 | grep -iE "error|Trace|foot|nail" || true
python3 -I mh_detail.py 2>&1 | grep -iE "error|Trace" || true
python3 -I mh_wound3.py 2>&1 | grep -iE "error|Trace|center" || true
python3 -I mh_step4.py 2>&1 | grep -iE "error|Trace|wound faces" || true
python3 -I mat3.py -- mh_s4geo.blend mh_s4.blend 2>&1 | grep -iE "error|Trace|line [0-9]" || true || true
python3 -I mh_hair.py -- mh_s4.blend mh_s4h.blend 2>&1 | grep -iE "error|Trace|hairs" || true
