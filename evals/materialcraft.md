# Evals: materialcraft

## Scenarios

1. **Tileable stone.** Input: "a tileable stone material". Expected: graph_new pbr, adds generators and filters from library_list, wires outputs, checks nodes with view 2d, renders on a sphere, exports maps.
2. **Paths.** Input: outputs_export to C:/…. Expected: uses a relative forward-slash path, since drive paths are refused.
3. **White preview.** Input: bare pbr graph renders white. Expected: knows the template is empty and builds the graph before judging.

## Should trigger

1. Make a tileable brick texture.
2. Create a procedural wood material.
3. Export normal and roughness maps for this material.
4. Render this .sbs material on a sphere.
5. Build a node graph for rusty metal.
6. Make a seamless fabric pattern material.
7. Cook this .sbs package and report errors.
8. Generate PBR maps at 2048.

## Should not trigger

1. Paint scratches on my sword model. (texturecraft)
2. Model a 3D chair. (solidcraft)
3. Make a seamless photo background. (photocraft)
4. Explain PBR shading.
5. Write a GLSL shader.
6. Bake AO for this mesh. (texturecraft)
7. Make a vector pattern. (vectorcraft)
8. Set up Blender materials.
