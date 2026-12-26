cd /root/ill
one(){ N=$1; NUMBA_NUM_THREADS=1 OMP_NUM_THREADS=1 python3 sc.py $N > l_$N.txt 2>&1 && ffmpeg -y -loglevel error -i v_$N.mp4 -i a_$N.wav -c:v copy -c:a aac -b:a 256k -t 15 -movflags +faststart f_$N.mp4 && echo "DONE3 $N $(date +%T)" >> q.log; }
export -f one
printf '%s\n' trex ghosts cube vanish ptera saturn hourglass quartet lilac mib | xargs -P3 -I{} bash -c 'one {}'
