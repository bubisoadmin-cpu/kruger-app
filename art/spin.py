import sys; from lib import *
n=sys.argv[1]; k=int(sys.argv[2]); px=int(sys.argv[3]); only=int(sys.argv[4]) if len(sys.argv)>4 else None
s=reset(px,px,28,transparent=True,look='AgX - Medium High Contrast',exposure=.35); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
o=loadany(n)
# radius of the scene, turning centre, middle height, camera distance factor
r,cx,mid,d={'elephant':(3.3,.45,1.62,4.),'leopard':(2.2,-.4,.92,3.75),'hornbill':(1.85,.02,1.06,4.),'truck':(2.3,0,1.08,3.95),'marker':(1.9,0,1.08,4.),'book':(2.1,0,1.3,4.)}[n]
p=bpy.data.objects.new('p',None); s.collection.objects.link(p); o.parent=p; o.location.x-=cx
studio(r)
bpy.ops.mesh.primitive_circle_add(vertices=64,radius=r*1.05,fill_type='NGON',location=(0,0,-.005)); bpy.context.object.is_shadow_catcher=True
cam((0,-r*d,mid+r*1.0),(0,0,mid),72)
import os; os.makedirs(R+'out/spin_'+n,exist_ok=True)
for i in range(k) if only is None else [only]:
    p.rotation_euler=(0,0,math.radians(-28)+i/k*2*math.pi); shot('out/spin_%s/%02d.png'%(n,i))
print('OK')
