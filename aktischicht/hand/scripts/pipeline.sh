set -e
cd /home/claude/work/hand
python3 -I build_base.py 2>&1 | grep -E "Error|Trace" || true
python3 -I orient.py 2>&1 | grep -E "^R|Error|Trace" || true
python3 -I stageA.py 2>&1 | grep -E "nail|Error|Trace" || true
python3 -I bakegeo.py -- ${RES:-2048} 2>&1 | grep -E "cover|Error|Trace" || true
python3 -I dumpbones.py 2>&1 | grep -E "Error|Trace" || true
python3 -I detail.py ${RES:-2048} 2>&1 | grep -E "time|Error|Trace" || true
python3 -I nails.py 2>&1 | grep -E "Error|Trace|width" || true
