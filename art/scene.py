import sys,time; from lib import *
from mathutils import Matrix
name=sys.argv[1]; res=int(sys.argv[2]); spp=int(sys.argv[3]); rng=np.random.default_rng(7)
s=reset(res,res,spp,look='AgX - Medium High Contrast',exposure=.25); s.cycles.max_bounces=5; s.cycles.transparent_max_bounces=24
col=s.collection
def noise2(x,y,f,seed=0,oct=4):
    r=np.zeros_like(x);a=1
    g=np.random.default_rng(seed)
    for o in range(oct):
        for _ in range(5):
            th=g.uniform(0,6.28);ph=g.uniform(0,6.28);ff=f*g.uniform(.7,1.4); r+=a*np.sin((x*np.cos(th)+y*np.sin(th))*ff+ph)/5
        f*=2.1;a*=.5
    return r
def fogged(m,colr,dens,strength=1.,start=0):
    'aerial perspective: fade any material into the horizon colour with distance'
    t=m.node_tree;n=N(m);out=[q for q in t.nodes if q.type=='OUTPUT_MATERIAL'][0];sh=out.inputs[0].links[0].from_socket
    d=n('ShaderNodeCameraData').outputs['View Distance']; d=n('ShaderNodeMath',{0:d,1:start},operation='SUBTRACT',use_clamp=False).outputs[0]
    e=n('ShaderNodeMath',{0:2.71828,1:n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:d,1:0.},operation='MAXIMUM').outputs[0],1:-dens},operation='MULTIPLY').outputs[0]},operation='POWER').outputs[0]
    lp=n('ShaderNodeLightPath').outputs[0]; f=n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:1.,1:e},operation='SUBTRACT').outputs[0],1:lp},operation='MULTIPLY').outputs[0]
    em=n('ShaderNodeEmission',{0:lin(colr),1:strength}); mx=n('ShaderNodeMixShader',{0:f,1:sh,2:em.outputs[0]}); t.links.new(mx.outputs[0],out.inputs[0]); return m
def sky(stops,sun=None,suncol='#fff0c0',glow='#ff9a3c',gs=1.,clouds=None,strength=1.,stars=0,cov=.5):
    'painted sky: vertical gradient + sun disc and glow + streaky cloud layer'
    w=s.world; n=N(w); bg=w.node_tree.nodes['Background']; L=w.node_tree.links.new
    v=n('ShaderNodeTexCoord').outputs['Generated']; sep=n('ShaderNodeSeparateXYZ',{0:v}); z=sep.outputs[2]
    c=n.ramp(n('ShaderNodeMath',{0:z,1:1.},operation='MULTIPLY',use_clamp=True).outputs[0],stops)
    def mix(a,b,f,t='MIX'): return n('ShaderNodeMix',{0:f,6:a,7:b},data_type='RGBA',blend_type=t,clamp_factor=True).outputs[2]
    if stars:
        d=n('ShaderNodeTexVoronoi',{'Vector':v,'Scale':210.}).outputs[0]; k=n('ShaderNodeTexWhiteNoise',{0:n('ShaderNodeTexVoronoi',{'Vector':v,'Scale':210.}).outputs['Position']}).outputs[0]
        st=n.ramp(d,[(.0,(1,1,1,1)),(.13,(0,0,0,1))]); br=n('ShaderNodeMath',{0:k,1:7.},operation='POWER').outputs[0]
        band=n('ShaderNodeVectorMath',{0:v,1:Vector((.78,-.12,.38)).normalized()},operation='DOT_PRODUCT').outputs[1]
        bw=n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:band,1:band},operation='MULTIPLY').outputs[0],1:-14.},operation='MULTIPLY').outputs[0]
        bw=n('ShaderNodeMath',{0:2.718,1:bw},operation='POWER').outputs[0]
        q=n('ShaderNodeTexNoise',{'Vector':v,'Scale':4.5,'Detail':9.,'Roughness':.62,'Distortion':.6}).outputs[0]
        mw=n('ShaderNodeMath',{0:bw,1:n.ramp(q,[(.4,(0,0,0,1)),(.72,(1,1,1,1))])},operation='MULTIPLY').outputs[0]
        c=mix(c,lin('#8f86d8'),n('ShaderNodeMath',{0:mw,1:.6},operation='MULTIPLY').outputs[0]); c=mix(c,lin('#ffcfa0'),n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:mw,1:2.2},operation='POWER').outputs[0],1:.9},operation='MULTIPLY').outputs[0])
        dn=n('ShaderNodeMath',{0:br,1:n('ShaderNodeMath',{0:mw,1:.5},operation='ADD').outputs[0]},operation='MULTIPLY').outputs[0]
        c=mix(c,(9,9,10,1),n('ShaderNodeMath',{0:st,1:dn},operation='MULTIPLY').outputs[0],'ADD')
    if sun:
        a=n('ShaderNodeVectorMath',{0:v,1:Vector(sun).normalized()},operation='DOT_PRODUCT').outputs[1]; a=n('ShaderNodeMath',{0:a,1:0.},operation='MAXIMUM').outputs[0]
        g1=n('ShaderNodeMath',{0:a,1:9.},operation='POWER').outputs[0]; g2=n('ShaderNodeMath',{0:a,1:520.},operation='POWER').outputs[0]
        c=mix(c,lin(glow),n('ShaderNodeMath',{0:g1,1:.75*gs},operation='MULTIPLY').outputs[0]); c=mix(c,tuple(x*2. for x in lin(suncol)),n('ShaderNodeMath',{0:g2,1:.8*gs},operation='MULTIPLY').outputs[0])
    if clouds:
        den=n('ShaderNodeMath',{0:z,1:.09},operation='ADD').outputs[0]
        p=n('ShaderNodeCombineXYZ',{0:n('ShaderNodeMath',{0:sep.outputs[0],1:den},operation='DIVIDE').outputs[0],1:n('ShaderNodeMath',{0:sep.outputs[1],1:den},operation='DIVIDE').outputs[0]}).outputs[0]
        p=n('ShaderNodeMapping',{'Vector':p,'Scale':(.55,1.5,1.),'Rotation':(0,0,.5)}).outputs[0]
        q=n('ShaderNodeTexNoise',{'Vector':p,'Scale':1.5,'Detail':10.,'Roughness':.58,'Distortion':.35}).outputs[0]
        k=n.ramp(q,[(1-cov,(0,0,0,1)),(min(1-cov+.24,1),(1,1,1,1))]); lit,shade=clouds; cc=n.ramp(q,[(1-cov,lit),(min(1-cov+.32,1),shade)])
        fade=n.ramp(z,[(.02,(0,0,0,1)),(.16,(1,1,1,1))]); c=mix(c,cc,n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:k,1:fade},operation='MULTIPLY').outputs[0],1:.85},operation='MULTIPLY').outputs[0])
    if sun: 
        disc=n('ShaderNodeMath',{0:a,1:.99955},operation='GREATER_THAN').outputs[0]; c=mix(c,tuple(x*14 for x in lin(suncol)),disc)
    L(c,bg.inputs[0]); bg.inputs[1].default_value=strength
def sunlamp(d,e,c,ang=1.2):
    l=bpy.data.lights.new('sun','SUN'); l.energy=e; l.color=lin(c)[:3]; l.angle=math.radians(ang); o=bpy.data.objects.new('sun',l); o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o)
def foliage(c1,c2,trans,name='leaf'):
    m,n,b=mat(name); t=m.node_tree; r=n('ShaderNodeObjectInfo').outputs['Random']; g=n('ShaderNodeNewGeometry').outputs['Random Per Island']
    c=n.ramp(n('ShaderNodeMath',{0:n('ShaderNodeMath',{0:r,1:g},operation='ADD').outputs[0],1:.5},operation='MULTIPLY').outputs[0],[(.15,c1),(.85,c2)])
    t.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7; b.inputs['Specular IOR Level'].default_value=.2
    tr=n('ShaderNodeBsdfTranslucent',{0:c}); mx=n('ShaderNodeMixShader',{0:trans,1:b.outputs[0],2:tr.outputs[0]}); t.links.new(mx.outputs[0],t.nodes['Material Output'].inputs[0]); return m
def tuft(m,k,h,spread,w=.012,seg=4,lean=.5,heads=False):
    V=[];F=[]
    for i in range(k):
        a=rng.uniform(0,6.28);r=spread*rng.uniform(0,1)**.5;b=np.array([r*np.cos(a),r*np.sin(a),0]);d=rng.uniform(0,6.28);L=lean*rng.uniform(.2,1);H=h*rng.uniform(.55,1.1);sd=np.array([-np.sin(d),np.cos(d),0])
        base=len(V)
        for j in range(seg+1):
            t=j/seg;p=b+np.array([np.cos(d)*L*H*t**2,np.sin(d)*L*H*t**2,H*t*(1-.18*L*t)]);ww=w*(1-t*.85)
            if heads and t>.7: ww=w*1.5*(1.05-t)*4+.003
            V+= [p-sd*ww,p+sd*ww]
        for j in range(seg): F.append([base+2*j,base+2*j+1,base+2*j+3,base+2*j+2])
    o=obj('tuft',V,F,m); col.objects.unlink(o); return o.data
def scatter(meshes,pts,smin,smax):
    for i,p in enumerate(pts):
        o=bpy.data.objects.new('i',meshes[i%len(meshes)]); o.location=p; k=rng.uniform(smin,smax); o.scale=(k,k,k*rng.uniform(.85,1.15)); o.rotation_euler=(0,0,rng.uniform(0,6.28)); col.objects.link(o)
def tubes(paths,m,seg=7):
    V=[];F=[]
    for P in paths:
        P=np.array(P,float);b=len(V)
        for i,p in enumerate(P):
            t=P[min(i+1,len(P)-1),:3]-P[max(i-1,0),:3];t/=np.linalg.norm(t)+1e-9;u=np.cross(t,[.31,.2,.93]);u/=np.linalg.norm(u)+1e-9;v=np.cross(t,u)
            for k in range(seg):a=k/seg*6.2832;V.append(p[:3]+p[3]*(u*np.cos(a)+v*np.sin(a)))
        for i in range(len(P)-1):
            for k in range(seg):F.append([b+i*seg+k,b+i*seg+(k+1)%seg,b+(i+1)*seg+(k+1)%seg,b+(i+1)*seg+k])
    return V,F
def acacia(bark,leaf,H=7,W=5.5,seed=0,leaves=9000,ls=.11,dead=False):
    'umbrella thorn: leaning trunk, forking limbs, flat layered crown'
    g=np.random.default_rng(seed);paths=[];tips=[]
    def grow(p,d,r,L,lv):
        P=[(*p,r)];q=np.array(p,float);d=np.array(d,float)
        for i in range(5):
            d=d+g.normal(0,.13,3)+np.array([0,0,-.02*lv]);d/=np.linalg.norm(d);q=q+d*L/5
            if not dead and q[2]>H*.97:q[2]=H*.97;d[2]=min(d[2],0)
            P.append((*q,r*(1-.1*(i+1)*1.05)))
        paths.append(P)
        if lv>=(5 if dead else 4):tips.append(q);return
        if lv>=3:tips.append(q)
        k=3 if lv in(0,1) else 2;a0=g.uniform(0,6.28)
        for j in range(k):
            a=a0+j*6.283/k+g.normal(0,.35);sp=g.uniform(.55,.95) if lv<2 else g.uniform(.5,1.1);nd=d*.75+sp*np.array([np.cos(a),np.sin(a),.12]);
            if not dead: nd[2]*=(1-.16*lv)
            grow(q,nd/np.linalg.norm(nd),r*.58,L*g.uniform(.62,.86),lv+1)
    grow((0,0,-.1),(g.normal(0,.16),g.normal(0,.16),1),.05*H*.75,H*.43,0)
    V,F=tubes(paths,bark);me=[obj('trunk',V,F,bark)]
    if not dead:
        T=np.array(tips);c=T[:,:2].mean(0);i=g.integers(0,len(T),leaves);P=T[i]+np.concatenate([g.normal(0,W*.085,(leaves,2)),np.abs(g.normal(0,H*.028,(leaves,1)))+H*.0],1)
        P[:,2]+=H*.05-.012*((P[:,:2]-c)**2).sum(1)*(7/H)
        a=g.normal(0,1,(leaves,3));a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(a,g.normal(0,1,(leaves,3)));b/=np.linalg.norm(b,axis=1)[:,None];z=ls*g.uniform(.6,1.4,(leaves,1))
        V=np.stack([P-a*z,P-b*z*.55,P+a*z,P+b*z*.55],1).reshape(-1,3);F=np.arange(leaves*4).reshape(-1,4);me.append(obj('crown',V,F,leaf,False))
    for o in me: col.objects.unlink(o)
    return [o.data for o in me]
def tree(ms,p,k=1,rz=None):
    r=rng.uniform(0,6.28) if rz is None else rz
    for m in ms:
        o=bpy.data.objects.new('t',m);o.location=p;o.scale=(k,k,k);o.rotation_euler=(0,0,r);col.objects.link(o)
def ground(hf,m,xr,yr,nx,ny,pw=1.):
    xs=np.linspace(*xr,nx);ty=np.linspace(0,1,ny)**pw;ys=yr[0]+(yr[1]-yr[0])*ty;X,Y=np.meshgrid(xs,ys,indexing='ij')
    if pw>1: X=X*(.06+.94*ty[None,:])
    Z=hf(X,Y);V=np.stack([X,Y,Z],-1).reshape(-1,3);i=np.arange(nx*ny).reshape(nx,ny);F=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);return obj('ground',V,F,m)
def soil(c1,c2,sc=.35):
    m,n,b=mat('soil');co=n('ShaderNodeTexCoord').outputs['Object'];q=n('ShaderNodeTexNoise',{'Vector':co,'Scale':sc,'Detail':9.,'Roughness':.65}).outputs[0]
    m.node_tree.links.new(n.ramp(q,[(.33,c1),(.68,c2)]),b.inputs['Base Color']);b.inputs['Roughness'].default_value=.95;b.inputs['Specular IOR Level'].default_value=.1
    bp=n('ShaderNodeBump',{'Height':n('ShaderNodeTexNoise',{'Vector':co,'Scale':sc*14,'Detail':6.}).outputs[0],'Strength':.5,'Distance':.08});m.node_tree.links.new(bp.outputs[0],b.inputs['Normal']);return m
def beast(kind,loc,rz,k=1.,fog=None,skin=None):
    ob=load(kind) if skin is None else animal(kind,{p:skin for p in ([('body')] if kind=='giraffe' else ['body','eye'])+(['ivory'] if kind=='elephant' else [])})
    ob.location=loc;ob.rotation_euler=(0,0,rz);ob.scale=(k,)*3
    if fog:
        for c in ob.children:
            m=c.data.materials[0]
            if not m.get('fg'): fogged(m,*fog);m['fg']=1
    return ob
def hide(c1,c2):
    m,n,b=mat('hide');co=n('ShaderNodeTexCoord').outputs['Object'];q=n('ShaderNodeTexNoise',{'Vector':co,'Scale':3.,'Detail':8.}).outputs[0];m.node_tree.links.new(n.ramp(q,[(.3,c1),(.7,c2)]),b.inputs['Base Color']);b.inputs['Roughness'].default_value=.85
    bp=n('ShaderNodeBump',{'Height':n('ShaderNodeTexVoronoi',{'Vector':co,'Scale':16.}).outputs[0],'Strength':.35,'Distance':.03});m.node_tree.links.new(bp.outputs[0],b.inputs['Normal']);return m
def birds(m,P,size):
    V=[];F=[]
    for p in P:
        f=rng.uniform(-.25,.55);w=size*rng.uniform(.8,1.2);b=len(V);p=np.array(p)
        V+=[p+np.array(q)*w for q in((-1,0,f),(-.45,.12,f*.75),(0,.24,0),(.45,.12,f*.75),(1,0,f),(.4,-.12,f*.55),(0,-.3,-.03),(-.4,-.12,f*.55))];F+=[[b,b+1,b+7,b+7],[b+1,b+2,b+6,b+7],[b+2,b+3,b+5,b+6],[b+3,b+4,b+5,b+5]]
    T=[]
    for f in F: T+=[[f[0],f[1],f[2]]]+([[f[0],f[2],f[3]]] if f[2]!=f[3] else [])
    obj('birds',V,T,m,False)
def spread(k,x0,y0,y1,fn,xw=.62,pw=1.8):
    t=rng.uniform(0,1,k)**pw;y=y0+(y1-y0)*t;x=x0+rng.uniform(-1,1,k)*(3+y*xw)
    return x,y,fn(x,y)

if name=='home':       # first light: elephant walking past an umbrella thorn, sun just up
    F=('#f0964e',.0062,.75); sd=(-.05,1,.085)
    sky([(0,'#ffb56a'),(.1,'#f08a52'),(.3,'#a35a6a'),(.6,'#4b4678'),(1,'#232a5c')],sd,'#fff0c8','#ffa23e',1.,('#ffc48a','#7d4a68'),1.05,cov=.5); sunlamp(sd,5.,'#ffa85a',1.5)
    hf=lambda x,y: .35*noise2(x,y,.07,3)+.0*x
    ground(hf,fogged(soil('#4a2a16','#9a6334'),*F),(-900,900),(-4,1500),260,420,2.6)
    gr=fogged(foliage('#8a5a22','#f0bd62',.55),*F); T=[tuft(gr,46,.95,.42,.006,5,.6,True) for _ in range(4)]+[tuft(gr,40,.5,.5,.006,4,.8) for _ in range(2)]
    x,y,z=spread(5200,0,3.2,95,hf); scatter(T,list(zip(x,y,z)),.5,1.05)
    bk=fogged(soil('#2a1a10','#5a3a22',2.),*F); lf=fogged(foliage('#3c4a1c','#8a8a34',.45),*F); A=[acacia(bk,lf,7.5,6,i,11000) for i in(3,5,8)]; near=acacia(bk,lf,7.5,6,3,42000,.052)
    tree(near,(5.2,25,hf(np.array(5.2),np.array(25.))),1.12,1.); 
    for x,y,k in((-13,44,.9),(-24,70,1.),(17,62,1.),(9,95,1.),(-9,120,1.1),(32,110,1.2),(-46,130,1.2),(24,170,1.3),(-20,200,1.2),(4,240,1.4),(-70,220,1.5),(60,240,1.5),(-38,300,1.6),(44,330,1.6)): tree(A[int(rng.integers(3))],(x,y,hf(np.array(float(x)),np.array(float(y)))-.1),k)
    hd=fogged(hide('#4a3a30','#8a6f5a'),*F); beast('elephant',(-1.5,19.5,hf(np.array(-1.5),np.array(19.5))-.08),math.radians(-157),1.,skin=hd); beast('elephant',(3.1,29,hf(np.array(3.1),np.array(29.))-.05),math.radians(-165),.62,skin=hd)
    cam((0,0,1.75),(0,20,3.15),40,19,3.5)
elif name=='map':       # mid-morning from the air: a river, a road and thousands of trees
    F=('#a9c6d2',.00042,.62); sd=(-.8,.3,.36)
    sky([(0,'#dcecee'),(.3,'#9cc7dc'),(1,'#4a86b8')],sd,'#fff6e0','#fff0d0',.5,('#ffffff','#c9d6de'),1.,cov=.5); sunlamp(sd,6.,'#ffd9a0',.8)
    rx=lambda y: 46*np.sin(y*.0105+.5)+20*np.sin(y*.027+1)+4
    rw=lambda y: 13+5*np.sin(y*.031)
    rd=lambda y: -58+34*np.sin(y*.0083+2.6)+y*.12
    def hf(x,y): 
        d=np.abs(x-rx(y));bank=1/(1+np.exp((d-rw(y)*1.5)/3.2)); hill=np.maximum(0,noise2(x,y,.0042,11,3)-.15)*26*np.clip((y-250)/500,0,1); return 1.6*noise2(x,y,.022,5)+hill-6.5*bank
    m=soil('#6f6a2e','#b8904a',.03);n=N(m);b=m.node_tree.nodes['Principled BSDF']
    ground(hf,m,(-1500,1500),(-60,2600),700,900,1.7)
    # paint river sand and road as vertex-free overlays
    def strip(cx,w,ys,m,dz,wm=None):
        V=[];Fc=[]
        for y in ys:
            c=cx(y);ww=wm(y) if wm else w; e=.5;tx=cx(y+e)-cx(y-e);l=math.hypot(tx,1);nx,ny=1/l,-tx/l
            for q in np.linspace(-1,1,9): px,py=c+nx*ww*q,y+ny*ww*q; V.append((px,py,hf(np.array(px),np.array(py))+dz))
        for i in range(len(ys)-1):
            for j in range(8): a=i*9+j; Fc.append([a,a+1,a+10,a+9])
        return obj('strip',V,Fc,m)
    ys=np.arange(-60,1300,2.); strip(rx,0,ys,fogged(soil('#cdb584','#eedcb2',.1),*F),.12,lambda y:rw(y)*1.55); strip(rd,2.9,ys,fogged(soil('#d9b98a','#ecd3a6',.2),*F),.3)
    fogged(m,*F)
    wm,n,b=mat('water');b.inputs['Base Color'].default_value=lin('#2b6f78');b.inputs['Roughness'].default_value=.06;b.inputs['Specular IOR Level'].default_value=.8;bp=n('ShaderNodeBump',{'Height':n('ShaderNodeTexNoise',{'Vector':n('ShaderNodeTexCoord').outputs['Object'],'Scale':.6,'Detail':4.}).outputs[0],'Strength':.12,'Distance':.2});wm.node_tree.links.new(bp.outputs[0],b.inputs['Normal'])
    V=[];Fc=[]
    for y in ys:
        for q in(-1,1):V.append((rx(y)+4*np.sin(y*.05)+q*rw(y)*.72,y,-4.7))
    for i in range(len(ys)-1):Fc.append([2*i,2*i+1,2*i+3,2*i+2])
    obj('river',V,Fc,fogged(wm,*F))
    lf=fogged(foliage('#3f5a24','#8f9a44',.2),*F);lg=fogged(foliage('#1f4a22','#4f8038',.2),*F);bk=fogged(soil('#4a3523','#7a5a3c',2.),*F)
    A=[acacia(bk,lf,6,5,i,1500,.3) for i in(1,2,3)];G=[acacia(bk,lg,9,5,i,2200,.36) for i in(4,5)]
    k=5200;t=rng.uniform(0,1,k)**1.6;y=-30+1100*t;x=rng.uniform(-1,1,k)*(90+y*.62);ok=(np.abs(x-rx(y))>rw(y)*1.75)&(np.abs(x-rd(y))>7)&(noise2(x,y,.02,9)>-.35);
    for px,py in zip(x[ok],y[ok]):tree(A[int(rng.integers(3))],(px,py,hf(np.array(px),np.array(py))-.1),rng.uniform(.45,1.25))
    for py in np.arange(-40,900,4.5):
        for q in(-1,1):
            if rng.uniform()<.8:
                px=rx(py)+q*(rw(py)*1.7+rng.uniform(0,9));tree(G[int(rng.integers(2))],(px,py,hf(np.array(px),np.array(py))-.2),rng.uniform(.6,1.2))
    cam((0,-75,125),(8,72,0),30)
elif name=='sightings':   # golden hour at the waterhole
    F=('#f0b562',.0042,.75); sd=(.2,1,.2)
    sky([(0,'#ffdf9e'),(.12,'#f9b768'),(.35,'#c98d6c'),(.7,'#6f7f9c'),(1,'#3d5a86')],sd,'#fff2cc','#ffc25a',1.,('#fff0cc','#c08a70'),1.,cov=.52); sunlamp(sd,4.6,'#ffc07a',1.5)
    def hf(x,y): r=np.sqrt((x/15)**2+((y-19)/12.5)**2)+.07*noise2(x,y,.35,2); return .22*noise2(x,y,.08,4)+.25-1.1/(1+np.exp((r-1)*11))
    ground(hf,fogged(soil('#6b4526','#b8854c',.5),*F),(-900,900),(-6,1500),420,620,2.4)
    wm,n,b=mat('w');b.inputs['Base Color'].default_value=lin('#2a3a38');b.inputs['Roughness'].default_value=.03;b.inputs['Specular IOR Level'].default_value=1.;q=n('ShaderNodeTexNoise',{'Vector':n('ShaderNodeMapping',{'Vector':n('ShaderNodeTexCoord').outputs['Object'],'Scale':(.6,2.6,1)}).outputs[0],'Scale':1.6,'Detail':3.}).outputs[0];wm.node_tree.links.new(n('ShaderNodeBump',{'Height':q,'Strength':.07,'Distance':.05}).outputs[0],b.inputs['Normal'])
    obj('water',[(-40,-5,-.12),(40,-5,-.12),(40,45,-.12),(-40,45,-.12)],[[0,1,2,3]],wm)
    gr=fogged(foliage('#96682a','#ecc878',.5),*F);T=[tuft(gr,40,.8,.4,.007,5,.6,True) for _ in range(4)]
    x,y,z=spread(6500,0,3,110,hf);ok=z>.12;scatter(T,list(zip(x[ok],y[ok],z[ok])),.45,1.)
    bk=fogged(soil('#3a2616','#6b4a2e',2.),*F);lf=fogged(foliage('#4a5a22','#9a9a40',.4),*F);A=[acacia(bk,lf,7.5,6,i,10000) for i in(3,5,8)]
    for x,y,k in((-7.5,43,1.05),(11,50,1.1),(-20,58,1.),(24,72,1.2),(2,85,1.),(-34,95,1.2),(-12,120,1.2),(40,130,1.3),(15,150,1.3),(-55,180,1.5),(-5,210,1.4),(60,230,1.5),(30,280,1.6),(-30,290,1.6)):tree(A[int(rng.integers(3))],(x,y,hf(np.array(float(x)),np.array(float(y)))-.1),k)
    g=lambda x,y:float(hf(np.array(float(x)),np.array(float(y))))-.04
    beast('giraffe',(-2.6,33,g(-2.6,33)),math.radians(-20),1.,F);beast('giraffe',(-4.6,36.5,g(-4.6,36.5)),math.radians(205),.92,F)
    hd=fogged(hide('#5a483c','#947a64'),*F);beast('elephant',(3.4,33.5,g(3.4,33.5)),math.radians(-160),1.,skin=hd);beast('elephant',(5.6,36,g(5.6,36)),math.radians(-150),.6,skin=hd)
    cam((0,0,2.1),(0,30,-.9),44,32,4)
elif name=='plan':       # late afternoon, gravel road to the horizon
    F=('#e0a47c',.0022,.7); sd=(-.62,1,.3)
    sky([(0,'#ffd9a8'),(.14,'#f2b088'),(.4,'#8a9cc0'),(1,'#33609c')],sd,'#fff0d0','#ffcf8a',.8,('#fff0dc','#b493a4'),1.,cov=.56);sunlamp(sd,4.8,'#ffca8c',1.2)
    rc=lambda y:2.2*np.sin(y*.022)*np.clip(y/40,0,1)+5*np.sin(y*.009)*np.clip(y/90,0,1)
    hf0=lambda x,y:2.6*np.sin(y*.026+.6)*np.clip((y-12)/60,0,1)+.03*y*np.clip((y-60)/200,0,1)
    def hf(x,y): d=np.abs(x-rc(y));e=1/(1+np.exp(-(d-3.7)*2.2));return hf0(x,y)+e*(.28+.25*noise2(x,y,.09,6))-.035*np.exp(-((d-1.05)/.28)**2)
    m=soil('#8a4a26','#c98450',.6);ground(hf,fogged(m,*F),(-900,900),(-5,1500),900,700,2.4)
    gr=fogged(foliage('#a5752c','#f2d084',.5),*F);gg=fogged(foliage('#6a7a2c','#b8b450',.5),*F);T=[tuft(gr,44,1.,.42,.006,5,.6,True) for _ in range(3)]+[tuft(gg,40,.55,.45,.007,4,.8)]
    x,y,z=spread(8200,0,2.5,130,hf);ok=np.abs(x-rc(y))>4+.35*np.sin(y*3);scatter(T,list(zip(x[ok],y[ok],z[ok])),.5,1.05)
    bk=fogged(soil('#3a2616','#6b4a2e',2.),*F);lf=fogged(foliage('#4a6022','#9aa040',.4),*F);A=[acacia(bk,lf,7.5,6,i,11000) for i in(3,5,8)]
    for x,y,k in((-7.6,25,1.),(9.5,33,1.1),(-13,46,1.1),(17,56,1.1),(-9,75,1.1),(12,86,1.1),(-24,84,1.2),(32,95,1.2),(-16,118,1.2),(24,130,1.3),(-38,140,1.3),(9,165,1.2),(-20,185,1.4),(46,180,1.4),(-60,220,1.5),(28,240,1.5),(-8,260,1.4),(64,290,1.6)):tree(A[int(rng.integers(3))],(x+float(rc(np.array(float(y))))*.8,y,float(hf(np.array(float(x)),np.array(float(y))))-.1),k)
    beast('giraffe',(6.2,46,float(hf(np.array(6.2),np.array(46.)))),math.radians(170),1.,F)
    cam((-.3,0,2.05),(.3,40,3.4),38,28,5)
elif name=='create':     # after gates close: fire at camp under the Milky Way
    F=('#2a2f5e',.004,.35)
    sky([(0,'#3d3a72'),(.12,'#262a5c'),(.45,'#11173c'),(1,'#080c26')],stars=1,strength=1.)
    hf=lambda x,y:.12*noise2(x,y,.12,3)
    ground(hf,fogged(soil('#3a2416','#8a5a34',.8),*F),(-900,900),(-4,1500),260,420,2.6)
    gr=fogged(foliage('#6a4a22','#c99a58',.4),*F);T=[tuft(gr,40,.8,.4,.007,5,.6,True) for _ in range(4)];x,y,z=spread(3800,0,3,90,hf);ok=((x/6.5)**2+((y-13)/6)**2)>1;scatter(T,list(zip(x[ok],y[ok],z[ok])),.45,.95)
    bk=fogged(soil('#2e1d12','#6b4a30',2.),*F);lf=fogged(foliage('#3c4a20','#7c8038',.4),*F);A=[acacia(bk,lf,7.5,6,i,12000) for i in(3,5,8)]
    for x,y,k in((-4.6,20,1.05),(8.5,30,1.1),(-15,42,1.1),(18,55,1.2),(2,75,1.2),(-28,85,1.3),(34,100,1.4),(-8,130,1.4),(14,150,1.5),(-50,160,1.6)):tree(A[int(rng.integers(3))],(x,y,-.1),k,x)
    lg=soil('#1c100a','#4a2c1a',3.)
    for i in range(7):
        a=i/7*6.28;cyl('log',(.42*math.cos(a),13+.42*math.sin(a),.24),.085,1.15,lg,(0,.95,a+math.pi),.0)
    for i in range(17):a=i/17*6.28;o=cyl('st',(1.15*math.cos(a),13+1.15*math.sin(a),.06),.17,.24,soil('#4a4038','#8a7c6c',3.) if i==0 else bpy.data.materials['soil'],(a,.3,a),.07,seg=9)
    fm,n,b=mat('fire');t=fm.node_tree;co=n('ShaderNodeTexCoord').outputs['Object'];z_=n('ShaderNodeSeparateXYZ',{0:co}).outputs[2];lw=n('ShaderNodeLayerWeight',{0:.35}).outputs[1]
    cl=n.ramp(n('ShaderNodeMath',{0:z_,1:.62},operation='MULTIPLY',use_clamp=True).outputs[0],[(0,'#ffd87a'),(.45,'#ff9a2a'),(1,'#ff4a10')]);em=n('ShaderNodeEmission',{0:cl,1:9.});tr=n('ShaderNodeBsdfTransparent');mx=n('ShaderNodeMixShader',{0:n.ramp(lw,[(.1,(0,0,0,1)),(.75,(1,1,1,1))]),1:em.outputs[0],2:tr.outputs[0]});t.links.new(mx.outputs[0],t.nodes['Material Output'].inputs[0])
    P=[]
    for i in range(16):
        a=rng.uniform(0,6.28);r=rng.uniform(0,.32);h=rng.uniform(.7,1.7)*(1.15-r);q=[];ph=rng.uniform(0,6)
        for j in range(12):u=j/11;q.append((r*math.cos(a)*(1-.6*u)+.09*math.sin(u*6+ph)*u,13+r*math.sin(a)*(1-.6*u)+.07*math.cos(u*5+ph)*u,.12+h*u,.15*(math.sin(math.pi*min(u*1.15+.16,1))**.9)*(1-.35*u)+.002))
        P.append(q)
    V,Fc=tubes(P,fm,12);obj('fire',V,Fc,fm)
    P=[(rng.normal(0,.35+.18*h)+.15*h,13+rng.normal(0,.3),1.2+h) for h in rng.exponential(1.1,90)];V=[];Fc=[]
    for p in P:
        b0=len(V);e=.011;V+=[(p[0]-e,p[1],p[2]),(p[0]+e,p[1],p[2]),(p[0],p[1],p[2]+e*2.4)];Fc.append([b0,b0+1,b0+2])
    obj('sparks',V,Fc,simple('sp','#ff9a3a',emit=30),False)
    l=bpy.data.lights.new('f','POINT');l.energy=1500;l.color=lin('#ff8a3a')[:3];l.shadow_soft_size=.35;o=bpy.data.objects.new('f',l);o.location=(0,12.8,1.15);col.objects.link(o)
    cv=simple('canvas','#c9b48a',.9)
    for sx,rz in((-2.7,.95),(2.6,-.9)):
        e=bpy.data.objects.new('ch',None);col.objects.link(e);e.location=(sx,14.2,0);e.rotation_euler=(0,0,rz-math.pi/2);w=wood('cw%d'%sx,'#5a341a','#a87440',facet=.05)
        box('s',(0,0,.48),(.6,.62,.05),cv,.02,(0,.08,0),e);box('b',(-.36,0,.88),(.05,.62,.62),cv,.02,(0,-.25,0),e)
        for yy in(-.34,.34):box('l1',(0,yy,.34),(.05,.05,.95),w,.01,(0,.75,0),e);box('l2',(0,yy,.34),(.05,.05,.95),w,.01,(0,-.75,0),e);box('ar',(0,yy,.72),(.62,.08,.04),w,.01,(0,0,0),e)
    beast('elephant',(9.5,44,0),math.radians(200),1.,skin=fogged(hide('#4a3a30','#8a6f5a'),*F))
    cam((0,0,1.75),(0,14,.35),30,13,3.)
elif name=='birds':      # soft dawn: ground hornbill on a dead leadwood, birds lifting off
    F=('#e0a4a4',.0036,.75); sd=(.3,1,.14)
    sky([(0,'#ffd9b0'),(.14,'#f7b6a8'),(.38,'#b79ac4'),(.7,'#6f93cc'),(1,'#3c6cb0')],sd,'#fff0d8','#ffc89a',.9,('#fff2e4','#c295ae'),1.05,cov=.55);sunlamp(sd,4.2,'#ffc79a',1.5)
    area((-7,-3,7),(0,9,5),5,900,'#ffd9c0')
    hf=lambda x,y:.5*noise2(x,y,.05,3)
    ground(hf,fogged(soil('#6a4a34','#b08860'),*F),(-900,900),(-4,1500),260,420,2.6)
    bk=fogged(soil('#2e2218','#6b5644',2.),*F);lf=fogged(foliage('#4a5a2c','#98985a',.4),*F);A=[acacia(bk,lf,7.5,6,i,10000) for i in(3,5,8)]
    for x,y,k in((-9,42,1.),(10,50,1.1),(-22,66,1.1),(26,75,1.2),(3,90,1.1),(-12,110,1.2),(40,130,1.4),(-45,130,1.4),(14,160,1.4),(-26,200,1.5),(60,220,1.6)):tree(A[int(rng.integers(3))],(x,y,float(hf(np.array(float(x)),np.array(float(y))))-.1),k)
    gr=fogged(foliage('#8a6238','#e2b98a',.5),*F);T=[tuft(gr,44,1.,.42,.007,5,.6,True) for _ in range(4)];x,y,z=spread(5200,0,5,120,hf);scatter(T,list(zip(x,y,z)),.6,1.1)
    dm=wood('dead','#6a5a4c','#c9b8a2',scale=2.,facet=.2,rough=.8)
    P=[[(-5.2,9.4,1.2,.34),(-3.6,9.2,2.35,.27),(-1.9,9.05,3.0,.21),(-.2,9.,3.28,.175),(1.4,8.95,3.42,.13),(2.9,8.8,3.85,.085),(4.2,8.7,4.6,.04)],[(-2.2,9.05,2.92,.14),(-2.5,9.2,3.9,.1),(-3.2,9.3,4.9,.07),(-3.4,9.2,5.9,.035)],[(-2.62,9.2,4.1,.07),(-1.95,9.3,4.7,.045),(-1.7,9.3,5.4,.02)],[(1.7,8.93,3.48,.085),(2.3,9.1,3.2,.06),(3.1,9.2,2.95,.025)],[(2.6,8.85,3.75,.06),(2.75,8.9,4.6,.04),(2.45,8.9,5.3,.018)],[(-3.05,9.3,4.7,.05),(-3.9,9.3,5.1,.035),(-4.6,9.3,5.8,.015)]]
    s2=[]
    for p in P:
        p=np.array(p);q=[]
        for i in range(len(p)-1):
            p0,p1,p2,p3=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
            for t in np.linspace(0,1,7,endpoint=False):q.append(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)+np.r_[rng.normal(0,.012,3),0])
        q.append(p[-1]);s2.append(q)
    V,Fc=tubes(s2,dm,18);obj('perch',V,Fc,dm)

    bm=simple('bd','#2a2433',.9);P=[]
    for i in range(46):t=rng.uniform(0,1);P.append((-9+20*t+rng.normal(0,1.6),34+rng.normal(0,4),11+8.5*t+rng.normal(0,1.3)))
    birds(bm,P,.34)
    cam((0,0,3.1),(0,9,4.45),36,9,2.4)
t=time.time();shot('out/sc_%s_%d.png'%(name,res));print('OK',name,round(time.time()-t),'s',len(bpy.data.objects))
