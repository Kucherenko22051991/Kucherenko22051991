cd /root/ill/s2
one(){ N=$1; [ -f f_$N.mp4 ] && return; NUMBA_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 -c "import cv2;cv2.setNumThreads(1);import sys;sys.argv=['r','$N'];exec(open('run2.py').read())" > l_$N.txt 2>&1 && python3 snd2.py $N >> l_$N.txt 2>&1 && ffmpeg -y -loglevel error -i v_$N.mp4 -i a_$N.wav -c:v copy -c:a aac -b:a 256k -t 15 -movflags +faststart t_$N.mp4 && mv t_$N.mp4 f_$N.mp4 && rm v_$N.mp4 && echo "DONE $N $(date +%T)" >> q.log || echo "FAIL $N" >> q.log; }
export -f one
printf '%s\n' "$@" | xargs -P4 -I{} bash -c 'one {}'
