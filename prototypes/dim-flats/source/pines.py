import os; os.environ['OMP_NUM_THREADS']='1'
# young pines that close the two hidden clearings: row 0 in snow, row 1 green
from sprites import *
ruins.young=lambda seed,snow: ruins.pine(0,seed=seed,snow=snow)
if __name__=='__main__':
    with Pool(4) as p: sheet(p,'pines',[[('young',dict(seed=i+1,snow=.9*(1-g)),40*i,.85,4,0.,None) for i in range(3)] for g in(0,1)],4)
    m=json.load(open('meta.json')); m['pines']=META['pines']; json.dump(m,open('meta.json','w')); print(m['pines'])
