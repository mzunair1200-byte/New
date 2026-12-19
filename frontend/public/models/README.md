# Custom 3D models

The site ships with hand-built models (laptop, camera, mirror ball) in
`frontend/src/three/models/`. To swap one for a real model:

1. Model it in Blender (or download one with a licence that allows commercial
   use, such as CC0, and note it in `CREDITS.md`).
2. Export as **glTF Binary (.glb)**, with "Apply Modifiers" on, +Y up.
   Scale it to about 2 units wide and centre it on the origin.
3. Compress it (geometry with meshopt, textures to WebP):

   ```bash
   npx @gltf-transform/cli optimize camera.glb camera.min.glb --compress meshopt --texture-compress webp --texture-size 2048
   ```

4. Put the result here (`frontend/public/models/camera.glb`) and register it in
   `frontend/src/three/models/Replaceable.tsx`:

   ```ts
   export const MODEL_FILES = { media: 'models/camera.glb' };
   ```

Keep each file under about 1.5 MB so phones load it quickly.
