import sys; from lib import *
s=reset(1024,1024,48,transparent=True,look='AgX - Medium High Contrast',exposure=.45); s.render.image_settings.color_mode='RGBA'
load('elephant').location.x=-.62; studio(3.3); cam((3.4,-11.4,3.0),(0,0,1.66),88); shot('out/icon.png')
