import bpy as b
import bmesh
from math import sin, cos, pi, sqrt, copysign, radians, exp
from mathutils import Vector, Matrix
from pathlib import Path
import sys

base = Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
scene.unit_settings.system = 'METRIC'
Z = Vector((0,0,1))
X = Vector((1,0,0))
Y = Vector((0,1,0))
V = Vector
tau = pi*2
sides = (-1,1)

def pigment(name, code, metallic=0, roughness=.35, glow=0, glaze=0):
    m = b.data.materials.new(name)
    rgb = [int(code[i:i+2],16)/255 for i in (0,2,4)]
    c = tuple(((k+.055)/1.055)**2.4 if k>.04045 else k/12.92 for k in rgb)+(1,)
    m.diffuse_color = c
    p = m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = c
    p['Roughness'].default_value = roughness
    p['Metallic'].default_value = metallic
    p['Coat Weight'].default_value = glaze
    p['Coat Roughness'].default_value = .135
    if glow:
        p['Emission Color'].default_value = c
        p['Emission Strength'].default_value = glow
    return m

red = pigment('Koi vermilion','F12B18',.38,.247,0,.48)
bright = pigment('Signal orange','FF5C17',.14,.23,0,.6)
oxide = pigment('Oxblood','890D18',.34,.31)
ivory = pigment('Porcelain','F5F0DD',.08,.24,0,.32)
bone = pigment('Ceramic textile','DAD6C6',.014,.61)
rubber = pigment('Silica rubber','13151D',.04,.63)
rub = pigment('Tread','232530',.1,.54)
coal = pigment('Carbon','101723',.3,.26)
ink = pigment('Neoprene','111727',0,.54)
leather = pigment('Indigo leather','202232',.076,.415)
graphite = pigment('Gunmetal','344459',.65,.28)
alloy = pigment('Machined alloy','A2B1BE',.83,.21)
brass = pigment('Anodized gold','F5A635',.63,.24)
glass = pigment('Smoked canopy','102B3C',.48,.1,0,.7)
visor = pigment('Polar visor','071323',.7,.075,0,.85)
teal = pigment('Patrol teal','056373',.27,.32)
ice = pigment('Polar light','66F8FF',.05,.18,3.7)
lamp = pigment('Arc white','C6F8FF',.05,.17,8)
stop = pigment('Hot filament','FF0A08',.02,.2,8)
amber = pigment('Turn signal','FF5F08',0,.22,3.6)
warm = pigment('Core hot','FF8A42',0,.21,6)

groups = {}
def section(name, pivot=(0,0,0)):
    global collection, root, origin
    collection = b.data.collections.new(name)
    scene.collection.children.link(collection)
    root = b.data.objects.new(name, None)
    collection.objects.link(root)
    root.empty_display_type = 'PLAIN_AXES'
    root.empty_display_size = .11
    root.location = pivot
    origin = V(pivot)
    groups[name] = (root,collection)

def raw(name, verts, faces, mat, smooth=False, bevel=0, open_surface=False):
    data = b.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    if not open_surface:
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
    if smooth:
        for p in data.polygons:
            p.use_smooth = True
    data.materials.append(mat)
    obj = b.data.objects.new(name,data)
    collection.objects.link(obj)
    obj.parent = root
    obj.location = -origin
    if bevel:
        mod = obj.modifiers.new('Edge radius','BEVEL')
        mod.width = bevel
        mod.segments = 4
        mod.harden_normals = True
        mod.limit_method = 'ANGLE'
        obj.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    return obj

def joinrows(name, rows, m, closed=False, caps=True, smooth=True, bevel=0, reverse=False):
    n = len(rows[0])
    verts = sum(rows, [])
    faces = []
    for i in range(len(rows) if closed else len(rows)-1):
        a = n*i
        c = n*((i+1)%len(rows))
        for j in range(n):
            k = (j+1)%n
            faces.append((a+j,a+k,c+k,c+j))
    if not closed and caps:
        faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    if reverse:
        faces = [tuple(reversed(f)) for f in faces]
    return raw(name,verts,faces,m,smooth,bevel,not closed and not caps)

def powr(v,n):
    return copysign(abs(v)**n,v)

def frame(axis):
    w = V(axis).normalized()
    u = (Y if abs(w.y)<.93 else Z).cross(w).normalized()
    return u,w.cross(u).normalized(),w

def lathe(name, c, axis, profile, m, n=48, closed=False, smooth=True, bevel=0):
    u,v,w = frame(axis)
    rows = [[V(c)+w*z+(u*cos(t*tau/n)+v*sin(t*tau/n))*r for t in range(n)] for z,r in profile]
    return joinrows(name,rows,m,closed,True,smooth,bevel)

def tube(name,a,d,r,m,n=12,r2=None,bevel=0):
    axis = V(d)-V(a)
    return lathe(name,a,axis,[(0,r),(axis.length,r if r2 is None else r2)],m,n,False,False,bevel)

def torus(name,c,axis,r,s,m,n=48,k=8):
    return lathe(name,c,axis,[(s*cos(i*tau/k),r+s*sin(i*tau/k)) for i in range(k)],m,n,True)

def ellipse(name,c,r,m,angle=0,power=1,n=32,k=20,rot=None):
    rot = rot or Matrix.Rotation(angle,3,'Y')
    rows = []
    for j in range(k+1):
        t = (j/k-.5)*(pi-.001)
        rows.append([V(c)+rot @ V((r[0]*powr(cos(t)*cos(i*tau/n),power),r[1]*powr(cos(t)*sin(i*tau/n),power),r[2]*powr(sin(t),power))) for i in range(n)])
    return joinrows(name,rows,m)

def block(name,c,dims,m,bevel=.008,angle=0,rot=None):
    rot = rot or Matrix.Rotation(angle,3,'Y')
    rows = [[V(c)+rot @ V((x*dims[0]/2,y*dims[1]/2,z*dims[2]/2)) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in sides]
    return joinrows(name,rows,m,False,True,False,bevel)

def plate(name,points,y,d,m,bevel=.006):
    rows = [[(x,y+v*d/2,z) for x,z in points] for v in sides]
    return joinrows(name,rows,m,False,True,False,bevel)

def spline(points,k=4):
    pts = [V(v) for v in points]
    s = []
    for i in range(len(pts)-1):
        a,b0,c,d = pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        for j in range(k):
            t = j/k
            s.append(.5*((2*b0)+(c-a)*t+(2*a-5*b0+4*c-d)*t*t+(-a+3*b0-3*c+d)*t*t*t))
    return s+[pts[-1]]

def wire(name,path,r,m,n=7,k=3):
    points = spline(path,k)
    rows = []
    u = None
    for i,p in enumerate(points):
        w = (points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        if u is None:
            u = frame(w)[0]
        else:
            u = (u-u.dot(w)*w).normalized()
        v = w.cross(u)
        rows.append([p+r*(u*cos(a*tau/n)+v*sin(a*tau/n)) for a in range(n)])
    return joinrows(name,rows,m)

def loft(name,sections,m,power=.7,n=40,k=6,y=0):
    rows = []
    for x,z,width,height in spline(sections,k):
        rows.append([(x,y+width*powr(cos(i*tau/n),power),z+height*powr(sin(i*tau/n),power)) for i in range(n)])
    return joinrows(name,rows,m)

def limb(name,a,d,sections,m,power=.88,n=18):
    u,v,w = frame(V(d)-V(a))
    rows = []
    for t,r,s in spline(sections,2):
        c = V(a).lerp(V(d),t)
        rows.append([c+r*powr(cos(i*tau/n),power)*u+s*powr(sin(i*tau/n),power)*v for i in range(n)])
    return joinrows(name,rows,m)

def arc(name,x,z,y,r,width,depth,start,end,m,n=26):
    rows = []
    for i in range(n+1):
        t = radians(start+(end-start)*i/n)
        rows.append([(x+(r+a*depth)*cos(t),y+s*width,z+(r+a*depth)*sin(t)) for a,s in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]])
    return joinrows(name,rows,m,False,True,False,min(depth,width)*.24)

def sculta(file):
    verts=[]
    result={}
    current=file
    offset=0
    for line in (base/(file+'.obj')).read_text().splitlines():
        key,*args=line.split()
        if key=='o':
            offset+=len(verts)
            verts=[]
            current=args[0]
        if key=='v':
            verts.append(V(tuple(map(float,args))))
        if key=='f':
            result.setdefault(current,(verts,[]))[1].append(tuple(int(i)-1-offset for i in args))
    return result

racing=sculta('racing')
def shellwork(name,key,material,mapper,divisions=2,edge=0):
    vertices,faces=racing[key]
    obj=raw(name,[mapper(p.x,p.y,p.z) for p in vertices],faces,material,divisions>0,edge)
    if divisions:
        m=obj.modifiers.new('Smooth limit surface','SUBSURF')
        m.levels=divisions
        m.render_levels=divisions+1
    return obj

def mech(name,key,c,mat,side,angle=0,scale=1,edge=.001):
    o=V(c)
    def apply(x,y,z):
        return o+V((x*cos(angle)-y*sin(angle),side*z,x*sin(angle)+y*cos(angle)))*scale
    return shellwork(name,key,mat,apply,0,edge)


def wheel(x,r,w,back):
    section('RearRotor' if back else 'FrontRotor',(x,0,r))
    c = (x,0,r)
    profile = [(-1,.77),(-1,.85),(-.94,.92),(-.78,.967),(-.54,.99),(-.28,.998),(0,1),(.28,.998),(.54,.99),(.78,.967),(.94,.92),(1,.85),(1,.77),(.92,.72),(-.92,.72)]
    lathe('Rounded rain tyre',c,Y,[(a*w,h*r) for a,h in profile],rubber,72,True)
    lathe('Forged rim',c,Y,[(-w,.72*r),(-w,.778*r),(-w*.92,r*.797),(w*.92,r*.797),(w,r*.778),(w,.72*r)],graphite,64,True)
    lathe('Dark hub',c,Y,[(-w*.68,r*.68),(-w*.5,r*.752),(w*.5,r*.752),(w*.68,r*.68)],coal,64)
    lathe('Axle',c,Y,[(-w-.06,.092),(-w-.04,.129),(w+.04,.129),(w+.06,.092)],graphite,32)
    for sign in sides:
        def at(y):
            return (x,sign*y,r)
        y = sign*w
        torus('Rim bead',at(w),Y,r*.77,.012,red,64)
        torus('Running light',at(w+.001),Y,r*.719,.0068,ice if not back else amber,64)
        torus('Shoulder ridge',at(w+.001),Y,r*.877,.0035,rub,64,5)
        torus('Tread groove',at(w*.4),Y,r*.992,.0038,rub,64,5)
        for i in range(32):
            a = i*tau/32
            path = [(x+cos(a+b)*r*f,sign*w*o,r+sin(a+b)*r*f) for b,o,f in [(0,.92,.927),(.029,.72,.975),(.058,.55,.989),(.064,.49,.99)]]
            wire('Radial siping',path,.003,rub,6,2)
        for i in range(7):
            a = i*tau/7+.14
            pts = [(x+cos(a+b)*r*o,r+sin(a+b)*r*o) for b,o in [(-.14,.24),(-.12,.44),(.12,.755),(.28,.755),(.11,.27)]]
            plate('Turbine spoke',pts,sign*(w*.75),.048,alloy if not back else graphite,.007)
            arc('Rim stencil',x,r,sign*(w+.006),r*.826,.005,.014,i*360/7+3,i*360/7+16,ivory if i%3==0 else graphite,5)
        if back:
            lathe('Drive bowl',c,Y,[(sign*(w+.008),r*.635),(sign*(w+.031),r*.617),(sign*(w+.042),r*.43)],oxide,56)
            lathe('E-motor cover',c,Y,[(sign*(w+.03),r*.561),(sign*(w+.047),r*.545),(sign*(w+.067),r*.34)],red,56)
            torus('Concentric edge',at(w+.055),Y,.185,.005,bright)
        else:
            verts,faces=sculta('disc')['carrier']
            raw('Sculta vented rotor',[(x+v.x,sign*(w+.009+v.z),r+v.y) for v in verts],faces,alloy,False,.0008)
            torus('Rotor pinstripe',at(w+.017),Y,.162,.0025,brass,48,6)
        tube('Axle boss',at(w+.049 if back else w+.02),at(w+.076),.121,coal,32,bevel=.006)
        for a in range(6):
            q = V(at(w+.075))+V((sin(a*pi/3)*.097,0,cos(a*pi/3)*.097))
            tube('Hex socket',q,q+Y*sign*.005,.012,brass,6)

wheel(-1.01,.445,.181,True)
wheel(1.035,.41,.146,False)

section('Chassis')
loft('Monocoque',[(-.86,.575,.067,.044),(-.7,.57,.192,.117),(-.46,.49,.224,.226),(-.26,.477,.247,.296),(.31,.503,.261,.322),(.577,.577,.204,.187),(.78,.742,.094,.055)],coal,.53)
loft('Lower cowl',[(-.63,.333,.14,.028),(-.43,.259,.212,.092),(-.16,.218,.247,.095),(.288,.235,.266,.117),(.547,.397,.255,.123),(.62,.521,.179,.033)],red,.54)
loft('Saddle',[(-.86,.902,.102,.036),(-.72,.886,.206,.108),(-.55,.812,.221,.08),(-.31,.799,.174,.058),(-.073,.816,.16,.05),(.149,.878,.193,.025)],ink,.74)
shellwork('Fuel tank','tank',red,lambda x,y,z:(z,y,.825+x),3)
loft('Battery spine',[(-.18,.9,.031,.02),(.092,1.047,.072,.027),(.266,1.066,.09,.034),(.436,1.037,.073,.025),(.55,.983,.05,.014)],coal,.55)
tube('Filler cap',(.244,0,1.085),(.244,0,1.108),.063,alloy,24,bevel=.006)
tube('Cap lock',(.244,0,1.108),(.244,0,1.113),.039,graphite,16)
loft('Tail deck',[(-1.476,1.054,.135,.024),(-1.418,1.044,.222,.06),(-1.285,1.026,.27,.09),(-1.04,.996,.262,.104),(-.841,.949,.221,.103),(-.689,.88,.2,.079),(-.512,.765,.211,.043)],red,.56,32)
loft('Tail inset',[(-1.472,1.019,.162,.017),(-1.41,1.0,.235,.045),(-1.257,.964,.255,.043),(-.992,.926,.225,.025),(-.84,.881,.17,.013)],coal,.54)
loft('Aft spine',[(-1.466,1.066,.045,.027),(-1.38,1.088,.065,.028),(-1.18,1.09,.084,.031),(-.945,1.043,.079,.05),(-.788,.998,.05,.014)],oxide,.59)
for i in range(6):
    block('Thermal vents',(-1.32+i*.057,0,1.124-i*.005),(.033,.108,.012),graphite,.004,.103)
block('Light well',(-1.464,0,1.038),(.043,.421,.077),oxide,.019)
block('Brake bar',(-1.489,0,1.039),(.018,.391,.046),stop,.008)
block('Hot core',(-1.5,0,1.039),(.008,.323,.014),warm,.003)
block('Registration arm',(-1.347,0,.865),(.035,.14,.195),coal,.009,-.41)
block('Numberplate',(-1.403,0,.827),(.026,.233,.111),brass,.008,-.41)
block('Number strip',(-1.422,0,.839),(.012,.186,.032),coal,.004,-.41)
loft('Brow',[ (.46,.823,.152,.129),(.607,.9,.273,.176),(.796,.93,.317,.197),(1.015,.917,.312,.179),(1.253,.891,.261,.126),(1.412,.87,.202,.078),(1.483,.855,.143,.038)],red,.62,32)
loft('Windscreen seal',[(.478,1.088,.155,.059),(.64,1.103,.218,.083),(.806,1.086,.224,.085),(1.043,1.044,.199,.068),(1.244,.983,.118,.036),(1.311,.969,.07,.009)],coal,.77)
loft('Tinted windscreen',[(.455,1.176,.089,.008),(.508,1.192,.16,.026),(.646,1.16,.193,.059),(.804,1.12,.207,.069),(.983,1.082,.182,.057),(1.19,1.009,.123,.023),(1.25,.992,.07,.008)],glass,.83,30)
loft('LED sockets',[(1.257,.865,.217,.044),(1.379,.846,.218,.085),(1.461,.837,.182,.078),(1.488,.852,.118,.052)],coal,.57)
for s in sides:
    y = lambda v:s*v
    wire('Frame brace',[(-1.222,y(.119),.966),(-.862,y(.15),.83),(-.694,y(.171),.777),(-.386,y(.18),.602)],.037,graphite)
    plate('Hollow swingarm',[(-1.124,.405),(-1.087,.539),(-.535,.593),(-.324,.494),(-.433,.309),(-.943,.354)],y(.258),.067,coal,.021)
    plate('Swingarm reinforcement',[(-1.051,.492),(-.582,.562),(-.46,.51),(-.485,.433),(-.973,.399)],y(.297),.022,graphite,.011)
    tube('Pivot bearing',(-1.01,y(.27),.445),(-1.01,y(.328),.445),.085,alloy,28,bevel=.009)
    tube('Lock nut',(-1.01,y(.32),.445),(-1.01,y(.341),.445),.057,coal,8)
    tube('Drive core',(-1.01,y(.34),.445),(-1.01,y(.347),.445),.026,amber,12)
    wire('Cable loom',[(-.965,y(.31),.492),(-.772,y(.32),.528),(-.57,y(.312),.546),(-.436,y(.28),.68)],.009,bright)
    arc('Rear hugger',-1.01,.445,y(.087),.481,.192,.041,38,145,oxide)
    arc('Rear fender',-1.01,.445,y(.186),.475,.057,.056,43,146,red)
    arc('Edge tape',-1.01,.445,y(.218),.474,.007,.016,92,138,ivory)
    for i in range(3):
        block('Tail slot',(-1.32+i*.074,y(.264),1.028-i*.007),(.041,.018,.074),coal,.005,.36)
    wire('Brake blade',[(-1.468,y(.144),1.042),(-1.384,y(.246),1.058),(-1.197,y(.268),1.071),(-1.051,y(.259),1.055)],.012,stop)
    wire('Tail graphic',[(-1.39,y(.122),1.093),(-1.285,y(.142),1.107),(-1.094,y(.152),1.092),(-.862,y(.122),1.041)],.012,ivory)
    plate('Tail fin',[(-1.25,.994),(-.882,1.01),(-.552,.787),(-.675,.702),(-1.034,.888)],y(.231),.049,red,.018)
    plate('Tail racing band',[(-1.068,.998),(-.98,1),(-.857,.829),(-.951,.87)],y(.259),.005,ivory,.002)
    tube('Shock',(-.805,y(.211),.529),(-.572,y(.212),.788),.038,alloy)
    for i in range(7):
        torus('Spring',(-.757+.024*i,y(.21),.579+.027*i),(.9,0,1),.051,.013,brass,12,5)
    tube('Turbine cover',(-.163,y(.17),.461),(-.163,y(.286),.461),.216,graphite,36,bevel=.011)
    tube('Turbine insert',(-.163,y(.281),.461),(-.163,y(.302),.461),.168,coal,36,bevel=.007)
    for r,mat in [(.174,brass),(.139,graphite),(.061,alloy)]:
        torus('Outer lip',(-.163,y(.303),.461),Y,r,.008,mat,38,6)
    for i in range(12):
        a=i*tau/12
        q=V((-.163+cos(a)*.105,y(.307),.461+sin(a)*.105))
        block('Turbine vane',q,(.059,.008,.019),graphite,.004,-a+.26)
    plate('Side fairing',[(.022,.243),(.235,.233),(.516,.397),(.708,.734),(.623,.968),(.303,.973),(.133,.818),(.217,.622)],y(.263),.094,red,.029)
    plate('Cooling inlet',[(.11,.318),(.308,.418),(.535,.718),(.328,.679)],y(.315),.014,coal,.007)
    plate('Fairing stripe',[(.232,.442),(.335,.459),(.56,.733),(.511,.733)],y(.324),.01,ivory,.003)
    for i in range(3):
        block('Intake louvre',(.236+i*.055,y(.326),.474+.077*i),(.093,.017,.018),graphite,.004,-.26)
    plate('Chin',[(.42,.894),(.772,1.053),(1.076,.946),(.997,.82),(.681,.63),(.582,.675)],y(.278),.074,red,.028)
    for x,z,w,h in [(.24,.849,.072,.019),(.24,.743,.072,.019),(.205,.796,.019,.104),(.275,.796,.019,.104),(.35,.849,.085,.019),(.384,.795,.02,.116)]:
        block('Fairing 07',(x+.26*(z-.79),y(.314),z),(w,.007,h),ivory,.0015,0 if w>h else .24)
    block('Sponsor decal',(.292,y(.315),.88),(.157,.007,.01),ivory,.002)
    for i in range(3):
        v=.797-.038*i
        plate('Winged mark',[(.578+.027*i,v+.044),(.618+.013*i,v+.006),(.824-.047*i,v+.048),(.659+.007*i,v+.043)],s*.339,.003,ivory if i<2 else bright,.0007)
    plate('Shoulder cutout',[(.487,.88),(.674,.958),(.946,.899),(.66,.804)],y(.317),.021,oxide,.009)
    wire('Graphic slash',[(.637,y(.291),1.009),(.793,y(.317),.968),(.998,y(.311),.943),(1.226,y(.273),.916),(1.36,y(.226),.889)],.014,ivory)
    tube('Shock strut',(.788,y(.187),.869),(1.035,y(.187),.41),.056,brass,16)
    tube('Fork slider',(.943,y(.192),.595),(1.053,y(.192),.386),.069,graphite,16)
    plate('Blade fork',[(.716,.836),(.83,.886),(1.116,.494),(1.096,.363),(.993,.324),(.864,.457)],y(.223),.066,red,.021)
    plate('Blade flash',[(.826,.756),(.98,.558),(.961,.525),(.84,.661)],y(.258),.009,ivory,.003)
    tube('Axle cap',(1.035,y(.232),.41),(1.035,y(.28),.41),.058,coal,20,bevel=.005)
    tube('Axle screw',(1.035,y(.28),.41),(1.035,y(.289),.41),.031,alloy,6)
    block('Calliper',(.872,y(.163),.333),(.098,.071,.168),brass,.022,.44)
    arc('Front mudguard',1.035,.41,y(.081),.453,.176,.042,15,160,red)
    arc('Front lip',1.035,.41,y(.166),.449,.042,.056,20,121,red)
    arc('Reflector strip',1.035,.41,y(.191),.453,.012,.021,29,54,amber,10)
    wire('Headlight',[(1.493,y(.009),.859),(1.492,y(.124),.86),(1.445,y(.176),.863),(1.36,y(.213),.878)],.022,lamp)
    wire('Lower headlight',[(1.47,y(.045),.808),(1.457,y(.135),.812),(1.401,y(.188),.821)],.009,ice)
    wire('Side grille',[(1.01,y(.301),.887),(1.177,y(.282),.868),(1.347,y(.224),.861)],.013,coal)
    block('Indicator',(1.205,y(.274),.86),(.099,.018,.024),amber,.006,.08)
    tube('Handlebar rise',(.525,y(.145),.94),(.532,y(.27),1.061),.033,alloy)
    tube('Bar',(.532,y(.239),1.061),(.42,y(.458),1.029),.023,coal)
    tube('Bar end',(.436,y(.431),1.034),(.417,y(.466),1.028),.028,brass)
    wire('Lever',[(.537,y(.283),1.041),(.557,y(.357),1.038),(.493,y(.449),1.021)],.009,alloy)
    wire('Data cable',[(.514,y(.26),1.057),(.535,y(.273),.996),(.569,y(.24),.958),(.617,y(.217),.834)],.008,coal)
    wire('Mirror stem',[(.683,y(.25),1.025),(.741,y(.357),1.09),(.736,y(.425),1.123)],.014,graphite)
    ellipse('Mirror cap',(.715,y(.427),1.136),(.047,.089,.049),coal,-.26,.74,16,8)
    ellipse('Mirror',(.683,y(.43),1.145),(.017,.07,.037),alloy,-.26,.74,16,8)
    tube('Footpeg',(-.436,y(.24),.336),(-.436,y(.41),.336),.034,alloy)
    wire('Sill cable',[(-.655,y(.265),.351),(-.455,y(.287),.254),(-.18,y(.272),.209),(.146,y(.253),.207)],.015,brass)
    block('Sill lamp',(-.103,y(.247),.169),(.524,.034,.014),ice,.004)
    for i in range(4):
        block('Vents',(-.59+i*.046,y(.257),.62+i*.012),(.022,.026,.115),oxide,.005,-.4)
    for x,z in [(.469,.825),(.6,.756),(.216,.352),(-.746,.828),(-.789,.49)]:
        tube('Titanium bolt',(x,y(.293 if x>0 else .253),z),(x,y(.324 if x>0 else .267),z),.011,alloy,8)
block('Dash',(.511,0,1.125),(.044,.254,.113),coal,.014,-.38)
block('LCD',(.49,0,1.136),(.009,.206,.074),teal,.004,-.38)
for i in range(6):
    block('Tachometer',(.481,-.078+i*.03,1.137),(.008,.018,.043),ice if i<4 else amber,.003,-.38)

for s in sides:
    mech('Delta frame','frame',(0,s*.224,0),graphite,s,0,1,.006)
    mech('Plenum edge','duct',(0,s*.323,0),oxide,s,0,1,.004)
    mech('Ram air vent','vent',(.69,s*.34,.892),graphite,s,.045,.829)
    mech('Torque insert','axle',(-1.01,s*.355,.445),alloy,s)
    mech('Fork adjuster','axle',(1.035,s*.298,.41),brass,s)
    mech('Side blade','blade',(0,s*.317,0),red,s,.012,1,.005)
    mech('Hub flange','endcap',(-1.01,s*.338,.445),graphite,s)
    for i in range(5):
        mech('Cooling ribs','fins',(-.511+i*.027,s*.257,.663),graphite,s,.336,.465)
    for a in range(9):
        q=V((-.163+.156*cos(a*tau/9),s*.311,.461+.156*sin(a*tau/9)))
        tube('Motor fastener',q,q+Y*s*.012,.009,alloy,8)
    wire('Fairing lip',[(.487,s*.33,.936),(.661,s*.333,1.014),(.934,s*.327,.992),(1.211,s*.327,.934)],.0062,ivory)
    wire('Side gasket',[(.507,s*.331,.901),(.723,s*.33,.847),(.966,s*.329,.855),(1.212,s*.328,.895)],.0067,oxide)
    wire('Return hose',[(.992,s*.199,.399),(.888,s*.236,.416),(.745,s*.23,.514),(.746,s*.246,.692),(.856,s*.187,.807)],.011,coal,10,5)
    wire('Anodized braid',[(.987,s*.213,.427),(.893,s*.245,.452),(.791,s*.247,.525),(.794,s*.24,.683),(.879,s*.196,.802)],.005,bright,10,6)
    wire('Belly accent',[(-.568,s*.239,.3),(-.34,s*.258,.227),(-.046,s*.267,.206),(.226,s*.289,.244)],.009,ivory)
    wire('Rear tyre stay',[(-1.271,s*.199,.838),(-1.121,s*.243,.737),(-.994,s*.226,.498)],.016,graphite,10,5)
    wire('Deck seam',[(-1.425,s*.196,1.089),(-1.296,s*.235,1.089),(-1.105,s*.231,1.065),(-.861,s*.187,1.028)],.005,oxide,9,4)
    for j in range(7):
        block('Registration tick',(.888+j*.028,s*.332,.916-j*.001),(.013,.006,.032 if j<4 else .022),ivory if j<4 else bright,.0015,.43)
    for i in range(3):
        block('Intake mesh',(.358+i*.039,s*.327,.598+i*.033),(.076,.012,.012),alloy,.003,.251)
    for x,z in [(.532,.936),(.961,.968),(1.137,.915),(.212,.377),(.379,.656)]:
        tube('Panel socket',(x,s*.328,z),(x,s*.335,z),.009,coal,16)
        tube('Screw',(x,s*.333,z),(x,s*.337,z),.005,alloy,6)
    for i in range(3):
        torus('Line isolator',(.812,s*.209,.835-i*.045),(-.5,0,.925),.065,.0055,graphite,32,7)
    for i in range(4):
        q=V((-.578+i*.035,s*.276,.277+i*.003))
        tube('Rear heat pipe',q,q+V((-.153,s*.013,.029)),.021,graphite,16,.017)

section('Rider',(-.43,0,.925))
skin=pigment('Peach','F8B993',.0,.62)
zipper=pigment('Zipper metal','A69178',.73,.35)
trim=pigment('Marine blue','09394C',.05,.48)
seat=V((-.471,0,.943))
spine=V((.637,0,.502)).normalized()
ventral=V((spine.z,0,-spine.x))
def torso(x,y,z):
    ripple=exp(-((z-.343)/.052)**2)*.009*sin(z*94+y*15)
    return seat+spine*z+ventral*(x+ripple)+Y*y
def torsoPlain(x,y,z):
    return seat+spine*z+ventral*x+Y*y
shellwork('Cut leather jacket','jacket',bone,torso,3)
shellwork('Midriff','midriff',skin,torsoPlain,3)
shellwork('Braided waistband','belt',coal,torsoPlain,2)
shellwork('Binding','jacketHem',ink,torsoPlain,2)
shellwork('Collar stand','collar',ink,torsoPlain,2)
ellipse('High rise trousers',(-.449,0,.947),(.212,.21,.149),leather,.248,.824,40,22)
ellipse('Neck',(.174,0,1.478),(.098,.093,.167),skin,.27,.93,30,18)
def torsoSeam(name,coords,d,m):
    wire(name,[torso(*p) for p in coords],d,m,9,4)
for s in sides:
    torsoSeam('Contour piping',[(-.045,s*.137,.253),(-.057,s*.129,.34),(-.071,s*.156,.448),(-.087,s*.178,.551),(-.098,s*.176,.686)],.0072,trim)
    torsoSeam('Side stripe',[(.008,s*.147,.261),(.02,s*.144,.336),(.034,s*.168,.442),(.046,s*.188,.529),(.055,s*.204,.642)],.0145,red)
    torsoSeam('Piping',[(.044,s*.143,.275),(.058,s*.138,.341),(.058,s*.164,.452),(.081,s*.181,.527),(.082,s*.201,.637)],.0034,ink)
    torsoSeam('Harness',[(-.075,s*.106,.289),(-.092,s*.1,.431),(-.128,s*.116,.561),(-.125,s*.137,.696),(-.074,s*.161,.73),(.031,s*.185,.713),(.127,s*.118,.652),(.186,s*.095,.569),(.195,s*.09,.476),(.11,s*.093,.381)],.019,ink)
    torsoSeam('Collar tab',[(.119,s*.007,.78),(.104,s*.078,.788),(.026,s*.129,.804),(-.062,s*.122,.817),(-.119,s*.076,.821),(-.131,0,.826)],.012,red)
    for i in range(3):
        f=.302+i*.021
        torsoSeam('Hem crease',[(-.099,s*.084,f),(-.064,s*.121,f+.008),(.009,s*.146,f-.003),(.075,s*.121,f+.008)],.004,ivory)
    block('Belt closure',torsoPlain(.015,s*.186,.119),(.058,.029,.04),graphite,.006,.45)
torsoSeam('Coat zip',[(.122,0,.244),(.136,0,.34),(.156,0,.393),(.195,0,.463),(.213,0,.532),(.192,0,.582),(.151,0,.647),(.129,0,.732)],.009,ink)
torsoSeam('Zip teeth',[(.131,0,.244),(.143,0,.34),(.163,0,.393),(.204,0,.463),(.221,0,.532),(.2,0,.582),(.16,0,.647),(.137,0,.732)],.0037,zipper)
def suitPanel(name,key,a,b0,m,span,fold=0):
    u,v,w=frame(V(b0)-V(a))
    axis=V(b0)-V(a)
    def pose(x,y,z):
        t=z/span
        wrinkle=1+fold*(exp(-((t-.79)/.17)**2)+.56*exp(-((t-.15)/.16)**2))*sin(48*t+18*y)
        return V(a)+axis*t+(u*x+v*y)*wrinkle
    return shellwork(name,key,m,pose,2)
for s in sides:
    hip=(-.468,s*.133,.967)
    knee=(-.017,s*.306,.686)
    ankle=(-.463,s*.328,.444)
    shoulder=(.049,s*.19,1.381)
    elbow=(-.011,s*.354,1.127)
    wrist=(.406,s*.382,1.071)
    suitPanel('Leather trousers','thigh',hip,knee,leather,.539,.095)
    suitPanel('Calf','shin',knee,ankle,ink,.53,.108)
    wire('Racing seam',[(-.563,s*.245,1.021),(-.463,s*.294,1.013),(-.331,s*.331,.924),(-.208,s*.362,.826),(-.065,s*.39,.724)],.008,ivory)
    wire('Blue seam',[(-.56,s*.244,1.042),(-.46,s*.293,1.038),(-.334,s*.334,.946),(-.208,s*.366,.848),(-.068,s*.395,.744)],.011,teal)
    for i in range(5):
        limb('Knee bellows',hip,knee,[(.682+i*.028,.109-i*.002,.108-i*.002),(.693+i*.028,.109-i*.002,.112-i*.002)],ink,.86)
    ellipse('Knee armour',(-.003,s*.348,.692),(.112,.079,.116),ink,-.386,.75,28,18)
    ellipse('Ceramic slider',(.021,s*.408,.684),(.083,.032,.074),bone,-.351,.742,24,16)
    for i in range(3):
        block('Slider stripe',(.008+i*.016,s*.44,.685+i*.004),(.008,.008,.035),red,.002,-.278)
    limb('Riding boot',ankle,knee,[(-.083,.067,.069),(.11,.078,.092),(.34,.084,.102),(.568,.098,.121),(.651,.092,.104)],graphite,.793,28)
    limb('Shin armour',ankle,knee,[(.347,.091,.106),(.392,.094,.114),(.506,.106,.125),(.555,.104,.115)],ivory,.761,28)
    for i in range(4):
        limb('Ankle ribs',ankle,knee,[(.193+i*.033,.087,.106),(.213+i*.033,.087,.107)],ink,.713)
    ellipse('Boot heel',ankle,(.106,.081,.104),ink,-.102,.74,22,12)
    ellipse('Toe',(-.368,s*.344,.391),(.183,.088,.066),leather,.238,.667,28,14)
    block('Tread',(-.372,s*.347,.339),(.344,.166,.039),coal,.017,.222)
    block('Heel patch',(-.563,s*.333,.439),(.023,.113,.032),red,.005,.249)
    mech('Boot axle','axle',(-.456,s*.416,.445),alloy,s)
    wire('Toe seam',[(-.453,s*.427,.403),(-.354,s*.43,.379),(-.275,s*.428,.352),(-.213,s*.401,.334)],.006,trim)
    for j in range(2):
        block('Boot clasp',(-.371+j*.051,s*.435,.48+j*.029),(.035,.014,.071),graphite,.004,.45)
    suitPanel('Tailored upper sleeve','upperArm',shoulder,elbow,bone,.306,.125)
    limb('Shoulder cap',shoulder,elbow,[(-.221,.043,.051),(-.165,.069,.085),(-.046,.094,.11),(.117,.1,.114),(.218,.105,.108),(.276,.098,.105)],bone,.94,32)
    for h in range(4):
        t=.742+h*.047
        limb('Elbow gathers',shoulder,elbow,[(t,.073,.081),(t+.017,.08,.085),(t+.045,.076,.079)],leather,.95,20)
    limb('Racing sleeve',shoulder,elbow,[(.285,.103,.107),(.349,.103,.106),(.446,.094,.102)],red)
    limb('Bicep seam',shoulder,elbow,[(.446,.094,.102),(.486,.092,.101)],ink)
    ellipse('Soft elbow',elbow,(.081,.076,.074),leather,.114,.833,28,18)
    suitPanel('Sleeve','forearm',elbow,wrist,bone,.343,.14)
    limb('Wrist',elbow,wrist,[(.645,.071,.068),(.804,.066,.063),(.924,.063,.062),(1.107,.063,.064)],ink,.729,24)
    limb('Wrist binding',elbow,wrist,[(.771,.072,.068),(.827,.071,.068)],red)
    for i in range(3):
        limb('Cuff stripe',elbow,wrist,[(.436+i*.044,.078,.081),(.46+i*.044,.077,.081)],teal)
    ellipse('Leather palm',(.431,s*.375,1.071),(.073,.063,.043),leather,.117,.777,32,18)
    ellipse('Wrist guard',(.396,s*.421,1.086),(.048,.024,.027),ink,.16,.781,28,14)
    wire('Glove piping',[(.353,s*.429,1.087),(.384,s*.441,1.095),(.41,s*.445,1.091),(.435,s*.439,1.068)],.004,bright,9,3)
    for i in range(4):
        y=.418-.028*i
        x=.449+.014*i
        z=1.03+.004*i
        w=.0135+i*.00067
        p=[(x-.044,s*y,z+.052,.012),(x-.003,s*y,z+.067,w*1.29),(x+.036,s*(y+.002),z+.056,w*1.2),(x+.056,s*(y+.003),z+.021,w),(x+.046,s*y,z-.016,w*.94),(x+.028,s*(y-.002),z-.025,w*.96),(x+.018,s*(y-.003),z-.024,w*.45)]
        lockFinger=[]
        path=spline(p,4)
        for j,q in enumerate(path):
            h=min(j+1,len(path)-1)
            u,v,w0=frame(V(path[h][:3])-V(path[max(j-1,0)][:3]))
            lockFinger.append([V(q[:3])+(u*cos(tau*k/12)*1.13+v*sin(tau*k/12)*.867)*q.w for k in range(12)])
        joinrows('Articulated finger',lockFinger,ink)
        ellipse('Knuckle armour',(x+.004,s*y,z+.088),(.021,.0128,.011),graphite,.087,.872,18,12)
        ellipse('Finger armour',(x+.046,s*(y+.001),z+.061),(.019,.011,.008),graphite,.85,.871,18,12)
        wire('Finger seam',[(x+.014,s*(y-.01),z+.093),(x+.017,s*y,z+.095),(x+.013,s*(y+.01),z+.093)],.00145,trim,6,3)
    wire('Thumb',[(.401,s*.343,1.074),(.416,s*.323,1.041),(.443,s*.315,1.021),(.475,s*.316,1.01),(.487,s*.314,1.017)],.019,ink,14,4)
    tube('Sleeve badge',(.05,s*.292,1.335),(.05,s*.323,1.335),.049,ink,40,bevel=.003)
    torus('Sleeve badge rim',(.05,s*.323,1.335),Y,.046,.0027,brass,40)
    tube('Sleeve sun',(.059,s*.323,1.347),(.059,s*.325,1.347),.016,bright,32)
    for i in range(3):
        z=1.339-.011*i
        plate('Wing',[(.012+.008*i,z+.015),(.051,z-.009),(.084-.006*i,z+.009),(.049,z+.002)],s*.327,.002,ivory,.00045)
backCenter=V((-.267,0,1.263))
backRot=Matrix.Rotation(-.691,3,'Y')
def pad(name,c,d,m,rad):
    block(name,backCenter+backRot@V(c)*.795,V(d)*.795,m,rad,rot=backRot)
pad('Hydration pack',(0,0,0),(.457,.301,.109),ink,.031)
pad('Piping',(.005,0,.045),(.431,.282,.059),trim,.025)
pad('Number panel',(.006,0,.059),(.427,.264,.045),ivory,.02)
pad('Spine stripe',(-.134,0,.083),(.05,.24,.008),red,.003)
pad('ID stripe',(-.088,0,.083),(.012,.24,.008),ink,.003)
for x,y,dx,dy in [(.124,.06,.031,.084),(-.019,.06,.031,.084),(.054,.103,.144,.024),(.054,.017,.144,.024),(.124,-.066,.031,.086),(.054,-.103,.151,.026)]:
    pad('07', (x,y,.084),(dx,dy,.009),ink,.003)
pad('Reflective tab',(-.179,0,.082),(.014,.133,.009),ice,.004)

section('Helmet',(.299,0,1.57))
blush=pigment('Cheek','EF7970',.0,.68)
brow=pigment('Lash','341828',.0,.43)
mouth=pigment('Rose','AA3744',.0,.51)
eyes=pigment('Lagoon','096477',.17,.2)
auburn=pigment('Chestnut','7F2D24',.06,.42)
copper=pigment('Copper','B4512D',.03,.548)
honey=pigment('Honey','E07741',.025,.49)
gold=pigment('Marigold','FFAB59',.022,.455)
straw=pigment('Sunlit blonde','FFDB8A',.055,.45)
butter=pigment('Champagne','FFF2C0',.05,.34)
def lock(name,path,m,n=12,ratio=.7):
    pts=spline(path,4)
    rings=[]
    for i,p in enumerate(pts):
        w=(V(pts[min(i+1,len(pts)-1)][:3])-V(pts[max(0,i-1)][:3])).normalized()
        u=Y if abs(w.y)<.9 else X
        v=w.cross(u).normalized()
        u=v.cross(w)
        rings.append([V(p[:3])+u*(cos(tau*j/n)*p.w)+v*(sin(tau*j/n)*p.w*ratio) for j in range(n)])
    obj=joinrows(name,rings,m)
    if name in ('Temple strand','Jaw strand'):
        obj['guide']=len(guideCurves)
        obj['cols']=n
        obj['cut']=1.
        guideCurves.append([[round(v.x*.75,6),round((v.z+.17)*.75,6),round(-v.y*.75,6)] for v in pts])
    else:
        obj['tuft']=n
    return obj
faceProfiles=spline([(1.332,.447,.026,.019),(1.352,.412,.084,.057),(1.383,.383,.142,.094),(1.42,.371,.164,.121),(1.459,.365,.17,.148),(1.493,.366,.177,.162),(1.527,.36,.18,.16),(1.563,.354,.187,.156),(1.62,.342,.193,.156),(1.661,.336,.179,.155),(1.713,.317,.15,.128),(1.752,.31,.081,.064)],10)
def frontSurface(z,y):
    i=next((i for i,p in enumerate(faceProfiles) if p.x>=z),len(faceProfiles)-1)
    p=faceProfiles[max(0,i-1)]
    q=faceProfiles[i]
    t=(z-p.x)/max(1e-6,q.x-p.x)
    _,c,rx,ry=p.lerp(q,t)
    return faceShape(c,rx,ry,z,y)
def faceShape(c,rx,ry,z,y):
    k=sqrt(max(0,1-(y/ry)**2))
    x=c+rx*k
    def g(s,h,sy,sz):
        return exp(-((abs(y)-s)/sy)**2-((z-h)/sz)**2)
    x+=.023*g(0,1.458,.019,.017)+.013*g(0,1.491,.015,.047)+.007*g(.017,1.452,.011,.009)
    x-=.007*g(.063,1.523,.049,.029)
    x+=.005*g(.057,1.565,.054,.014)+.007*g(.083,1.483,.052,.032)
    x+=.005*g(0,1.407,.045,.023)+.004*g(.021,1.413,.024,.008)
    x-=.005*g(.036,1.404,.009,.012)+.007*g(0,1.379,.038,.009)
    return x
rings=[]
for z,mid,dx,dy in faceProfiles:
    row=[]
    for i in range(144):
        a=pi*(i/72-1)
        t=(.43+.57*(a/pi)**2)*a
        y=dy*sin(t)
        x=faceShape(mid,dx,dy,z,y) if cos(t)>=0 else mid+dx*cos(t)
        row.append((x,y,z))
    rings.append(row)
complexion=pigment('Complexion','FAC39D',0,.56)
joinrows('Face',rings,complexion)
def features(s,y,z,h=0):
    return (frontSurface(z,y)+h,s*y,z)
def tapered(name,path,m,aspect=1):
    pts=spline(path,3)
    rows=[]
    for i,v in enumerate(pts):
        a=V(pts[max(0,i-1)][:3])
        d=V(pts[min(i+1,len(pts)-1)][:3])
        u,vv,w=frame(d-a)
        rows.append([V(v[:3])+v.w*(u*cos(tau*k/8)+vv*sin(tau*k/8)*aspect) for k in range(8)])
    joinrows(name,rows,m)
lip=pigment('Rosewood','A64446',0,.44)
def lipPosition(a,top,t):
    y=a*.037
    z=1.404+.006*a*a
    bow=(.0048+.0021*exp(-((abs(a)-.307)/.207)**2)) if top else -.0074
    z+=t*bow*(1-a*a)
    return features(1,y,z,.001+.0048*sin(pi*(t+.2)*.8)*(1-a*a))
for top in [True,False]:
    rows=[]
    for i in range(35):
        a=i/17-1
        rows.append([lipPosition(a,top,k/6) for k in range(7)]+[features(1,.041*a,1.405,-.004)])
    joinrows('Vermilion border',rows,lip if top else blush)
tapered('Soft smile',[(*lipPosition(a,1,.013),.00049+.0012*(1-a*a)) for a in [-1,-.6,-.21,0,.24,.6,1]],brow)
whiteEye=pigment('Rice paper','FFF5DC',0,.48)
catchlight=pigment('Starlight','FFFDEC',0,.26,.33)
tapered('Lower glint',[(*lipPosition(a,False,.46),r) for a,r in [(-.36,.0002),(-.19,.00148),(-.016,.00026)]],catchlight)
for s in sides:
    def eyeShape(a,t):
        y=.061+.041*a
        z=1.521+.0066*a+(.0188 if t>=0 else .0126)*t*(1-a*a)
        return features(s,y,z,.0009+.0049*(1-a*a)*(1-t*t))
    rows=[]
    for i in range(28):
        a=i/13.5-1
        rows.append([eyeShape(a,-1+j/6) for j in range(13)]+[features(s,.061+a*.041,1.522,-.009)])
    joinrows('Sclera',rows,whiteEye)
    rot=Matrix.Rotation(s*.427,3,'Z')
    eye=V(eyeShape(-.069,.115))
    for name,dx,dy,dz,m in [('Limbus',.0003,.0158,.0156,brow),('Iris',.0017,.0146,.0144,eyes),('Pupil',.003,.0075,.0099,brow)]:
        ellipse(name,eye+rot@V((dx,0,0)),(.0027,dy,dz),m,0,1,32,14,rot)
    ellipse('Eye light',eye+rot@V((.0063,-.0058,.0065)),(.0017,.0038,.0037),catchlight,0,1,16,10,rot)
    ellipse('Eye light',eye+rot@V((.0051,.0066,-.0071)),(.001,.0016,.0017),catchlight,0,1,14,8,rot)
    tapered('Lashes',[(*eyeShape(a,1),r) for a,r in [(-1,.00054),(-.59,.0019),(0,.00305),(.55,.0039),(.89,.0036),(1.04,.0023)]]+[(*features(s,.114,1.54,.002),.00029)],brow)
    for i in range(4):
        point=V(eyeShape(.47+i*.121,1))
        tapered('Lash',[(*point,.0009),(*(point+V((.0015,.003*s,.002))),.00074),(*(point+V((.002,.008*s,.006+i*.00072))),.00015)],brow)
    tapered('Eye fold',[(*features(s,.061+.04*a,1.539+.0068*a+.009*(1-a*a),.001),.00088-.00055*a*a) for a in [-1,-.5,0,.5,1]],lip)
    tapered('Lower lid',[(*eyeShape(a,-1),.00095) for a in [-.69,-.42,.15,.62,.94]],mouth)
    tapered('Eyebrow',[(*features(s,y,z,.002),r) for y,z,r in [(.021,1.555,.0011),(.034,1.559,.0038),(.056,1.565,.0046),(.079,1.571,.0036),(.092,1.569,.0027),(.111,1.561,.0005)]],brow)
    tapered('Nostril',[(*features(s,y,z,.001),r) for y,z,r in [(.007,1.446,.0005),(.012,1.447,.00145),(.016,1.447,.00145),(.019,1.449,.00037)]],mouth)
    for j in range(3):
        a=.079+.006*j
        tapered('Blush ink',[(*features(s,a+u,1.475+2.1*u,.001),r) for u,r in [(-.002,.00011),(0,.00072),(.002,.0001)]],blush)
    lock('Face frame',[(.37,s*.13,1.686,.059),(.424,s*.145,1.62,.058),(.457,s*.145,1.536,.044),(.441,s*.153,1.451,.03),(.359,s*.16,1.348,.0005)],copper,14,.89)
    lock('Temple curl',[(.374,s*.16,1.675,.036),(.438,s*.171,1.602,.034),(.456,s*.17,1.527,.021),(.436,s*.186,1.459,.017),(.398,s*.204,1.438,.002)],honey,12,.89)
    lock('Hairline',[(.482,s*.031,1.713,.06),(.516,s*.075,1.652,.054),(.511,s*.107,1.611,.033),(.482,s*.142,1.54,.0003)],honey)
lock('Fringe',[(.476,.068,1.694,.071),(.537,.033,1.65,.054),(.549,-.025,1.622,.029),(.535,-.061,1.578,.0004)],gold)
def headShell(name,offset,m):
    rows=[]
    for z,x,rx,ry,limit in [(1.369,.306,.187,.168,1.24),(1.393,.292,.216,.195,1.267),(1.469,.287,.238,.222,1.225),(1.553,.288,.245,.229,1.227),(1.614,.292,.242,.233,1.089),(1.671,.307,.234,.224,.83),(1.696,.31,.237,.22,.005),(1.74,.308,.213,.193,.001),(1.786,.291,.157,.147,.001),(1.818,.279,.084,.083,.001),(1.827,.274,.006,.006,.001)]:
        u=rx+offset
        v=ry+offset
        outer=[(x+u*cos(t),v*sin(t),z) for t in [limit+(tau-2*limit)*i/40 for i in range(41)]]
        inner=[(x+(u-.023)*cos(t),(v-.023)*sin(t),z-.003) for t in [limit+(tau-2*limit)*i/40 for i in reversed(range(41))]]
        rows.append(outer+inner)
    obj=joinrows(name,rows,m)
    sub=obj.modifiers.new('Shell surface','SUBSURF')
    sub.levels=2
    return obj
headShell('Padded lining',-.014,ink)
headShell('Pearl jet helmet',0,ivory)
ellipse('Crown',(.274,0,1.78),(.149,.139,.044),ivory,0,1,48,20)
wire('Helmet skirt',[(.359,-.171,1.37),(.267,-.194,1.375),(.148,-.14,1.378),(.102,0,1.38),(.148,.14,1.378),(.267,.194,1.375),(.359,.171,1.37)],.022,coal)
for s in sides:
    wire('Socket frame',[(.354,s*.172,1.388),(.365,s*.203,1.424),(.375,s*.224,1.552),(.406,s*.199,1.633),(.464,s*.146,1.671)],.013,coal)
    wire('Rim enamel',[(.32,s*.186,1.39),(.344,s*.21,1.441),(.355,s*.225,1.533)],.01,red)
    wire('Helmet graphic',[(.066,s*.078,1.53),(.121,s*.175,1.524),(.212,s*.216,1.509),(.276,s*.23,1.495)],.021,red,9,4)
    wire('Shell ridge',[(.089,s*.071,1.694),(.144,s*.066,1.751),(.25,s*.064,1.815),(.349,s*.061,1.8),(.438,s*.053,1.759)],.009,red,8,4)
    wire('Vent',[(.171,s*.135,1.729),(.232,s*.141,1.776),(.327,s*.137,1.773),(.384,s*.14,1.736)],.008,coal)
    for rr,yy,m in [(.094,.234,coal),(.078,.245,graphite),(.064,.25,ivory),(.042,.257,coal),(.026,.259,teal)]:
        tube('Intercom',(.287,s*(yy-.023),1.539),(.287,s*yy,1.539),rr,m,28,bevel=.004)
    block('Audio link',(.289,s*.262,1.54),(.034,.005,.009),ice,.002)
    wire('Ratchet arm',[(.304,s*.224,1.558),(.368,s*.226,1.647),(.432,s*.193,1.681)],.023,coal)
    block('Liner vent',(.086,s*.093,1.463),(.039,.068,.032),coal,.006,.24)
wire('Helmet piping',[(.067,0,1.653),(.134,0,1.775),(.277,0,1.816),(.404,0,1.779),(.5,0,1.738)],.021,red,9,5)
rows=[]
for i in range(37):
    t=(i/36-.5)*2.98
    rows.append([(.361+dx*cos(t),dy*sin(t),z-.035*abs(sin(t))**3) for dx,dy,z in [(.191,.226,1.654),(.224,.232,1.664),(.213,.23,1.713),(.167,.21,1.757),(.143,.201,1.747),(.163,.219,1.675)]])
joinrows('Raised visor',rows,visor)
wire('Shield edge',[(.361+.219*cos(t),.232*sin(t),1.667-.035*abs(sin(t))**3) for t in [(i/20-.5)*2.98 for i in range(21)]],.006,teal,7,2)
wire('Visor glint',[(.37+.201*cos(t),.223*sin(t),1.717-.034*abs(sin(t))**3) for t in [(i/12-.5)*1.93 for i in range(13)]],.0038,ice,6,2)
for s in sides:
    lock('Temple sweep',[(.382,s*.125,1.628,.024),(.411,s*.147,1.57,.041),(.414,s*.173,1.529,.039),(.385,s*.169,1.435,.05),(.344,s*.188,1.357,.033),(.269,s*.214,1.299,.022),(.207,s*.195,1.217,.005)],copper,20,.71)
    lock('Face strand',[(.41,s*.133,1.627,.019),(.434,s*.166,1.563,.023),(.427,s*.183,1.534,.021),(.406,s*.189,1.462,.024),(.364,s*.206,1.376,.021),(.307,s*.203,1.333,.016),(.287,s*.211,1.262,.001)],honey,16,.68)
    lock('Loose wave',[(.408,s*.162,1.54,.011),(.394,s*.186,1.46,.013),(.379,s*.187,1.372,.014),(.33,s*.194,1.302,.014),(.277,s*.213,1.231,.002)],gold,14,.55)

section('Hair',(0,0,0))
from random import Random
import json
rando=Random(809)
shades=[auburn,copper,honey,gold,straw]
filaments=[pigment('Burnished silk','A03525',.045,.42),pigment('Solar silk','FFBB69',.035,.39),pigment('Amber silk','FC7246',.03,.46)]
guideCurves=[]
filamentRand=Random(8291)
for i in range(27):
    q=(i%9)/4-1
    layer=i//9
    length=.837+rando.uniform(.195,.482)+layer*.039-.147*abs(q)
    phase=rando.uniform(-.74,.74)
    def guide(t):
        u=t*length
        p=1-exp(-6*u)
        x=.121+.104*abs(q)**1.5-u
        y=q*(.103+.176*p)+p*(.033*sin(5.8*u+.5*phase)+.027*sin(4.05*u+phase+layer*.42))
        z=1.483-.025*abs(q)+.028*layer+p*(.048*layer-.028-.139*abs(q)**3+.061*sin(5.28*u+phase-.5)-.049*t)
        if abs(q)>.62:
            y+=q*.044*p*exp(-((u-.273)/.257)**2)
            z-=.048*p*exp(-((u-.363)/.281)**2)
        else:
            z+=.049*exp(-((u-.283)/.15)**2)
        return V((x,y,z))
    guideCurves.append([[round(v.x*.75,6),round((v.z+.17)*.75,6),round(-v.y*.75,6)] for v in [guide(j/16) for j in range(17)]])
    for j in range(24):
        roll=filamentRand.uniform
        amp=roll(.008,.037)
        wave=roll(.0,tau)
        offset=roll(.0,tau)
        cut=roll(.81,1.044)
        dist=roll(.035,.105)
        fly=1.46 if j%6==1 else 1.
        twist=roll(-1.1,1.1)
        thin=roll(.00067,.00187)
        rows=[]
        for k in range(37):
            t=k/36
            u=t*cut
            center=guide(u)
            scatter=(1-exp(-t*6))*(.76+t*.49)*fly
            a=offset+twist*t+.24*sin(wave+t*6)
            center.y+=scatter*(dist*cos(a)+amp*sin(wave+t*8))
            center.z+=scatter*(.85*dist*sin(a)+amp*sin(wave+t*7))
            r=thin*(1-t**2.5)**.74+.00004
            rows.append([(center.x,center.y+r*cos(h*tau/5),center.z+r*sin(h*tau/5)) for h in range(5)])
        ob=joinrows('Filament %02d-%02d'%(i,j),rows,filaments[(i+j)%3])
        ob['guide']=i
        ob['cols']=5
        ob['cut']=min(cut,1)
    for j in range(9):
        phase1=rando.uniform(0,tau)
        phase2=rando.uniform(0,tau)
        detail=j>=5
        width=rando.uniform(.0023,.0053) if detail else rando.uniform(.018,.033)
        cut=rando.uniform(.79,1.)
        if j==0:
            width=.051
            cut=.98
        dy=rando.uniform(-.037,.037)
        dz=rando.uniform(-.026,.026)
        fan=rando.uniform(-.078,.078)
        fall=rando.uniform(-.064,.061)
        n=6 if detail else 14
        rows=[]
        for k in range(49):
            t=k/48
            u=t*cut
            c=guide(u)
            f=1-exp(-t*7.1)
            c.y+=f*(dy+sin(5.5*u+phase1)*.023+fan*t*t)
            c.z+=f*(dz+sin(7*u+phase2)*.025+fall*t*t)
            r=width*(.611+.426*f)*(1-t**2.24)**.863+.0001
            a=phase1*.207+.378*sin(phase1+t*4.22)
            row=[]
            for h in range(n):
                ly=r*cos(tau*h/n)
                lz=r*(.63 if j==0 else .49)*sin(tau*h/n)
                row.append((c.x,c.y+ly*cos(a)-lz*sin(a),c.z+lz*cos(a)+ly*sin(a)))
            rows.append(row)
        shade=[1,1,0,2,1,0,2,3,1][j] if layer<2 else [2,2,1,2,2,3,1,2,4][j]
        obj=joinrows('Loose hair %02d-%02d'%(i,j),rows,shades[shade])
        obj['guide']=i
        obj['cols']=n
        obj['cut']=cut
for s in sides:
    for i in range(13):
        a=i/12
        d=.04*sin(i*2.333)
        y=s*(.115+.038*a)
        w=.0215 if i<7 else .007
        lock('Temple strand',[(.253,y,1.411,w),(.219,y+s*.03,1.362,w*1.21),(.132,y+s*.061,1.319+d*.3,w),(.044,y+s*.121,1.364+d*.37,w*.78),(-.094,y+s*.142,1.36+d*.54,w*.61),(-.197-a*.181,y+s*.158,1.246+d+a*.046,.0005)],shades[i%4],10,.53)
    for i in range(6):
        w=.012-i*.00166
        y=s*(.141+i*.005)
        lock('Jaw strand',[(.265,y,1.414,w),(.247,y+s*.018,1.355,w*1.27),(.213,y+s*.027,1.297,w),(.148,y+s*.025,1.241+i*.006,w*.79),(.119-i*.012,y+s*.03,1.14+i*.011,.00024)],shades[(i+1)%4],12,.49)
(base/'guides.json').write_text(json.dumps(guideCurves,separators=(',',':')))
section('Pylon')
lamps={'plinth':graphite,'band':bright,'boot':coal,'mast':graphite,'glass':lamp,'luminaire':coal,'rib':amber,'cuff':coal}
for part,(points,faces) in sculta('pylon').items():
    raw('Sculta '+part,points,faces,lamps[part],False,.006)
for s in sides:
    for side in sides:
        tube('Retention bolt',(.142*s,.15*side,.12),(.142*s,.15*side,.158),.027,alloy,6)
    wire('Service duct',[(.041*s,.084,1),(.041*s,.086,3.05),(.041*s,.047,3.27)],.018,coal)
    block('Flank light',(.216*s,-1.296,3.975),(.018,.712,.039),ice,.006)
for i in range(6):
    block('Lamp cooling fin',(0,-1.739+.069*i,4.068),(.273,.034,.085),graphite,.01)
block('Access plate',(0,-.145,.56),(.166,.024,.48),graphite,.012)
for i in range(4):
    block('Vent',(0,-.158,.44+.048*i),(.129,.015,.019),coal,.004)
collection.hide_render=True
root.location=(0,4,0)
scale=.75
def rise(z):
    a=min(1,max(0,(z-.364)/.497))
    return z+.17*a*a*(3-2*a)
def calibrate(group,p,obj=''):
    x,y,z=p
    if group=='Helmet':
        return (V((.272,0,1.778))+(V(p)-V((.299,0,1.57)))*.797)*scale
    if group=='Hair':
        return V((x,y,z+.17))*scale
    if group in ('FrontRotor','RearRotor'):
        width=.888 if group=='RearRotor' else .763
        if 'tyre' in obj.lower() or obj.startswith(('Radial','Shoulder','Tread')):
            y*=width
        return V((x,y,z))*scale
    if group=='Pylon':
        return V(p)
    fixed=obj.startswith(('Rear hugger','Rear fender','Edge tape','Front mudguard','Front lip','Reflector strip','Pivot bearing','Lock nut','Drive core','Fork adjuster','Hub flange','Torque insert','Calliper','Axle cap','Axle screw','Rear tyre stay','Hollow swingarm','Swingarm reinforcement'))
    newZ=z if fixed else rise(z)
    if group=='Chassis' and obj.startswith(('Rear tyre stay','Cable loom')):
        newZ=z
    return V((x,y,newZ))*scale
for key,(parent,coll) in groups.items():
    if key=='Pylon':
        continue
    parent.location=calibrate(key,parent.location)
    for obj in coll.objects:
        if obj.type!='MESH':
            continue
        for vert in obj.data.vertices:
            vert.co=calibrate(key,vert.co,obj.name)
        for mod in obj.modifiers:
            if mod.type=='BEVEL':
                mod.width*=scale
        obj.location=-parent.location

b.context.view_layer.update()
for key,(parent,col) in groups.items():
    for obj in col.objects:
        if obj.type!='MESH':
            continue
        center=sum((V(pt) for pt in obj.bound_box),V())/8
        obj.data.transform(Matrix.Translation(-center))
        obj.location+=center

def joint(name,pivot,parts):
    chassis=groups['Chassis'][1]
    section(name,pivot)
    for part in list(chassis.objects):
        if part.type!='MESH' or part.name.split('.')[0] not in parts:
            continue
        chassis.objects.unlink(part)
        collection.objects.link(part)
        part.parent=root
        part.location-=origin

joint('FrontSlider',(.77625,0,.3075),('Fork slider','Blade fork','Blade flash','Axle cap','Axle screw','Calliper','Front mudguard','Front lip','Reflector strip','Fork adjuster'))
joint('Swingarm',(-.309,0,.3555),('Hollow swingarm','Swingarm reinforcement','Pivot bearing','Lock nut','Drive core','Cable loom','Rear hugger','Rear fender','Edge tape','Rear tyre stay','Torque insert','Hub flange'))
joint('ShockLink',(-.429,0,rise(.788)*scale),('Spring','Shock'))
studio=b.data.collections.new('Studio')
scene.collection.children.link(studio)
collection=studio
root=b.data.objects.new('Stage',None)
studio.objects.link(root)
origin=V()
deck=pigment('Photographic paper','233D51',.085,.349)
block('Cyclorama',(0,0,-.052),(200,200,.102),deck,0)
scene.world=b.data.worlds.new('Slate')
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.065,.098,.149,1)
def look(obj,p,target):
    obj.location=p
    obj.rotation_euler=(V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
def softbox(name,p,color,power,size,shape=1):
    data=b.data.lights.new(name,'AREA')
    data.color=color
    data.energy=power
    data.shape='RECTANGLE'
    data.size=size
    data.size_y=size*shape
    light=b.data.objects.new(name,data)
    studio.objects.link(light)
    look(light,p,(0,0,.7))
softbox('Overhead',(-1,-2.3,5.1),(1,.955,.88),390,4.5,.6)
softbox('Edge light',(1,2.1,3),(.29,.7,1),480,3,.45)
softbox('Aft kicker',(-3,1.5,1.9),(1,.25,.13),155,2,.22)
softbox('Skyline',(-.3,2.4,1.1),(.11,.6,1),75,2.8,.2)
softbox('Reflection strip',(3,-2,1.3),(.65,.83,1),147,2,.35)
camera=b.data.objects.new('Orthographic',b.data.cameras.new('Studio Camera'))
studio.objects.link(camera)
scene.camera=camera
camera.data.type='ORTHO'
camera.data.ortho_scale=3.462
camposes={'hero':(-3.15,-7.95,3.84),'side':(0,-8,1.18),'above':(-4.4,-6.8,7.6),'front':(5.83,-7.8,3.1),'face':(7.9,-3.4,1.91)}
look(camera,camposes['front'],(-.06,0,.731))
scene.render.engine='CYCLES'
scene.cycles.samples=36
scene.cycles.use_denoising=True
scene.render.resolution_x=1600
scene.render.resolution_y=1000
scene.render.resolution_percentage=125
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=False
for screen in b.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            a.spaces.active.overlay.show_overlays=False
            a.spaces.active.region_3d.view_distance=4.25
            a.spaces.active.region_3d.view_location=(0,0,.86)
            a.spaces.active.region_3d.view_rotation=camera.rotation_euler.to_quaternion()
            a.spaces.active.shading.color_type='MATERIAL'
            a.spaces.active.shading.light='STUDIO'
            a.spaces.active.shading.show_cavity=True
            a.spaces.active.shading.cavity_type='WORLD'
sys.path.insert(0,str(base))
from materials import build,unwrap
tile=build()
for ob in scene.objects:
    if ob.type=='MESH':
        unwrap(ob,tile)
def blinkShape(ob):
    part=ob.name.split('.')[0]
    if part not in ('Sclera','Limbus','Iris','Pupil','Eye light','Lashes','Lash','Eye fold','Lower lid'):
        return
    ob.shape_key_add(name='Basis')
    blink=ob.shape_key_add(name='Blink',from_mix=False)
    blink.value=0.
    factor=.797*scale
    center=V((.299,0,1.57))
    for pt in blink.data:
        p=(pt.co+ob.location)/factor+center
        a=(abs(p.y)-.061)/.041
        amount=max(0,1-a*a)
        z=1.521+.0066*a-.0081*amount
        if part in ('Lashes','Lash','Lower lid','Eye fold'):
            base=1.521+.0066*a+(.0188 if part!='Lower lid' else -.0126)*amount
            depth=p.x-frontSurface(p.z,p.y)
            p.z+=z-base if part!='Eye fold' else -.015*amount
            p.x=frontSurface(p.z,p.y)+depth
        else:
            p.z=z+.057*(p.z-z)
            p.x=frontSurface(p.z,p.y)-.005
        pt.co=(p-center)*factor-ob.location

for ob in groups['Helmet'][1].objects:
    if ob.type=='MESH':
        blinkShape(ob)

scene.render.filepath='//Rainline.png'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(base/'Rainline-07.blend'),compress=True)
for name,loc in camposes.items():
    if name in sys.argv:
        look(camera,loc,(-.06,0,.731 if name=='front' else .659))
        if name=='face':
            camera.data.ortho_scale=.825
            look(camera,loc,(.216,0,1.282))
        else:
            camera.data.ortho_scale=3.462
        scene.render.filepath=str(base/(name+'.png'))
        scene.render.film_transparent=False
        b.ops.render.render(write_still=True)

b.context.view_layer.update()
deps=b.context.evaluated_depsgraph_get()
b.ops.object.select_all(action='DESELECT')
triangles=0
for name,(pivot,coll) in groups.items():
    batched={}
    blinks={}
    for ob in coll.objects:
        if ob.type!='MESH':
            continue
        evaluated=ob.evaluated_get(deps)
        mesh=evaluated.to_mesh()
        mat=mesh.materials[0]
        pts,faces,normals,uvs=batched.setdefault(mat,([],[],[],[]))
        offset=len(pts)
        pts.extend([ob.matrix_local @ p.co for p in mesh.vertices])
        if ob.data.shape_keys:
            blinks.setdefault(mat,[]).extend((i+offset,ob.matrix_local@pt.co) for i,pt in enumerate(ob.data.shape_keys.key_blocks['Blink'].data))
        faces.extend([tuple(k+offset for k in f.vertices) for f in mesh.polygons])
        normals.extend([tuple(n.vector) for n in mesh.corner_normals])
        uvs.extend([tuple(u.uv) for u in mesh.uv_layers[0].data])
        evaluated.to_mesh_clear()
    node=b.data.objects.new(name+'Export',None)
    pivot.name=name+'Model'
    node.name=name
    scene.collection.objects.link(node)
    node.location=pivot.location
    node.select_set(True)
    for mat,(pts,faces,normals,uvs) in batched.items():
        data=b.data.meshes.new(mat.name)
        data.from_pydata(pts,[],faces)
        for poly in data.polygons:
            poly.use_smooth=True
        import numpy as np
        data.uv_layers.new(name='Surface').data.foreach_set('uv',np.array(uvs,dtype=np.float32).ravel())
        data.normals_split_custom_set(normals)
        data.materials.append(mat)
        data.calc_loop_triangles()
        triangles+=len(data.loop_triangles)
        ob=b.data.objects.new(name+'_'+mat.name,data)
        scene.collection.objects.link(ob)
        if mat in blinks:
            ob.shape_key_add(name='Basis')
            blink=ob.shape_key_add(name='Blink',from_mix=False)
            blink.value=0.
            for i,v in blinks[mat]:
                blink.data[i].co=v
        ob.parent=node
        ob.select_set(True)
print('Parts:',sum(len(col.objects)-1 for p,col in groups.values()),'Triangles:',triangles)
b.ops.export_scene.gltf(filepath=str(base/'Rainline-07.glb'),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False,export_animations=False)
