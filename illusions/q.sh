cd /root/ill; export NUMBA_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
one(){ python3 sc.py $1 > l_$1.txt 2>&1 && ffmpeg -y -loglevel error -i v_$1.mp4 -i a_$1.wav -c:v copy -c:a aac -b:a 256k -t 15 -movflags +faststart f_$1.mp4 && echo "DONE $1 $(date +%T)" >> q.log || echo "FAIL $1" >> q.log; }
export -f one; printf '%s\n' trex ghosts cube vanish ptera saturn hourglass quartet lilac mib | xargs -P4 -I{} bash -c 'one {}'
