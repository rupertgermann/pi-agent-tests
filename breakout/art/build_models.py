"""Author AFTERGLOW's meshes in Blender and export a self-contained GLB library.
No downloaded assets. Run with Blender --background --python art/build_models.py.
Blender Z-up becomes glTF Y-up; all gameplay roots have a centered origin.
"""
import bpy
import math
import json
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'assets'
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for data in list(bpy.data.materials):
    bpy.data.materials.remove(data)


def material(name, color, metal=0.0, rough=.4, emission=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if emission:
        p.inputs['Emission Color'].default_value = (*color, 1)
        p.inputs['Emission Strength'].default_value = emission
    return m

M = {
    'Hull': material('Hull • powder-coated graphite', (.055, .075, .095), .6, .34),
    'Rubber': material('Rubber • recessed gaskets', (.012, .02, .027), .1, .8),
    'Alloy': material('Alloy • machined edges', (.4, .49, .55), .86, .24),
    'Ivory': material('Ivory • ceramic enamel', (.75, .86, .84), .28, .22),
    'Signal': material('Signal', (.16, .95, .69), .3, .23, 2.4),
    'Amber': material('Amber • warning lamps', (1, .36, .065), .25, .3, 2),
    'Ink': material('Ink • silkscreen', (.24, .34, .39), .2, .65),
    'Floor': material('Floor • satin carbon', (.037, .058, .073), .55, .48),
}
roots = []
parts = []


def begin(name):
    global parts
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    roots.append(root)
    parts = []
    return root


def finish(root):
    # Collapse disconnected authored parts by material. Detail without hundreds
    # of browser draw calls; source geometry remains editable in Edit Mode.
    buckets = {}
    for obj in parts:
        key = obj.data.materials[0].name
        buckets.setdefault(key, []).append(obj)
    for key, objects in buckets.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.object.join()
        obj = bpy.context.object
        obj.name = root.name + '__' + key.split(' •')[0]
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        obj.parent = root
    return root


def mesh(name, verts, faces, mat, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(M[mat])
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel:
        mod = obj.modifiers.new('Machined edge radius', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # Weighted normals keep broad faces clean while retaining bevel highlights.
    mod = obj.modifiers.new('Face-weighted normals', 'WEIGHTED_NORMAL')
    mod.keep_sharp = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)
    parts.append(obj)
    return obj


def plate(name, outline, z, height, mat, bevel=.025):
    # Mirrored wings must retain outward winding (front-side GLB materials).
    area = sum(outline[i][0]*outline[(i+1)%len(outline)][1] - outline[(i+1)%len(outline)][0]*outline[i][1] for i in range(len(outline)))
    if area < 0:
        outline = list(reversed(outline))
    n = len(outline)
    verts = [(x, y, z) for x, y in outline] + [(x, y, z + height) for x, y in outline]
    faces = [tuple(range(n-1, -1, -1)), tuple(range(n, 2*n))]
    faces += [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)]
    return mesh(name, verts, faces, mat, bevel)


def box(name, pos, size, mat, bevel=.025):
    x, y, z = pos
    w, d, h = size
    return plate(name, [(x-w/2,y-d/2),(x+w/2,y-d/2),(x+w/2,y+d/2),(x-w/2,y+d/2)], z-h/2, h, mat, bevel)


def cylinder(name, pos, radius, depth, mat, vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(M[mat])
    bevel = obj.modifiers.new('Rounded rim', 'BEVEL')
    bevel.width = min(.018, radius / 4)
    bevel.segments = 2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    parts.append(obj)
    return obj


def torus(name, pos, radius, thickness, mat, rotation=(0,0,0), segments=32):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thickness,
        major_segments=segments, minor_segments=6, location=pos, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(M[mat])
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    parts.append(obj)
    return obj


def cut_rect(w, d, cut):
    x, y = w/2, d/2
    return [(-x+cut,-y),(x-cut,-y),(x,-y+cut),(x,y-cut),(x-cut,y),(-x+cut,y),(-x,y-cut),(-x,-y+cut)]

# Hero paddle: tapered interceptor, broad ceramic strike-face, metal wings,
# exposed cooling vanes, recessed power cell and two luminous thrusters.
r = begin('Paddle')
plate('tapered chassis', [(-1.22,-.24),(-.98,-.38),(.98,-.38),(1.22,-.24),(1.08,.24),(.72,.38),(-.72,.38),(-1.08,.24)], .06, .26, 'Hull', .07)
plate('ceramic strike plate', [(-1.14,.05),(-.95,.29),(.95,.29),(1.14,.05),(1.05,-.08),(-1.05,-.08)], .32, .095, 'Ivory', .035)
box('strike rail', (0,.29,.29), (1.88,.07,.1), 'Signal', .024)
for side in [-1,1]:
    plate('alloy stabilizer', [(side*.86,-.3),(side*1.2,-.22),(side*1.28,.18),(side*1.12,.29),(side*.93,.19)], .12,.22,'Alloy',.025)
    box('thruster', (side*.78,-.32,.26), (.34,.09,.10), 'Signal', .018)
    for i in range(4):
        box('cooling vane', (side*(.46+i*.085),-.19,.39), (.032,.21,.04), 'Alloy', .006)
    cylinder('fastener', (side*1.1,.12,.375), .035,.02,'Rubber',12)
box('recessed reactor', (0,-.18,.345), (.57,.27,.1),'Rubber',.035)
box('reactor lens', (0,-.18,.41), (.35,.13,.04),'Signal',.02)
for x in [-.15,0,.15]:
    box('status ticks', (x,.13,.426), (.06,.07,.008),'Ink',.002)
finish(r)

# Three distinguishable brick shells, not runtime boxes. Every mesh is built
# at unit XY footprint, so the arcade collision proxy matches its perimeter.
for variant in range(3):
    r = begin(['BrickStandard','BrickSplit','BrickArmored'][variant])
    plate('gasket', cut_rect(.99,.97,.12), .03,.075,'Rubber',.025)
    plate('metal cradle', cut_rect(1,1,.11), .105,.19,'Alloy',.035)
    if variant == 0:
        plate('enamel cap', cut_rect(.91,.84,.13), .27,.14,'Ivory',.025)
        plate('energy inset', cut_rect(.77,.56,.10), .415,.026,'Signal',.01)
        box('dividing seam',(0,0,.445),(.022,.57,.015),'Rubber',.003)
    elif variant == 1:
        for side in [-1,1]:
            plate('angled energy bank', [(side*.05,-.34),(side*.34,-.34),(side*.43,-.18),(side*.35,.32),(side*.05,.22)], .29,.14,'Signal',.025)
        box('spine',(0,0,.32),(.1,.79,.17),'Hull',.015)
        for y in [-.2,0,.2]:
            box('spine node',(0,y,.419),(.055,.08,.025),'Ivory',.008)
    else:
        plate('armored ceramic',cut_rect(.94,.88,.18),.29,.13,'Ivory',.025)
        plate('core aperture',cut_rect(.62,.52,.13),.43,.04,'Signal',.008)
        for x in [-.32,.32]:
            box('armor strap',(x,0,.48),(.105,.89,.075),'Hull',.013)
        box('center lock',(0,0,.49),(.25,.13,.065),'Alloy',.01)
    for x in [-.38,.38]:
        for y in [-.36,.36]:
            cylinder('hex socket',(x,y,.43),.027,.016,'Hull',6)
    for x in [-.23,-.13,.13,.23]:
        box('front cooling slit',(x,-.491,.21),(.055,.015,.035),'Rubber',.003)
    finish(r)

r = begin('Ball')
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=.17)
obj=bpy.context.object
obj.name='polished ceramic orb'
obj.data.materials.append(M['Ivory'])
for p in obj.data.polygons: p.use_smooth=True
parts.append(obj)
torus('equatorial conductor',(0,0,0),.172,.012,'Signal')
torus('meridian rim',(0,0,0),.173,.009,'Alloy',(math.pi/2,0,0))
finish(r)

# Four pickups with recognizable geometry: wide wings, three cores, clock
# spokes and shield crest. Core color is assigned per effect by the renderer.
for kind in ['Wide','Multi','Slow','Shield']:
    r=begin('Pickup'+kind)
    if kind=='Shield':
        outline=[(-.27,.25),(.27,.25),(.24,-.12),(0,-.34),(-.24,-.12)]
        plate('shield frame',outline,0,.09,'Alloy',.025)
        plate('shield ceramic',[(x*.79,y*.79) for x,y in outline],.09,.06,'Signal',.02)
        box('shield spine',(0,-.02,.17),(.035,.36,.025),'Ivory',.008)
    else:
        torus('alloy cage',(0,0,.08),.27,.036,'Alloy',segments=24)
        cylinder('backplate',(0,0,.015),.235,.05,'Hull',24)
        if kind=='Wide':
            for side in [-1,1]:
                plate('expansion wing',[(side*.07,-.1),(side*.37,-.1),(side*.43,0),(side*.37,.1),(side*.07,.1)],.09,.085,'Signal',.014)
            box('central actuator',(0,0,.12),(.1,.3,.14),'Ivory',.02)
        elif kind=='Multi':
            for x,y in [(-.13,-.08),(.13,-.08),(0,.14)]:
                cylinder('three plasma cells',(x,y,.1),.086,.13,'Signal',16)
        else:
            cylinder('chronometer lens',(0,0,.07),.18,.07,'Signal',24)
            for i in range(8):
                a=i*math.tau/8
                box('clock index',(.21*math.cos(a),.21*math.sin(a),.13),(.027,.027,.02),'Ivory',.004)
            box('long hand',(0,.055,.15),(.026,.15,.025),'Hull',.004)
            box('short hand',(.055,0,.15),(.13,.026,.025),'Hull',.004)
    finish(r)

# Full cabinet: carbon inlay, segmented bumpers, ribs, screws, status lamps,
# fan grilles, rear service deck and a low front sill (doesn't hide lost balls).
r=begin('Arena')
plate('outer cabinet',cut_rect(19.3,15.8,.55),-.85,.65,'Hull',.15)
plate('machined perimeter',cut_rect(18.95,15.5,.48),-.22,.18,'Alloy',.065)
plate('carbon playing surface',cut_rect(18.25,14.65,.22),-.12,.10,'Floor',.05)
for x in [-9.2,9.2]:
    box('bumper rail',(x,0,.16),(.34,14.6,.42),'Hull',.07)
    box('rail light guide',(x*.977,0,.34),(.05,14.15,.045),'Signal',.018)
    for y in range(-6,7):
        box('rail rib',(x,y,.38),(.42,.052,.065),'Alloy',.012)
        cylinder('rail screw',(x,y+.25,.389),.041,.025,'Rubber',8)
    for y in [-5.5,0,5.5]:
        box('service hatch',(x*.982,y,.1),(.09,.6,.16),'Rubber',.01)
box('rear bumper',(0,7.35,.2),(18.45,.34,.48),'Hull',.075)
box('rear light guide',(0,7.16,.38),(17.5,.04,.04),'Signal',.012)
box('front sill',(0,-7.53,-.05),(18.4,.36,.16),'Hull',.06)
for x in [-7.8,7.8]:
    cylinder('fan rim',(x,7.65,.01),.28,.055,'Rubber',32)
    for i in range(5):
        box('fan grille',(x-.16+i*.08,7.65,.05),(.025,.34,.025),'Alloy',.004)
    for i in range(3):
        box('diagnostic LED',(x+(-.18+i*.18),-7.53,.05),(.08,.09,.025),'Amber',.009)
# Panel seams and engraved range ticks, not a distracting neon floor grid.
for x in [-6,-3,0,3,6]:
    box('floor seam',(x,0,-.011),(.015,14.1,.007),'Rubber',.002)
for y in [-4.8,0,4.8]:
    box('floor seam',(0,y,-.011),(17.8,.018,.007),'Rubber',.002)
for side in [-1,1]:
    for i in range(20):
        box('range tick',(side*8.5,-6.6+i*.68,.0),(.16 if i%5 else .3,.025,.008),'Ink',.002)
finish(r)

# Export the library centered; glTF children inherit identity root transforms.
bpy.ops.object.select_all(action='DESELECT')
for root in roots:
    root.select_set(True)
    for obj in root.children: obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'afterglow.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
manifest=[]
for r in roots:
    tris=0
    for o in r.children:
        o.data.calc_loop_triangles()
        tris+=len(o.data.loop_triangles)
    manifest.append({'name':r.name,'meshes':len(r.children),'triangles':tris})
(OUT/'models.json').write_text(json.dumps({'generator':'Blender '+bpy.app.version_string,'assets':manifest},indent=2)+'\n')

# Save an inspectable source scene with the small assets arranged beside arena.
for i,r in enumerate(roots):
    if r.name!='Arena': r.location=(13+(i%3)*3, -5+(i//3)*3, 0)
world=bpy.data.worlds.new('Studio') if not bpy.data.worlds else bpy.data.worlds[0]
bpy.context.scene.world=world
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.08,.1,.14,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.45
bpy.ops.object.light_add(type='AREA',location=(2,-4,16))
bpy.context.object.name='Studio key'
bpy.context.object.data.energy=2400
bpy.context.object.data.shape='DISK'
bpy.context.object.data.size=12
bpy.ops.object.camera_add(location=(25,-26,30))
camera=bpy.context.object
camera.rotation_euler=(Vector((5,0,0))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO'
camera.data.ortho_scale=37
bpy.context.scene.camera=camera
bpy.context.scene.render.engine='CYCLES'
bpy.context.scene.cycles.samples=32
bpy.context.scene.render.resolution_x=1400
bpy.context.scene.render.resolution_y=1000
bpy.context.scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'afterglow.blend'))
print('AFTERGLOW assets:',json.dumps(manifest))
