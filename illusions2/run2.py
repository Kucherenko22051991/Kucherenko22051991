import sys; from base import *; import importlib,glob
for m in sorted(glob.glob('b[0-9].py')): importlib.import_module(m[:-3])
if __name__=='__main__':
    n=sys.argv[1]
    if len(sys.argv)>2: encode(n,build(n),prev=[float(x) for x in sys.argv[2].split(',')])
    else: encode(n,build(n))
