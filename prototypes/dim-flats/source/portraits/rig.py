# Builds a drone from simple parts in Blender and renders what the painter needs: normals, position, part numbers, light and shade.
import bpy,math,json,sys,os,numpy as np
from mathutils import Vector,Matrix,Euler
PARTS=[]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); PARTS.clear()
def mat():
    m=bpy.data.materials.get('w') or bpy.data.materials.new('w'); m.use_nodes=True; n=m.node_tree.nodes; b=n.get('Principled BSDF')
    if b: n.remove(b); d=n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(1,1,1,1); m.node_tree.links.new(d.outputs[0],n['Material Output'].inputs[0])
    return m
ROOT=None
def reg(o,kind,smooth=True,bevel=0,seg=3,line=1.,parent=True,**kw):
    o.data.materials.clear(); o.data.materials.append(mat())
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(35)
    for p in o.data.polygons if hasattr(o.data,'polygons') else []: p.use_smooth=smooth
    PARTS.append(dict(o=o,kind=kind,line=line,**kw)); o.pass_index=len(PARTS); return o
def place(o,loc,rot,scale=(1,1,1)):
    o.location=loc; o.rotation_euler=Euler([math.radians(a) for a in rot]); o.scale=scale
def box(size,loc,kind,rot=(0,0,0),bevel=.04,**k):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.data.transform(Matrix.Diagonal((*size,1))); place(o,loc,rot); return reg(o,kind,bevel=bevel,**k)
def cyl(r,h,loc,kind,rot=(0,0,0),bevel=.03,r2=None,v=72,**k):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h); o=bpy.context.object; place(o,loc,rot); return reg(o,kind,bevel=bevel,**k)
def ball(r,loc,kind,scale=(1,1,1),rot=(0,0,0),**k):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=r); o=bpy.context.object; o.data.transform(Matrix.Diagonal((*scale,1))); place(o,loc,rot); return reg(o,kind,**{**k,'R':r,'flat':list(scale).index(min(scale))})
def ring(R,r,loc,kind,rot=(0,0,0),**k):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=24); o=bpy.context.object; place(o,loc,rot); return reg(o,kind,**k)
def tube(pts,rad,kind,res=18,**k): # a bent pipe or horn. rad: one radius for each point
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=12; c.resolution_u=res; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=min(4,len(pts))
    for p,q,r in zip(s.points,pts,rad if hasattr(rad,'__len__') else [rad]*len(pts)): p.co=(*q,1); p.radius=r
    o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); return reg(bpy.context.object,kind,**k)
def cut(o,how,by): # boolean: by is a part that is only a tool
    PARTS[:]=[p for p in PARTS if p['o'] is not by]
    for i,p in enumerate(PARTS): p['o'].pass_index=i+1
    m=o.modifiers.new('x','BOOLEAN'); m.operation=how; m.object=by; m.solver='EXACT'; by.hide_render=True; return o
def group(parts,rot=(0,0,0),loc=(0,0,0),pivot=(0,0,0)):
    M=Matrix.Translation(Vector(loc))@Matrix.Translation(Vector(pivot))@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@Matrix.Translation(-Vector(pivot))
    bpy.context.view_layer.update()
    for o in parts: o.matrix_world=M@o.matrix_world
def rivets(points,r,kind='bolt',**k): return [ball(r,p,kind,line=.7,**k) for p in points]
def shoot(name,yaw=35,pitch=8,roll=0,size=1536,lens=75,sun=(-.55,-.7,.9),fit=1.1,samples=12,cam_=None):
    sc=bpy.context.scene; objs=[p['o'] for p in PARTS]; tools=[o for o in bpy.data.objects if o.hide_render]
    group([o for o in objs+tools],rot=(0,0,0)); R=Euler((0,math.radians(roll),0)).to_matrix().to_4x4()@Euler((math.radians(pitch),0,0)).to_matrix().to_4x4()@Euler((0,0,math.radians(yaw))).to_matrix().to_4x4()
    bpy.context.view_layer.update()
    for o in objs+tools: o.matrix_world=R@o.matrix_world
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); P=[]
    for o in objs:
        e=o.evaluated_get(dg); me=e.to_mesh(); a=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',a); a=a.reshape(-1,3); M=np.array(o.matrix_world); P.append(a@M[:3,:3].T+M[:3,3]); e.to_mesh_clear()
    P=np.concatenate(P); cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.lens=lens; cd.sensor_width=36
    D=(P.max(0)-P.min(0)).max()*lens/36*fit+P[:,1].max()*0; cx=cz=0
    for _ in range(8): # centre the outline in the picture
        u=(P[:,0]-cx)/(P[:,1]+D); v=(P[:,2]-cz)/(P[:,1]+D); cx+=(u.max()+u.min())/2*D; cz+=(v.max()+v.min())/2*D; s=max(u.max()-u.min(),v.max()-v.min())/2*lens/18; D*=s*fit
    if cam_: cx,D,cz=cam_ # the same camera for every step of a movement
    cam.location=(cx,-D,cz); cam.rotation_euler=(math.pi/2,0,0); ld=bpy.data.lights.new('s','SUN'); ld.energy=math.pi; ld.angle=.06; l=bpy.data.objects.new('s',ld); sc.collection.objects.link(l); l.rotation_euler=(-Vector(sun)).to_track_quat('-Z','Y').to_euler()
    sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_adaptive_sampling=False; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=.01
    vl=sc.view_layers[0]; vl.use_pass_normal=vl.use_pass_position=vl.use_pass_object_index=vl.use_pass_diffuse_direct=vl.use_pass_ambient_occlusion=True
    w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.55; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=size; sc.render.resolution_percentage=100
    im=sc.render.image_settings
    try: im.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'; sc.render.filepath=f'/tmp/port-{name}.exr'; sc.render.use_file_extension=True; bpy.ops.render.render(write_still=True)
    json.dump(dict(cam=list(cam.location),parts=[dict({k:v for k,v in p.items() if k!='o'},inv=[list(r) for r in p['o'].matrix_world.inverted()]) for p in PARTS]),open(f'/tmp/port-{name}.json','w'))
