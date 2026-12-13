import numpy as np
from pathlib import Path
import struct, zlib
import bpy

def raster(name, rgb, colorspace):
    h,w,_=rgb.shape
    buf=np.asarray(np.clip(rgb*255+.5,0,255),np.uint8)
    def section(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    content=b'\x89PNG\r\n\x1a\n'+section(b'IHDR',struct.pack('>2I5B',w,h,8,2,0,0,0))
    content+=section(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in buf[::-1]),5))+section(b'IEND',b'')
    path=Path(bpy.app.tempdir)/(name+'.png')
    path.write_bytes(content)
    im=bpy.data.images.load(str(path))
    im.name=name
    im.colorspace_settings.name=colorspace
    im.pack()
    path.unlink()
    return im

def build():
    n=512
    r=np.random.default_rng(7904)
    y,x=np.mgrid[0:n,0:n].astype(float)/n
    u=x*2*np.pi
    v=y*2*np.pi
    def random(sx,sy=None):
        sy=sy or sx
        a=np.fft.fftfreq(n)
        kernel=np.exp(-9*((n*a[None,:]/sx)**2+(n*a[:,None]/sy)**2))
        s=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*kernel).real
        return s/(s.std()+1e-9)
    grit=random(512)
    base=random(42)+random(18)*.7
    brownian=.56*random(64)+.29*random(124)+.15*random(253)
    brush=random(5,512)*.65+random(12,268)*.38+.14*grit
    hair=random(5,512)*.85+random(7,238)*.58+random(2,92)*.52
    peel=random(105)*.62+random(71)*.34+random(256)*.2
    leather=(1-np.abs(random(89)+.41*random(176))**.5)*1.7+random(246)*.33+grit*.11
    rib=np.sin(41*u)*np.sin(41*v)
    thread=np.sin(82*u+.6*np.sin(41*v))+np.cos(82*v+.7*np.sin(41*u))
    weave=thread*.35+rib+.125*grit+.068*base
    check=(np.sin(26*(u+v))*np.sin(26*(u-v))>0)
    carbon=np.where(check,np.cos(123*(u+v)),np.cos(123*(u-v)))*.25+np.sin(26*(u+v))*np.sin(26*(u-v))
    rubber=grit*.4+random(135)*.86+base*.151
    skin=random(237)*.48+random(118)*.31+grit*.19
    points=(grit>1.75).astype(float)
    defs={
        'twill':(weave,.295,.112,.12),
        'hide':(leather,.326,.081,.114),
        'metal':(brush,.121,.14,.11),
        'flake':(peel+.227*points,.049,.038,.041),
        'carbon':(carbon,.207,.24,.124),
        'silica':(rubber,.229,.079,.09),
        'keratin':(hair,.221,.18,.125),
        'portrait':(grit+.33*brownian,.044,.023,.063),
        'pores':(skin,.105,.029,.06),
        'enamel':(peel,.063,.026,.047),
        'lens':(.32*grit+.18*brownian,.028,.019,.029),
        'powder':(grit*.52+brownian,.194,.075,.083)
    }
    maps={}
    for style,(height,amp,k,rough) in defs.items():
        dhx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*.5
        dhy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*.5
        normal=np.stack([-dhx*amp,-dhy*amp,np.ones_like(x)],axis=-1)
        normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
        norm=raster(style+'-N',.5+.5*normal,'Non-Color')
        maps[style]=(norm,height,k,rough)
    names={
        'twill':['Ceramic textile','Neoprene','Marine blue'],
        'hide':['Indigo leather'],
        'metal':['Machined alloy','Anodized gold','Gunmetal','Zipper metal','Satin aluminium'],
        'flake':['Koi vermilion','Signal orange','Oxblood'],
        'carbon':['Carbon'],
        'silica':['Silica rubber','Tread'],
        'keratin':['Burnished silk','Solar silk','Amber silk','Honey','Chestnut','Copper','Marigold','Sunlit blonde','Champagne'],
        'portrait':['Complexion'],
        'pores':['Peach','Rose','Cheek'],
        'enamel':['Porcelain','Patrol teal'],
        'powder':['Blue basalt','Photographic paper']
    }
    stylemap={mat:key for key,mats in names.items() for mat in mats}
    def tile(name):
        return {'twill':.084,'hide':.106,'silica':.134,'carbon':.112,'pores':.047,'metal':.187,'flake':.166,'keratin':.131}.get(stylemap.get(name),.21)
    for m in bpy.data.materials:
        if not m.node_tree: continue
        bs=m.node_tree.nodes.get('Principled BSDF')
        if not bs: continue
        nt=m.node_tree
        style=stylemap.get(m.name,'lens')
        norm,height,k,rk=maps[style]
        def node(kind,x,y):
            val=nt.nodes.new(kind)
            val.location=(x,y)
            return val
        def image(im,y):
            tex=node('ShaderNodeTexImage',-965,y)
            tex.image=im
            return tex.outputs['Color']
        conv=node('ShaderNodeNormalMap',-530,-270)
        nt.links.new(image(norm,-328),conv.inputs['Color'])
        nt.links.new(conv.outputs['Normal'],bs.inputs['Normal'])
        if style=='lens': continue
        if style in ('pores','portrait'):
            bs.inputs['Subsurface Weight'].default_value=.077
            bs.inputs['Subsurface Scale'].default_value=.0021
        if style in ('twill','hide','keratin'):
            bs.inputs['Sheen Weight'].default_value=.061
        if style=='metal':
            bs.inputs['Anisotropic'].default_value=.29
        baseColor=np.array(bs.inputs['Base Color'].default_value[:3])
        light=np.clip(1.+k*height+k*.24*base,.41,1.69)
        if style=='keratin':
            light=np.clip(.863+.189*hair+.128*np.sin(2*v)+.056*brush,.26,1.61)
        if style=='flake':
            light+=points*.171
        rgb=(baseColor[None,None,:]*light[:,:,None])**(1/2.2)
        if np.max(baseColor)<.009:
            rgb+=.02
        if style=='portrait':
            uface=np.abs((x-.5)*.39)
            vface=1.32+y*.44
            def shade(a,b,w,h):
                return np.exp(-((uface-a)/w)**2-((vface-b)/h)**2)
            tint=np.ones((n,n,3),float)
            def pigment(mask,amount):
                tint[:]+=mask[:,:,None]*np.array(amount)
            pigment(shade(.088,1.474,.047,.025),(.032,-.111,-.09))
            pigment(shade(.063,1.509,.036,.012),(.003,-.06,-.058))
            pigment(shade(.059,1.537,.045,.014),(-.205,-.339,-.28))
            pigment(shade(.017,1.454,.023,.017),(.012,-.14,-.12))
            pigment(shade(.041,1.408,.012,.014),(-.023,-.089,-.062))
            pigment(shade(.01,1.39,.029,.011),(.076,.063,.061))
            pigment(shade(.042,1.479,.031,.015),(.055,.059,.06))
            pigment(shade(0,1.51,.011,.043),(.062,.077,.081))
            pigment(shade(.141,1.525,.046,.098),(-.16,-.24,-.22))
            pigment(shade(.011,1.604,.185,.025),(-.07,-.136,-.126))
            pigment((grit>2.07)*shade(.076,1.476,.051,.017),(-.114,-.205,-.174))
            rgb*=tint
        albedo=raster(m.name+'-C',rgb,'sRGB')
        nt.links.new(image(albedo,373),bs.inputs['Base Color'])
        roughness=bs.inputs['Roughness'].default_value
        metal=bs.inputs['Metallic'].default_value
        roughMap=np.clip(roughness+rk*(.56*height+.295*base),.06,.95)
        packedMap=np.stack([np.ones_like(x),roughMap,np.full_like(x,metal)],axis=-1)
        orm=raster(m.name+'-ORM',packedMap,'Non-Color')
        split=node('ShaderNodeSeparateColor',-499,41)
        nt.links.new(image(orm,27),split.inputs[0])
        nt.links.new(split.outputs[1],bs.inputs['Roughness'])
        nt.links.new(split.outputs[2],bs.inputs['Metallic'])
    return tile

def unwrap(obj,repeat):
    d=obj.data
    uv=d.uv_layers.new(name='Surface').data
    scale=1/repeat(d.materials[0].name)
    p=np.empty(len(d.vertices)*3,np.float32)
    d.vertices.foreach_get('co',p)
    p=p.reshape((-1,3))
    idx=np.empty(len(d.loops),np.int32)
    d.loops.foreach_get('vertex_index',idx)
    if obj.name=='Face':
        t=(p[idx]+np.array(obj.location))/(.797*.75)
        tex=np.column_stack([t[:,1]/.39+.5,(t[:,2]+.25)/.44])
    elif obj.get('guide') is not None:
        cols=obj['cols']
        row=idx//cols
        phi=idx%cols
        tex=np.column_stack([row/(len(d.vertices)//cols-1)*obj['cut'], obj['guide']*2+.125+phi*.75/cols])
    elif obj.get('tuft') is not None:
        cols=obj['tuft']
        tex=np.column_stack([idx//cols/(len(d.vertices)//cols-1),idx%cols/cols])
    else:
        norm=np.empty(3*len(d.polygons),np.float32)
        d.polygons.foreach_get('normal',norm)
        k=np.argmax(np.abs(norm.reshape((-1,3))),axis=1)
        size=np.empty(len(d.polygons),np.int32)
        d.polygons.foreach_get('loop_total',size)
        axes=np.repeat(k,size)
        t=p[idx]
        tex=np.column_stack([np.where(axes==0,t[:,1],t[:,0]),np.where(axes==2,t[:,1],t[:,2])])*scale+.5
    uv.foreach_set('uv',np.asarray(tex,dtype=np.float32).reshape(-1))
