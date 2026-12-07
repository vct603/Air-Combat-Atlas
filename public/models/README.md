# Display models (GLB)

Place licensed `.glb` models here and register each one in `src/data/models/<id>.json`
with `"kind": "gltf"`, its `file` path (e.g. `models/example.glb`), a procedural
`fallbackStyle` and a complete licence record.

Conventions:

- Nose towards −Z, canopy towards +Y, right wing towards +X. The loader rescales the model
  to the engine's standard length and centres it, so absolute size does not matter.
- Low polygon count (aim for < 20k triangles) and at most 5 MB per file.
- Only models whose licence allows redistribution and modification (see
  `docs/CONTENT_GUIDELINES.md`). Record author, source and attribution.
- Models change appearance only. Never label a model as a specific real aircraft type in a
  way that implies the animation reflects that aircraft's real performance.

No third-party models are included yet; all current entries use the procedural models
generated in `src/engine/aircraft.ts`.
