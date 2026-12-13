from pathlib import Path
from struct import pack
from zlib import compress, crc32
import numpy as np

folder=Path(__file__).resolve().parent
random=np.random.default_rng(721)
def chunk(tag,data):
    return pack('>I',len(data))+tag+data+pack('>I',crc32(tag+data))

def size(n):
    global u,v,w
    w=n
    v,u=np.mgrid[:w,:w].astype(np.float32)/w

def noise(x,y=None):
    y=y or x
    m=random.random((y,x),dtype=np.float32)-.5
    i=(u*x).astype(np.int32)
    j=(v*y).astype(np.int32)
    a=u*x-i
    b=v*y-j
    a=a*a*(3-2*a)
    b=b*b*(3-2*b)
    s=(i+1)%x
    t=(j+1)%y
    return ((m[j,i]*(1-a)+m[j,s]*a)*(1-b)+(m[t,i]*(1-a)+m[t,s]*a)*b).astype(np.float32)

def cellular(n):
    seed=random.random((n,n,3),dtype=np.float32)
    i=(u*n).astype(np.int32)
    j=(v*n).astype(np.int32)
    a=u*n-i
    b=v*n-j
    first,second,shade=8,9,0
    for x in [-1,0,1]:
        for y in [-1,0,1]:
            p=seed[(j+y)%n,(i+x)%n]
            d=(a-x-p[:,:,0])**2+(b-y-p[:,:,1])**2
            second=np.where(d<first,first,np.minimum(second,d))
            shade=np.where(d<first,p[:,:,2],shade)
            first=np.minimum(first,d)
    return np.sqrt(second)-np.sqrt(first),shade

def write(name,height,pigment,roughness,strength):
    x=(np.roll(height,1,1)-np.roll(height,-1,1))*strength
    y=(np.roll(height,-1,0)-np.roll(height,1,0))*strength
    gain=.5/np.sqrt(x*x+y*y+1)
    q=np.clip(np.stack([.5+x*gain,.5+y*gain,pigment,roughness],axis=-1),0,1)
    data=(q*255+.5).astype(np.uint8)
    buf=b''.join(b'\0'+row.tobytes() for row in data)
    hdr=pack('>IIBBBBB',w,w,8,6,0,0,0)
    (folder/(name+'.png')).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',hdr)+chunk(b'IDAT',compress(buf,5))+chunk(b'IEND',b''))

size(1536)
edge,rock=cellular(209)
grain=noise(w)
binder=noise(82)*.37+noise(34)*.34+noise(9)*.29
stone=np.clip(edge*8,0,1)*np.clip((rock+binder-.06)*1.56,0,1)
relief=.4*stone+.21*grain+.4*binder+.21*noise(370)
write('asphalt',relief,.324+stone*.324+grain*.31+binder*.56,.776+grain*.15-stone*.22+binder*.23,1.32)
size(1024)
grain=noise(w)
stains=noise(9,4)*.55+noise(22,6)*.44+noise(122,11)*.32
holes=np.clip((noise(184)+.31*noise(390)-.372)*8,0,1)
grout=np.clip((.007-np.minimum(u,1-u))*225,0,1)
base=noise(47)*.27+noise(220)*.19+grain*.22
height=base-.41*holes+stains*.21-grout*.51
write('cement',height,.591+stains*.447+.46*base-holes*.24-grout*.325,.79+base*.33+stains*.18,1.25)
size(1024)
grain=noise(w)
scratch=np.clip((noise(19,501)+.313*noise(83,802)-.38)*9,0,1)
mottle,flakes=cellular(103)
oxide=noise(8,5)*.21+noise(52,22)*.22+noise(371,81)*.22
spangle=(flakes-.5)*.14+np.clip(mottle*4,0,1)*.053
brushed=noise(37,542)*.128+grain*.137
write('zinc',spangle+brushed-.117*scratch+oxide*.48,.51+oxide+spangle+.18*scratch+brushed,.59+oxide*.47+brushed+spangle,1.03)
