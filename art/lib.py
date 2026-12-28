import bpy, numpy as np, math, os
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__)); R=HERE+'/work/'
def lin(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple([x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c]+[1])
def reset(w,h,samples,transparent=False,look=None,exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.cycles.max_bounces=6; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False; s.cycles.sample_clamp_indirect=5
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=transparent; s.render.use_persistent_data=True
    s.view_settings.view_transform='AgX'; s.view_settings.exposure=exposure
    if look: s.view_settings.look=look
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
    return s
class N:
    'tiny node helper'
    def __init__(s,mat): s.t=mat.node_tree
    def __call__(s,typ,inp={},**kw):
        n=s.t.nodes.new(typ)
        for k,v in kw.items(): setattr(n,k,v)
        for k,v in inp.items():
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,n.inputs[k])
            else: n.inputs[k].default_value=v
        return n
    def ramp(s,fac,stops,interp='LINEAR'):
        n=s('ShaderNodeValToRGB',{0:fac}); r=n.color_ramp; r.interpolation=interp
        while len(r.elements)<len(stops): r.elements.new(.5)
        for e,(p,c) in zip(r.elements,stops): e.position=p; e.color=c if not isinstance(c,str) else lin(c)
        return n.outputs[0]
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=N(m); return m,n,m.node_tree.nodes['Principled BSDF']
def simple(name,col,rough=.5,coat=0,metal=0,emit=0):
    m,n,b=mat(name); b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=lin(col); b.inputs['Emission Strength'].default_value=emit
    return m
def wood(name,dark,light,pattern=None,mark='#2a1408',scale=1.,facet=.28,rough=.36):
    m,n,b=mat(name); L=m.node_tree.links.new
    co=n('ShaderNodeTexCoord').outputs['Object']
    st=n('ShaderNodeMapping',{'Vector':co,'Scale':(.55*scale,3.2*scale,3.2*scale)}).outputs[0]
    warp=n('ShaderNodeTexNoise',{'Vector':st,'Scale':1.1,'Detail':3.}).outputs[0]
    ring=n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:warp,1:30.},operation='MULTIPLY').outputs[0]},operation='SINE').outputs[0]
    fine=n('ShaderNodeTexNoise',{'Vector':n('ShaderNodeMapping',{'Vector':co,'Scale':(2.*scale,34*scale,34*scale)}).outputs[0],'Scale':2.,'Detail':4.}).outputs[0]
    f=n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:ring,1:.13},operation='MULTIPLY').outputs[0],1:fine},operation='ADD').outputs[0]
    col=n.ramp(f,[(.2,dark),(.8,light)])
    burn=None
    if pattern=='giraffe':
        jit=n('ShaderNodeVectorMath',{0:co,1:n('ShaderNodeVectorMath',{0:n('ShaderNodeTexNoise',{'Vector':co,'Scale':5.}).outputs['Color'],3:.13},operation='SCALE').outputs[0]},operation='ADD').outputs[0]
        d=n('ShaderNodeTexVoronoi',{'Vector':jit,'Scale':3.7},feature='DISTANCE_TO_EDGE').outputs[0]
        burn=n.ramp(d,[(.045,(0,0,0,1)),(.07,(1,1,1,1))])
    if pattern=='leopard':
        jit=n('ShaderNodeVectorMath',{0:co,1:n('ShaderNodeVectorMath',{0:n('ShaderNodeTexNoise',{'Vector':co,'Scale':9.}).outputs['Color'],3:.07},operation='SCALE').outputs[0]},operation='ADD').outputs[0]
        d=n('ShaderNodeTexVoronoi',{'Vector':jit,'Scale':6.6,'Randomness':.7}).outputs[0]
        ringm=n.ramp(d,[(.2,(0,0,0,1)),(.25,(1,1,1,1)),(.385,(1,1,1,1)),(.43,(0,0,0,1))])
        brk=n.ramp(n('ShaderNodeTexNoise',{'Vector':co,'Scale':13.}).outputs[0],[(.43,(0,0,0,1)),(.47,(1,1,1,1))])
        burn=n('ShaderNodeMath',{0:ringm,1:brk},operation='MULTIPLY').outputs[0]
    if burn is not None:
        mx=n('ShaderNodeMix',{0:burn,6:col,7:lin(mark)},data_type='RGBA'); col=mx.outputs[2]
    L(col,b.inputs['Base Color'])
    # adze marks: shallow facets left by the carver
    v=n('ShaderNodeTexVoronoi',{'Vector':n('ShaderNodeMapping',{'Vector':co,'Scale':(5.5*scale,9*scale,9*scale)}).outputs[0]},feature='SMOOTH_F1').outputs[0]
    bp=n('ShaderNodeBump',{'Height':v,'Strength':facet,'Distance':.045})
    bp2=n('ShaderNodeBump',{'Height':fine,'Strength':.05,'Distance':.008,'Normal':bp.outputs[0]})
    L(bp2.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=.35; b.inputs['Coat Roughness'].default_value=.22
    return m
def obj(name,v,f,m=None,smooth=True):
    me=bpy.data.meshes.new(name); v=np.asarray(v,np.float32); f=np.asarray(f,np.int32); k=f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k)); me.update(calc_edges=True); me.validate()
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def animal(name,mats):
    d=np.load(R+'mesh/%s.npz'%name); e=bpy.data.objects.new(name,None); bpy.context.scene.collection.objects.link(e)
    for p,m in mats.items():
        o=obj(name+p,d[p+'_v'],d[p+'_f'],m); o.parent=e
    return e
def load(name):
    eye=simple('eye','#050302',.08,1)
    if name=='elephant': return animal(name,dict(body=wood('ew','#3b1c0d','#a5643a'),ivory=simple('iv','#f1e2c2',.3,.4),eye=eye))
    if name=='leopard': return animal(name,dict(body=wood('lw','#a8682c','#e6b36c',pattern='leopard',facet=.2),eye=eye))
    if name=='giraffe': return animal(name,dict(body=wood('gw','#c08a50','#efcf98',pattern='giraffe',mark='#5a2810',facet=.25)))
    if name=='hornbill': return animal(name,dict(body=wood('hw','#0d0908','#3a2a22',facet=.4),bill=wood('hb','#0a0808','#2a211d',facet=.1),red=simple('hr','#c41e12',.35,.5),legs=wood('hl','#0d0908','#33241d'),eye=simple('he','#f3e3a0',.15,1)))
def area(loc,to,size,power,col='#ffffff'):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=lin(col)[:3]
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def cam(loc,to,lens=50,dof=None,fstop=2.8):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.clip_end=20000; o=bpy.data.objects.new('c',c); o.location=loc
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o
    if dof: c.dof.use_dof=True; c.dof.focus_distance=dof; c.dof.aperture_fstop=fstop
    return o
def studio(r):
    w=bpy.context.scene.world.node_tree.nodes['Background']; w.inputs[0].default_value=lin('#6f7fa0'); w.inputs[1].default_value=.35
    area((r*1.6,-r*2.2,r*2.4),(0,0,r*.5),r*1.6,r*r*150,'#ffe0b0'); area((-r*2.4,r*1.6,r*1.8),(0,0,r*.5),r*1.2,r*r*170,'#ffb060'); area((-r*2,-r*2,r*.6),(0,0,r*.5),r*2,r*r*28,'#9db8e8')
def shot(path): bpy.context.scene.render.filepath=R+path; bpy.ops.render.render(write_still=True)

from mathutils import Euler
def box(name,c,sz,m,bev=.03,rot=(0,0,0),parent=None):
    import bmesh
    me=bpy.data.meshes.new(name); b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
    for v in b.verts: v.co=Vector((v.co.x*sz[0],v.co.y*sz[1],v.co.z*sz[2]))
    if bev: bmesh.ops.bevel(b,geom=list(b.edges),offset=bev,segments=4,profile=.6,affect='EDGES')
    b.to_mesh(me); b.free(); o=bpy.data.objects.new(name,me); o.location=c; o.rotation_euler=rot; bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.parent=parent; me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); 
    md=o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def cyl(name,c,r,h,m,rot=(0,0,0),bev=.02,parent=None,r2=None,seg=64):
    import bmesh
    me=bpy.data.meshes.new(name); b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bev: bmesh.ops.bevel(b,geom=[e for e in b.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.9],offset=bev,segments=4,profile=.6,affect='EDGES')
    b.to_mesh(me); b.free(); o=bpy.data.objects.new(name,me); o.location=c; o.rotation_euler=rot; bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.parent=parent; me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
FONT=HERE+'/../node_modules/@expo-google-fonts/overpass/900Black/Overpass_900Black.ttf'
def text(t,c,size,m,rot,ext=.02,parent=None,align='CENTER'):
    cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=size; cu.extrude=ext; cu.align_x=align; cu.align_y='CENTER'; cu.font=bpy.data.fonts.load(FONT,check_existing=True)
    o=bpy.data.objects.new('t',cu); o.location=c; o.rotation_euler=rot; cu.materials.append(m); bpy.context.scene.collection.objects.link(o); o.parent=parent; return o
def truck():
    e=bpy.data.objects.new('truck',None); bpy.context.scene.collection.objects.link(e)
    g=wood('tg','#5d6b3c','#8a9a58',facet=.12); w=wood('tw','#7a4a24','#c98d55',facet=.12); k=simple('tk','#17130f',.7); cr=simple('cr','#e9d9b4',.35,.5); y=simple('ty','#ffd98a',.1,1,emit=1.5); sd=wood('ts','#b07a42','#e2b67c',facet=.1)
    P=dict(parent=e)
    box('ch',(0,0,.62),(3.5,1.36,.3),g,.07,**P); box('hood',(1.2,0,.95),(1.15,1.28,.46),g,.12,**P); box('tub',(-.62,0,.98),(2.3,1.36,.5),g,.07,**P); box('bump',(1.84,0,.56),(.16,1.42,.2),w,.05,**P); box('bb',(-1.84,0,.56),(.14,1.36,.18),w,.05,**P)
    box('grill',(1.78,0,.93),(.05,.7,.26),k,.02,**P)
    for s in(1,-1):
        cyl('hl',(1.79,s*.49,.96),.115,.06,cr,(0,math.pi/2,0),.02,e); cyl('hl2',(1.815,s*.49,.96),.085,.04,y,(0,math.pi/2,0),.01,e)
        for x in(1.15,-1.15):
            cyl('wh',(x,s*.72,.44),.44,.3,k,(math.pi/2,0,0),.09,e); cyl('hub',(x,s*.88,.44),.22,.04,sd,(math.pi/2,0,0),.015,e); box('arch',(x,s*.66,.93),(1.0,.22,.1),g,.045,**P)
        for x in(.52,-.6,-1.66): cyl('post',(x,s*.62,1.6),.035,1.0,w,(0,0,0),0,e)
    box('roof',(-.55,0,2.12),(2.55,1.5,.09),sd,.04,**P); box('dash',(.6,0,1.24),(.12,1.24,.22),w,.04,**P)
    box('ws',(.62,0,1.56),(.03,1.2,.5),wood('wf','#7a4a24','#c98d55',facet=.05),.01,**P) if False else None
    for i,x in enumerate((.02,-.72,-1.42)):
        z=1.12+.14*i; box('seat',(x,0,z),(.42,1.16,.14),sd,.05,**P); box('back',(x-.2,0,z+.26),(.12,1.16,.46),sd,.05,rot=(0,-.16,0),**P)
    cyl('sp',(-1.96,0,1.1),.36,.2,k,(0,math.pi/2,0),.07,e); cyl('sph',(-2.07,0,1.1),.17,.04,sd,(0,math.pi/2,0),.01,e)
    cyl('sw',(.42,.32,1.38),.16,.03,k,(0,1.1,0),.01,e)
    return e
def marker():
    # Kruger's junction markers: a stubby stone pyramid with road names on its faces
    e=bpy.data.objects.new('marker',None); bpy.context.scene.collection.objects.link(e)
    m,n,b=mat('stone'); co=n('ShaderNodeTexCoord').outputs['Object']; q=n('ShaderNodeTexNoise',{'Vector':co,'Scale':2.2,'Detail':8.}).outputs[0]
    m.node_tree.links.new(n.ramp(q,[(.3,'#8d7a63'),(.7,'#d8c6a6')]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85
    bb=n('ShaderNodeBump',{'Height':n('ShaderNodeTexNoise',{'Vector':co,'Scale':9.,'Detail':6.}).outputs[0],'Strength':.35,'Distance':.05}); m.node_tree.links.new(bb.outputs[0],b.inputs['Normal'])
    g=wood('mg','#1f4a35','#2f6a4b',facet=.1); y=simple('my','#ffc83d',.4,.4)
    bs=cyl('base',(0,0,.14),1.28,.28,m,(0,0,math.pi/4),.05,e,seg=4); py=cyl('pyr',(0,0,1.2),1.1,1.9,m,(0,0,math.pi/4),.06,e,r2=.42,seg=4)
    tilt=math.atan2((1.1-.42)*.7071,1.9)
    for i,(a,c) in enumerate([('H4-1','Skukuza'),('H1-2','Tshokwane'),('H10','Lower Sabie'),('H7','Orpen')]):
        r=bpy.data.objects.new('f',None); bpy.context.scene.collection.objects.link(r); r.parent=e; r.rotation_euler=(0,0,i*math.pi/2)
        rx=math.pi/2-tilt
        def P(z,off): return (0,-((1.1-(z-.25)/1.9*.68)*.7071+off),z)
        box('pl',P(1.42,.03),(.98,.46,.09),g,.04,rot=(rx,0,0),parent=r); text(a,P(1.42,.085),.36,y,(rx,0,0),.018,r)
        text(c,P(.76,.02),.225,simple('mw','#2a1c10',.6),(rx,0,0),.012,r)
    return e
def book():
    e=bpy.data.objects.new('book',None); bpy.context.scene.collection.objects.link(e)
    c=wood('bk','#143d3a','#23605a',facet=.06); pg=simple('pg','#f3ead6',.8); y=simple('by','#ffc83d',.35,.5); b=bpy.data.objects.new('b',None); bpy.context.scene.collection.objects.link(b); b.parent=e; b.location=(0,0,1.35); b.rotation_euler=(0,-.12,0)
    H,W,T=2.5,2.0,.42
    box('c1',(0,-T/2,0),(W,.07,H),c,.03,parent=b); box('c2',(0,T/2,0),(W,.07,H),c,.03,parent=b); box('sp',(-W/2+.02,0,0),(.09,T+.07,H),c,.035,parent=b); box('pgs',(.0,0,0),(W-.12,T-.06,H-.14),pg,.01,parent=b)
    for s,rz in((-1,0),(1,math.pi)):
        fy=s*(T/2+.045); 
        cyl('sun',(0,fy,.3),.52,.05,y,(math.pi/2,0,0),.015,b)
        k=simple('sil','#0c2422',.6); cyl('tr',(0,fy+s*.02,-.1),.045,.6,k,(0,0,0),0,b).location=(.05,fy+s*.035,-.02)
        for dx,dz,rr in((-.22,.34,.3),(.12,.42,.36),(.42,.33,.26)):
            o=cyl('cn',(dx,fy+s*.035,dz),rr,.035,k,(math.pi/2,0,0),.01,b); o.scale=(1,.36,1)
        box('gr',(0,fy+s*.03,-.36),(1.5,.04,.07),k,.015,parent=b)
        text('Our Kruger',(0,fy+s*.0,-.78),.27,y,(math.pi/2,0,rz),.02,b)
    return e
def loadany(n): return {'truck':truck,'marker':marker,'book':book}[n]() if n in('truck','marker','book') else load(n)
