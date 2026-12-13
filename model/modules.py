from pathlib import Path
from mathutils import Vector
import bpy

root = Path(__file__).resolve().parent
studio = bpy.context.scene
studio.name = '01    夜燕 07  |  Rider'
studio.render.filepath = '//Rider.png'


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def frame(scene, title, center, width, view):
    lens = bpy.data.cameras.new(title)
    camera = bpy.data.objects.new(title, lens)
    scene.collection.objects.link(camera)
    lens.type = 'ORTHO'
    lens.ortho_scale = width
    camera.location = Vector(center) + Vector(view)
    look_at(camera, center)
    return camera


def light(scene, name, position, color, power):
    source = bpy.data.lights.new(name, 'AREA')
    source.shape = 'RECTANGLE'
    source.size = 46
    source.size_y = 5
    source.energy = power
    source.color = color
    lamp = bpy.data.objects.new(name, source)
    scene.collection.objects.link(lamp)
    lamp.location = position
    look_at(lamp, (0, 0, 1.1))


def stand(scene, train):
    mat = bpy.data.materials.new('Studio slate')
    mat.use_nodes = True
    shader = mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (.012, .025, .056, 1)
    shader.inputs['Roughness'].default_value = .37
    mat.diffuse_color = (.012, .025, .056, 1)
    bpy.ops.mesh.primitive_cube_add(location=(0, 0, -.436 if train else -.637))
    obj = bpy.context.object
    obj.name = 'Studio plinth'
    obj.dimensions = (45, 5.1, .372) if train else (49, 6.94, .366)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new('Polished edge', 'BEVEL')
    bevel.width = .083
    bevel.segments = 4
    obj.data.materials.append(mat)
    if not train:
        return
    metal = mat.copy()
    metal.name = 'Rail head'
    steel = metal.node_tree.nodes['Principled BSDF']
    steel.inputs['Metallic'].default_value = .61
    steel.inputs['Base Color'].default_value = (.182, .278, .39, 1)
    for side in [-.704, .704]:
        for z, width, height in [(-.142, .132, .029), (-.091, .048, .095), (-.03, .083, .058)]:
            bpy.ops.mesh.primitive_cube_add(location=(0, side, z))
            piece = bpy.context.object
            piece.name = 'Track'
            piece.dimensions = (44.78, width, height)
            piece.data.materials.append(metal)
    bpy.ops.mesh.primitive_cube_add(location=(-22.063, 0, -.203))
    sleeper = bpy.context.object
    sleeper.name = 'Sleepers'
    sleeper.dimensions = (.186, 2.26, .096)
    sleeper.data.materials.append(mat)
    links = sleeper.modifiers.new('Track pitch', 'ARRAY')
    links.count = 78
    links.relative_offset_displace = (3.08, 0, 0)


def enamel(material):
    tree = material.node_tree
    shader = tree.nodes['Principled BSDF']
    pigment = shader.inputs['Base Color'].links[0].from_socket
    illuminated = material.name.endswith(('light', 'label'))
    strength = 1.18 if illuminated else .29
    tree.links.new(pigment, shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = strength
    shader.inputs['Roughness'].default_value = .54
    if material.name.endswith('steel'):
        shader.inputs['Metallic'].default_value = .22


def stage(part, title, center, span):
    train = part == 'Train'
    scene = bpy.data.scenes.new(title)
    bpy.context.window.scene = scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 3072
    scene.render.resolution_y = 1280
    scene.render.resolution_percentage = 100
    scene.render.filepath = '//' + part + '.png'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.world = bpy.data.worlds.new(title)
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.009, .017, .045, 1)
    bpy.ops.import_scene.gltf(filepath=str(root / (part + '.glb')), import_pack_images=True, merge_vertices=True)
    for material in bpy.data.materials:
        if material.name.startswith(part + ' / '):
            enamel(material)
    stand(scene, train)
    light(scene, part+' / Key', (-5, -8, 12), (.79, .9, 1), 4310)
    light(scene, part+' / Warm', (3, 6, 7), (1, .51, .3), 2900)
    light(scene, part+' / Rim', (1, -9, 3), (.48, .65, 1), 887)
    frame(scene, part+' / Detail', (-17.31, 0, 1.99) if train else (-13.51, -.19, 2.465),
          14.19 if train else 15.81, (-12, -16, 11))
    scene.camera = frame(scene, part+' / Overview', center, span, (-7, -20, 10))
    bpy.ops.object.select_all(action='DESELECT')
    scene.view_layers[0].objects.active = scene.camera
    print(part, len(scene.objects), len([o for o in scene.objects if o.type == 'MESH']))


stage('Train', '02    海岸快速  |  Train', (0, 0, 1.87), 47.51)
stage('Shops', '03    雾港街  |  Market', (0, .98, 2.552), 54.71)
bpy.context.window.scene = studio
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root / 'Rainline-Apex.blend'), compress=True)
