# Scan Studio
Forma Scan is a static, client-side visual hull scanner. Serve this directory over HTTPS or run python3 -m http.server 8080 and visit http://localhost:8080 on the same device.

Use a fixed camera, a centered rotating subject, even light and a plain, contrasting background. Rotate clockwise as seen from above at the rising cue. Stop at the low note. The shutter marks each automatic capture. Imported images must cover one revolution at equal intervals, in order, with the subject inside the central square.

The scanner estimates silhouettes from the frame edges, intersects the silhouettes on a 96³ grid, smooths the field, extracts a surface with marching cubes and samples a point cloud. It approximates hidden surfaces and assumes a fixed rotation axis. It cannot reliably capture recesses, moving subjects, fine face detail or actual dimensions. Browser storage holds generated scans locally. Export GLB for an approximate translucent surface, PLY for points or PNG for a still.

Includes Three.js and Lucide (see three.txt and lucide.txt) and the Stanford bunny sample (see stanford.txt).
