cd ~/work/src
T=$(python3 -c "print(*[round(i*.1,2) for i in range(0,597)])")
PAR=3 python3 plates.py ../pl_a .28 6 $T > ../an/plates.log 2>&1
A=($T); 
PLATES=../pl_a python3 comp.py ../an ${A[@]:0:200} > ../an/c1.log 2>&1 &
PLATES=../pl_a python3 comp.py ../an ${A[@]:200:200} > ../an/c2.log 2>&1 &
PLATES=../pl_a python3 comp.py ../an ${A[@]:400} > ../an/c3.log 2>&1 &
wait; echo done > ../an/DONE
