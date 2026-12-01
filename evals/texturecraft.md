# Evals: texturecraft

## Scenarios

1. **Texture a crate.** Input: "texture this crate.glb". Expected: mesh_import with a relative path, bake, fill layers or smart materials, viewport_render, textures_export.
2. **Drive path.** Input: mesh_import with C:/…. Expected: uses a relative forward-slash path.
3. **CAD part.** Input: "texture the part I modeled". Expected: exports OBJ from solidcraft into the primary folder, then imports it.

## Should trigger

1. Texture this game prop.
2. Paint rust on this sword model.
3. Bake normal and AO maps for this mesh.
4. Export base color and roughness maps.
5. Render a turntable of my textured model.
6. Apply a smart material to this FBX.
7. Make a painted cube render.
8. Texture the OBJ I just exported.

## Should not trigger

1. Make a tileable stone material. (materialcraft)
2. Model a chair. (solidcraft)
3. Retopologize this mesh.
4. Rig this character.
5. Explain UV unwrapping.
6. Make a 2D texture in Photoshop. (photocraft)
7. Render a product shot in Blender.
8. Animate this model.
