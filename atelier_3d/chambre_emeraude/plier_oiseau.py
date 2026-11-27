"""Plier une hirondelle bicolore en facettes, avec deux charnières exportées en GLB."""
from pathlib import Path
import bpy


def papier(nom, rgb):
    mat = bpy.data.materials.new(nom)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    surface = mat.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*rgb, 1)
    surface.inputs["Roughness"].default_value = 0.72
    return mat


def plier(nom, sommets, plis, couleurs, palette, origine=(0, 0, 0)):
    mesh = bpy.data.meshes.new(nom)
    mesh.from_pydata(sommets, [], plis)
    mesh.update()
    objet = bpy.data.objects.new(nom, mesh)
    bpy.context.collection.objects.link(objet)
    objet.location = origine
    for mat in palette:
        mesh.materials.append(mat)
    for face, teinte in zip(mesh.polygons, couleurs):
        face.material_index = teinte
    return objet


bpy.ops.wm.read_factory_settings(use_empty=True)
palette = [
    papier("Jade profond", (0.018, 0.22, 0.17)),
    papier("Malachite", (0.045, 0.48, 0.33)),
    papier("Papier céladon", (0.40, 0.80, 0.58)),
    papier("Vélin", (0.99, 0.81, 0.52)),
    papier("Feuille de cuivre", (0.68, 0.32, 0.11)),
    papier("Encre", (0.014, 0.036, 0.047)),
]
# Le bec regarde vers -Y. Les deux faces de chaque aile ont des plis différents.
plier("Corps", [(0,-1.1,.19), (0,-.55,.49), (-.29,-.3,.09), (.29,-.3,.09),
               (0,-.28,-.25), (0,.8,.16), (-.31,1.43,.24), (.31,1.43,.24), (0,.94,.06)],
      [(0,1,2),(0,3,1),(0,2,4),(0,4,3),(1,5,2),(1,3,5),(2,5,4),(3,4,5),
       (5,6,8),(5,8,7)], [1,2,3,3,0,1,3,2,0,1], palette)
plier("Bec", [(0,-1.39,.14),(-.10,-.93,.2),(.10,-.93,.2),(0,-.96,.27)],
      [(0,1,3),(0,3,2),(0,2,1)], [4,3,4], palette)
for sens, nom in [(-1, "Aile_G"), (1, "Aile_D")]:
    sommets = [(0,-.41,.08), (0,.52,.06), (.72,.23,.44), (1.4,.73,.28),
               (2.13,.94,.18), (1.42,1.0,.12), (.85,.82,.03), (.55,.51,-.06)]
    faces = [(0,2,1),(0,4,2),(2,4,3),(3,4,5),(2,3,6),(2,6,7),(1,2,7)]
    plier(nom, [(sens*x,y,z) for x,y,z in sommets],
          faces if sens == 1 else [f[::-1] for f in faces], [2,1,2,3,1,0,3], palette,
          (sens*.14,-.03,.10))
    plier("Oeil_"+nom, [(sens*.18,-.67,.245),(sens*.205,-.61,.27),(sens*.202,-.63,.21)],
          [(0,1,2)], [5], palette)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_name("hirondelle.glb")),
                         export_format="GLB", export_yup=True, export_animations=False)
