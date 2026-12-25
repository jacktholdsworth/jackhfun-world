# Engine-first visual rebuild

The simplified World2 branch is retained as a fallback. This branch deliberately starts from the upstream Bruno Simon engine and its Blender-exported GLB assets, with original Rapier suspension, terrain, vegetation, custom shaders, weather, postprocessing and interaction systems preserved.

First adapted areas: Games workshop, coming-soon laboratory, map, link plaza and home menu. Game artwork is original SVG, not Bruno's screenshots. The game routes remain on jackh.fun, preserving saves. No tracking script or upstream server configuration. Explicit credit to Bruno and MIT licence retained. No production changes.

Inherited scenery, original career archive and other personal references remain provisional. The landing wordmark has been replaced by an original Blender-authored stone-and-enamel landmark, with a real physics collider and the upstream world shader. Reproducible source is in art/jack_landmark.py. Before public release replace remaining inherited personal references with original Jack-specific authored Blender assets, and audit third-party asset rights. This is a protected integration preview, not a completed original world.

Visual gate: capture actual rendered screenshots of the engine with hardware WebGPU or compatibility WebGL, including spawn, workshop and driving. Reject a blank canvas or a build-only pass. Test touch on a real phone. The compatibility query is ?graphics=compat#skip; it does not replace the default high-quality renderer.
