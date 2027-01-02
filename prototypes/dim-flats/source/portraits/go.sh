# go.sh size name@yaw ... : model and paint, four at a time
s=$1; shift; printf '%s\n' "$@" | xargs -P 4 -I{} sh -c "OMP_NUM_THREADS=1 python3 figure.py $s {} > '/tmp/log-{}' 2>&1 && python3 fur.py $s {} >> '/tmp/log-{}' 2>&1 || (echo {}; grep -A3 -i error '/tmp/log-{}' | tail -4)"
