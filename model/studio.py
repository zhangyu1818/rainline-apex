from pathlib import Path
import bpy
import json

folder = Path(__file__).resolve().parent
inks = json.loads((folder / 'inks.json').read_text())
scene = bpy.context.scene
scene.view_settings.look = 'None'
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_percentage = 125
scene.cycles.samples = 24
scene.cycles.max_bounces = 5

def linear(hexcode):
    def channel(v):
        c=int(v,16)/255
        return ((c+.055)/1.055)**2.4 if c>.04045 else c/12.92
    return tuple(channel(hexcode[i:i+2]) for i in (0,2,4))+(1.,)

def paint(material):
    kind,shadow,mid,base,sheen=inks[material.name]
    tree=material.node_tree
    nodes=tree.nodes
    link=tree.links.new
    bs=nodes['Principled BSDF']
    tangent=bs.inputs['Normal'].links[0].from_node
    tangent.inputs['Strength'].default_value=.14 if kind in ('hair','silk','face') else .183
    def add(name,x,y):
        n=nodes.new('ShaderNode'+name)
        n.location=(x,y)
        return n
    geom=add('NewGeometry',-318,707)
    facing=add('VectorMath',-27,731)
    facing.operation='DOT_PRODUCT'
    link(tangent.outputs[0],facing.inputs[0])
    link(geom.outputs['Incoming'],facing.inputs[1])
    key=add('VectorMath',-27,1026)
    key.operation='DOT_PRODUCT'
    link(tangent.outputs[0],key.inputs[0])
    key.inputs[1].default_value=(.454,-.376,.808)
    ramp=add('ValToRGB',210,1120)
    link(key.outputs['Value'],ramp.inputs[0])
    bands=ramp.color_ramp
    bands.interpolation='CONSTANT'
    bands.elements[0].color=linear(shadow)
    bands.elements[1].color=linear(mid)
    bands.elements[1].position=.026
    cut=.126 if kind=='face' else .51 if kind in ('lacquer','shell','cloth','alloy') else .39
    bands.elements.new(cut).color=linear(base)
    if kind in ('lacquer','glass','alloy','shell','hide','hair','iris'):
        bands.elements.new(.854 if kind in ('alloy','glass') else .914).color=linear(sheen)
    if kind=='lamp':
        for entry in bands.elements:
            entry.color=linear(base)
    pen=add('Math',250,780)
    pen.operation='LESS_THAN'
    pen.inputs[1].default_value=.06 if kind in ('hair','silk','detail','iris','lamp') else .177
    link(facing.outputs['Value'],pen.inputs[0])
    profile=add('MixRGB',514,1010)
    link(pen.outputs[0],profile.inputs[0])
    link(ramp.outputs[0],profile.inputs[1])
    profile.inputs[2].default_value=linear('381429' if kind in ('hair','silk','face','skin') else '100C23')
    swatch=profile.outputs[0]
    if bs.inputs['Base Color'].links:
        grain=add('MixRGB',734,908)
        grain.blend_type='MULTIPLY'
        grain.inputs[0].default_value=.23 if kind in ('face','hair') else .082
        link(swatch,grain.inputs[1])
        link(bs.inputs['Base Color'].links[0].from_socket,grain.inputs[2])
        swatch=grain.outputs[0]
    emission=add('Emission',987,886)
    link(swatch,emission.inputs['Color'])
    emission.inputs['Strength'].default_value=1.93 if kind=='lamp' else 1.02
    output=nodes['Material Output']
    output.location=(1259,856)
    link(emission.outputs[0],output.inputs['Surface'])

for material in bpy.data.materials:
    if material.name in inks:
        paint(material)
for obj in bpy.data.collections['Pylon'].objects:
    obj.hide_render=True
ground=bpy.data.materials['Photographic paper'].node_tree.nodes['Principled BSDF']
ground.inputs['Roughness'].default_value=.58
for obj in bpy.data.objects:
    if obj.type=='LIGHT':
        obj.data.energy*=.63
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.shading.type='MATERIAL'
from mathutils import Vector
cam=scene.camera
cam.location=(-5.821,-8.14,9.32)
cam.rotation_euler=(Vector((0,0,.703))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=4.15
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
scene.render.filepath='//Rainline-Cel.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Rainline-Cel.blend'),compress=True)
bpy.ops.render.render(write_still=True)
