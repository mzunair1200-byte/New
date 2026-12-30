"""Original KODE architectural prototype. Run from the repo root with:
   blender -b -t 8 --python scripts/create_monolith.py

Exports the same beveled mesh geometry used in the web scene, and renders its
opening camera composition. No external models, textures or HDRIs are used.
"""
import bpy
import bmesh
import math
import random
from mathutils import Vector, noise
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "frontend/public/models"
RENDERS = ROOT / "frontend/public/renders"
MODELS.mkdir(parents=True, exist_ok=True)
RENDERS.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, rgb, roughness, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Metallic"].default_value = metallic
    m.diffuse_color = (*rgb, 1)
    return m

stone = material("Graphite cast stone", (0.10, 0.092, 0.082), 0.76, 0.05)
edge = material("Honed bevel", (0.15, 0.135, 0.116), 0.43, 0.28)
floor = material("Polished charcoal floor", (0.065, 0.067, 0.068), 0.36, 0.16)
wall = material("Obsidian gallery", (0.055, 0.054, 0.051), 0.89)
trim = material("Dark bronze", (0.12, 0.087, 0.06), 0.39, 0.55)
warm = material("Ember light beyond", (0.8, 0.29, 0.09), 0.94)
p = warm.node_tree.nodes.get("Principled BSDF")
p.inputs["Emission Color"].default_value = (0.85, 0.30, 0.10, 1)
p.inputs["Emission Strength"].default_value = 1.6

# Authored, tileable-looking fine stone mottling. Exported with the GLB as
# the base color texture. No protected or externally sourced imagery.
size = 256
tex = bpy.data.images.new("KODE Stone grain", width=size, height=size, alpha=True)
rng = random.Random(14)
pixels = []
for j in range(size):
    for i in range(size):
        v = noise.fractal(Vector((i / 51, j / 51, 2.7)), 0.75, 2.0, 3)
        a = max(0.19, min(0.41, 0.30 + 0.045 * v + rng.uniform(-0.018, 0.018)))
        pixels.extend((a, a * 0.97, a * 0.94, 1.0))
tex.pixels.foreach_set(pixels)
tex.update()
tex.pack()
nodes, links = stone.node_tree.nodes, stone.node_tree.links
image = nodes.new("ShaderNodeTexImage")
image.image = tex
links.new(image.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"])

def cube(name, center, dims, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.object
    o.name = name
    o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    if bevel:
        m = o.modifiers.new("Machined edges", "BEVEL")
        m.width = bevel
        m.segments = 3
        m.limit_method = "ANGLE"
    return o

# Logo silhouette translated directly from the approved vector. In this
# architectural version the three independent pieces are 1.6 m thick.
def piece(name, points, depth=1.6):
    xy = [(3.6 + (x - 50) * 0.092, 0.26 + (92 - y) * 0.092) for x, y in points]
    cx = sum(x for x, z in xy) / len(xy)
    cz = sum(z for x, z in xy) / len(xy)
    n = len(xy)
    verts = [(x - cx, y, z - cz) for y in (-depth/2, depth/2) for x, z in xy]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2*n)))]
    faces += [(i, (i+1) % n, (i+1) % n + n, i+n) for i in range(n)]
    mesh = bpy.data.meshes.new(name + " geometry")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = (cx, 0, cz)
    mesh.materials.append(stone)
    mesh.materials.append(edge)
    uv = mesh.uv_layers.new(name="Stone UV")
    for polygon in mesh.polygons:
        for idx in polygon.loop_indices:
            co = mesh.vertices[mesh.loops[idx].vertex_index].co
            if abs(polygon.normal.y) > 0.7:
                u, v = co.x, co.z
            elif abs(polygon.normal.x) > 0.7:
                u, v = co.y, co.z
            else:
                u, v = co.x, co.y
            uv.data[idx].uv = (u / 3.5, v / 3.5)
    bevel = obj.modifiers.new("Honed corners", "BEVEL")
    bevel.width = 0.055
    bevel.segments = 3
    bevel.material = 1
    bevel.limit_method = "ANGLE"
    bevel.harden_normals = True
    return obj

piece("Spine", [(9,8),(35,8),(35,92),(9,92)])
piece("Upper", [(37,34),(60,8),(94,8),(94,10),(60,49)])
piece("Lower", [(37,66),(60,92),(94,92),(94,90),(60,51)])

# Gallery: deliberately asymmetric, quiet left side, and a warm architectural
# opening deep behind the sculpture. All are modeled solids, not a wallpaper.
cube("Raised foundation", (3.6, 0, 0.13), (10.8, 5.0, 0.26), trim, 0.045)
cube("Foundation inset", (3.6, 0, 0.035), (11.2, 5.35, 0.07), wall, 0.018)
cube("Gallery floor", (0, 6, -0.17), (54, 76, 0.32), floor, 0.02)
cube("West gallery wall", (-11.5, 9.8, 7.1), (21, 1.7, 14.2), wall, 0.05)
cube("East gallery wall", (10.9, 9.8, 7.1), (14.8, 1.7, 14.2), wall, 0.05)
cube("Lintel", (1.65, 9.8, 12.9), (5.0, 1.7, 2.6), wall, 0.05)
cube("Ember chamber", (1.65, 20.0, 5.9), (14, 0.3, 13), warm)
cube("West return", (-20, 0, 7), (0.6, 40, 14), wall, 0.04)
cube("East return", (19, 0, 7), (0.6, 40, 14), wall, 0.04)
# Slim, floor-flush joint lines: visual scale without a decorative grid.
for i in range(-4, 5):
    cube(f"Floor joint {i}", (i * 4, 0, -0.006), (0.018, 42, 0.004), wall)

# Export only mesh objects before the cinematic lighting is added. The browser
# lights the model itself and moves the named pieces separately.
bpy.ops.object.select_all(action='DESELECT')
for obj in scene.objects:
    if obj.type == "MESH":
        obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(MODELS / "kode-monolith.glb"),
    export_format="GLB", use_selection=True, export_apply=True,
    export_yup=True, export_materials="EXPORT", export_cameras=False,
    export_lights=False,
)

def area(name, pos, target, watts, color, size, size_y=None):
    data = bpy.data.lights.new(name, type="AREA")
    data.energy, data.color, data.size = watts, color, size
    if size_y is not None:
        data.shape = "RECTANGLE"
        data.size_y = size_y
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()

scene.world = bpy.data.worlds.new("Obsidian ambient")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.17, 0.17, 0.17, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.25
area("Large cool key", (-5, -8, 12), (3.5, 0, 3.2), 3800, (0.87, 0.91, 1.0), 7)
area("Ember edge", (9, 4, 8), (3.0, 0, 3.8), 6800, (1.0, 0.45, 0.18), 4.5, 7)
area("Gallery wash", (-6, 7, 9), (-2, 2, 0), 1600, (1.0, 0.65, 0.36), 6)
area("Subtle face fill", (5, -12, 5), (3.5, 0, 3.5), 900, (1.0, 0.92, 0.8), 9)

data = bpy.data.cameras.new("Opening camera")
cam = bpy.data.objects.new("Opening camera", data)
scene.collection.objects.link(cam)
cam.location = (-1.9, -20, 3.25)
cam.rotation_euler = (Vector((-1.9, 0, 3.7)) - cam.location).to_track_quat("-Z", "Y").to_euler()
data.sensor_fit = "VERTICAL"
data.angle = math.radians(38)
scene.camera = cam

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.render.resolution_x = 1280
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 87
scene.render.filepath = str(RENDERS / "kode-monolith.webp")
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
bpy.ops.render.render(write_still=True)
