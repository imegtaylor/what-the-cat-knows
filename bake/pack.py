# pack.py name : what the ray tracer found, made small.  corners -> bytes, floor -> two pictures, air -> a lattice
import numpy as np, json, sys, cv2, base64, os
nm=sys.argv[1]; J=json.load(open(f'bake/out/{nm}.json')); a=np.fromfile(f'bake/out/{nm}.out',np.float32); FN=J.get('FN',0); nc=J['nv']+J['ns']; n=nc+FN*FN; P=J['PN'][0]*J['PN'][1]*J['PN'][2]
s=a[:n*12].reshape(n,4,3).astype(np.float64); fld=a[n*12:n*12+P*48].reshape(P,4,4,3); w=np.array([.3,.6,.1])
def split(E, col, S):
    L=E@w; tot=E.sum(1); pred=(L[:,:,None]*col[None]).sum(1)+1e-6; t=np.clip(tot/pred,.25,1.9); return np.clip(np.sqrt(np.maximum(L,0)/S),0,1), t
use=s[:nc]; col=np.stack([ (lambda m: m/ max(m@w,1e-9))(use[:,g].sum(0)+1e-12) for g in range(4)]); S=np.array([max(np.percentile((s[:,g]@w),99.7),1e-3) for g in range(4)])
def clampnoise(v): return v
L,t=split(use,col,S); LB=(L*255+.5).astype(np.uint8); TB=np.concatenate([np.clip(t/2*255+.5,0,255),np.full((nc,1),255)],1).astype(np.uint8)
os.makedirs('public/light',exist_ok=True)
if FN:
    f=s[nc:].reshape(FN,FN,4,3); lum=np.stack([f[:,:,g]@w for g in range(4)],-1).astype(np.float32)
    # fireflies go first, then a small edge-keeping blur in square-root light
    r=np.sqrt(np.maximum(lum/S.astype(np.float32),0)); med=np.stack([cv2.medianBlur(r[:,:,g],5) for g in range(4)],-1); r=np.where(r>med*1.6+.03,med,r); sp=J.get('spp',64); sg=.055*np.sqrt(64/max(sp,1)); r=np.stack([cv2.bilateralFilter(r[:,:,g].astype(np.float32),7,sg,2.2) for g in range(4)],-1); r=np.clip(r,0,1)
    tot=np.stack([cv2.GaussianBlur(f.sum(2)[:,:,c].astype(np.float32),(0,0),3) for c in range(3)],-1); pred=np.stack([cv2.GaussianBlur((lum@col.astype(np.float32))[:,:,c],(0,0),3) for c in range(3)],-1)+1e-6; t=np.clip(tot/pred,.3,1.7); t=t/t.sum(-1,keepdims=True)*3
    A=np.stack([r[:,:,2],r[:,:,1],r[:,:,0]],-1); B=np.stack([np.clip(t[:,:,2]/2,0,1),np.clip(t[:,:,0]/2,0,1),r[:,:,3]],-1)
    cv2.imwrite(f'public/light/{nm}-a.jpg',(A[::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); cv2.imwrite(f'public/light/{nm}-b.jpg',(B[::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
fs=max(abs(fld).max(),1e-6); fs=np.percentile(abs(fld),99.95); F=np.clip(fld/fs*32767,-32767,32767).astype('<i2')
b=lambda x: base64.b64encode(x.tobytes()).decode()
m=dict(n=int(nc),nv=J['nv'],ns=J['ns'],col=(col*S[:,None]).round(5).tolist(),PN=J['PN'],lo=J['lo'],st=J['st'],fs=float(fs))
open(f'public/light/{nm}.js','w').write(f'// {nm}: light worked out beforehand by following rays through the modelled scene\n(window.LIGHT??={{}})["{nm}"]={{...{json.dumps(m)},\nL:"{b(LB)}",\nT:"{b(TB[:,:3])}",\nF:"{b(F)}"' + (''.join(',\n%s:"data:image/jpeg;base64,%s"' % (q, base64.b64encode(open(f'public/light/{nm}-{w_}.jpg','rb').read()).decode()) for q,w_ in (('A','a'),('B','b'))) if FN else '') + '};\n')
print(nm,'corners',nc,'groups',(col*S[:,None]).round(3).tolist(),'KB',os.path.getsize(f'public/light/{nm}.js')//1024,[os.path.getsize(f'public/light/{nm}-{k}.jpg')//1024 for k in 'ab'] if FN else '')
