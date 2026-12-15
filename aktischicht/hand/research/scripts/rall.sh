# rall.sh CLIP N OUTDIR  -> renders all frames in 4 chunks
clip=$1; n=$2; out=$3; c=$(( (n+3)/4 ))
for k in 0 1 2 3; do a=$((k*c)); b=$(((k+1)*c)); [ $b -gt $n ] && b=$n; node rend.js $clip $a $b $((9100+k+RANDOM%500)) $out 0.5 & done; wait
