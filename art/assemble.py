import os,sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__)); R=HERE+'/work/out/'; A=HERE+'/../assets/'
N={'home':0,'map':0,'sightings':0,'plan':0,'create':0,'birds':0}
def scene(n):
    p=R+'sc_%s_1600.png'%n
    if not os.path.exists(p): p=R+'sc_%s_420.png'%n
    m=Image.open(p).convert('RGB').resize((1800,1800),Image.LANCZOS); a=np.asarray(m,np.float32)/255
    # soft bloom around bright light, then a whisper of film grain to stop banding
    hi=Image.fromarray((np.clip(a-.72,0,1)/.28*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(38)); b=np.asarray(hi,np.float32)/255
    a=1-(1-a)*(1-b*.32); g=np.random.default_rng(1).normal(0,.008,a.shape[:2])[...,None]
    l=a.mean(-1,keepdims=True); a=np.clip(l+(a-l)*1.08+g,0,1); return Image.fromarray((a*255).astype(np.uint8))
S={n:scene(n) for n in N}
for n,m in S.items(): m.resize((1600,1600),Image.LANCZOS).save(A+'scenes/%s.webp'%n,quality=82,method=6)
def clean(m):
    'fade the ground shadow out before the edge of the picture'
    a=np.asarray(m,np.float32)/255; h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w]; dark=a[...,:3].max(-1)*a[...,3]<.03
    d=np.sqrt(((x-w*.5)/(w*.47))**2+((y-h*.74)/(h*.2))**2); f=np.clip((1-d)/.55,0,1); f=f*f*(3-2*f)
    sh=dark&(a[...,3]<.985); a[...,3]=np.where(sh,a[...,3]*f*.9,a[...,3]); return Image.fromarray((a*255).astype(np.uint8))
for n in('elephant','leopard','hornbill','truck','marker','book'):
    F=[R+'spin_%s/%02d.png'%(n,i) for i in range(36)]; F=[f if os.path.exists(f) else F[0] for f in F]; ims=[clean(Image.open(f)).resize((440,440),Image.LANCZOS) for f in F]
    sh=Image.new('RGBA',(2640,2640))
    for i,m in enumerate(ims): sh.paste(m,(i%6*440,i//6*440))
    sh.save(A+'figures/%s-spin.webp'%n,quality=80,method=4)
    st=ims[0]; bb=st.getchannel('A').point(lambda v:255 if v>150 else 0).getbbox(); p=22; bb=(max(bb[0]-p,0),max(bb[1]-p,0),min(bb[2]+p,440),min(bb[3]+p,440)); st.crop(bb).save(A+'figures/%s.webp'%n,quality=88)
# jigsaw: cut the waterhole scene into real interlocking pieces, a few not yet in place
W,H=960,600; C,Rw=6,4; pc=W//C//1; src=S['sightings'].crop((330,400,1530,1150)).resize((W*2,H*2),Image.LANCZOS); W*=2;H*=2; cw,ch=W//C,H//Rw
rng=np.random.default_rng(4); ex=rng.choice([-1,1],(Rw,C+1)); ey=rng.choice([-1,1],(Rw+1,C)); r=int(ch*.13)
bd=Image.new('RGB',(W,H),(38,27,34)); bd=Image.blend(bd,src,.12); out=[(0,1),(1,4),(2,2),(3,5),(3,3)]
def piece(i,j):
    m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m);x0,y0=j*cw,i*ch;d.rectangle((x0,y0,x0+cw-1,y0+ch-1),fill=255)
    def k(cx,cy,v): d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=v)
    o=int(r*.72)
    if j>0: s=ex[i,j]; k(x0+s*o*-1,y0+ch//2,255 if s==1 else 0) if s==1 else k(x0+o,y0+ch//2,0)
    if j<C-1: s=ex[i,j+1]; k(x0+cw-o,y0+ch//2,0) if s==1 else k(x0+cw+o,y0+ch//2,255)
    if i>0: s=ey[i,j]; k(x0+cw//2,y0-o,255) if s==1 else k(x0+cw//2,y0+o,0)
    if i<Rw-1: s=ey[i+1,j]; k(x0+cw//2,y0+ch-o,0) if s==1 else k(x0+cw//2,y0+ch+o,255)
    return m
def stamp(i,j,dx=0,dy=0,rot=0,lift=5):
    global bd
    m=piece(i,j); im=src.copy(); e=np.asarray(m.filter(ImageFilter.GaussianBlur(3)),np.float32); gx=(np.roll(e,-3,1)-np.roll(e,3,1))+(np.roll(e,-3,0)-np.roll(e,3,0)); a=np.asarray(im,np.float32)+np.clip(gx,-160,160)[...,None]*.3; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    c=(j*cw+cw//2,i*ch+ch//2); t=dict(resample=Image.BICUBIC,center=c,translate=(dx,dy)); im=im.rotate(rot,**t); m=m.rotate(rot,**t)
    sh=m.filter(ImageFilter.GaussianBlur(lift)).point(lambda v:int(v*.6)); bd.paste((8,4,8),(lift,int(lift*1.4)),sh.crop((0,0,W-lift,H-int(lift*1.4)))); bd.paste(im,(0,0),m)
for i in range(Rw):
    for j in range(C):
        if (i,j) not in out: stamp(i,j)
stamp(1,4,60,-50,-14,22); stamp(2,2,-70,46,17,22); stamp(3,5,-40,-30,9,22)
bd.resize((960,600),Image.LANCZOS).save(A+'scenes/jigsaw.webp',quality=84)
# paint by number: left painted, right still blank with outlines and numbers
from PIL import ImageFont
g=S['home'].crop((250,480,1530,1280)).resize((640,400),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).quantize(11,kmeans=3,dither=Image.Dither.NONE)
from skimage import measure,morphology
from scipy import ndimage as nd
L=np.asarray(Image.fromarray(np.asarray(g)).filter(ImageFilter.ModeFilter(9))).copy(); pal=np.array(g.getpalette()[:33]).reshape(-1,3)
for _ in range(2):
    lab=measure.label(L,connectivity=1,background=-1); big=morphology.remove_small_objects(lab,max_size=90)>0
    idx=nd.distance_transform_edt(~big,return_distances=False,return_indices=True); L=L[tuple(idx)]
Z=np.asarray(Image.fromarray(L).resize((1920,1200),Image.NEAREST).filter(ImageFilter.ModeFilter(7))); ed=(Z!=np.roll(Z,1,0))|(Z!=np.roll(Z,1,1)); ed=nd.binary_dilation(ed,iterations=1)
paint=pal[Z].astype(np.float32); blank=np.full_like(paint,250.)*np.array([1,.985,.945]); blank=np.where(ed[...,None],[150,132,124],blank); y,x=np.mgrid[0:1200,0:1920]; cut=1010+70*np.sin(y*.006+.4)+26*np.sin(y*.021)-.28*(y-600); br=np.random.default_rng(2).normal(0,1,(1200,1)); br=nd.gaussian_filter1d(br,5,axis=0)*46
im=Image.fromarray(np.where((x<cut+br)[...,None],paint,blank).astype(np.uint8)); d=ImageDraw.Draw(im); lab=measure.label(Z,connectivity=1,background=-1); fo=ImageFont.truetype(HERE+'/../node_modules/@expo-google-fonts/overpass/600SemiBold/Overpass_600SemiBold.ttf',34)
for p in measure.regionprops(lab):
    if p.area<1500: continue
    dt=nd.distance_transform_edt(np.pad(p.image,1)); dt=dt[1:-1,1:-1]*(x[p.slice]>cut[p.slice]+70); a,b=np.unravel_index(dt.argmax(),dt.shape)
    if dt.max()>15: cy,cx=a+p.bbox[0],b+p.bbox[1]; d.text((cx,cy),str(int(Z[cy,cx])+1),fill=(120,100,94),font=fo,anchor='mm')
im.resize((960,600),Image.LANCZOS).save(A+'scenes/paint.webp',quality=86)
# app icon, favicon, splash, Android layers
def icon(px,figure=.98,bg=True):
    c=S['home'].crop((420,60,1320,960)).resize((px,px),Image.LANCZOS).filter(ImageFilter.GaussianBlur(px*.012)) if bg else Image.new('RGBA',(px,px))
    f=clean(Image.open(R+'icon.png')); k=int(px*figure); f=f.resize((k,k),Image.LANCZOS); c=c.convert('RGBA'); c.alpha_composite(f,((px-k)//2,int((px-k)*.5))); return c
if os.path.exists(R+'icon.png'):
    icon(1024).convert('RGB').save(A+'icon.png'); icon(256).convert('RGB').resize((64,64),Image.LANCZOS).save(A+'favicon.png'); icon(1024,.95,False).save(A+'splash-icon.png')
    icon(1024,.68,False).save(A+'android-icon-foreground.png'); S['home'].crop((420,60,1320,960)).resize((1024,1024)).filter(ImageFilter.GaussianBlur(14)).save(A+'android-icon-background.png')
    m=icon(1024,.68,False).getchannel('A').point(lambda v:255 if v>200 else 0); w=Image.new('RGBA',(1024,1024),(255,255,255,0)); w.putalpha(m); w.save(A+'android-icon-monochrome.png')
os.system('du -ch %sscenes/* %sfigures/* | sort -k2'%(A,A))
