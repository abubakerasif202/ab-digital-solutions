# Cast inspection

All four Microsoft Rocketbox skinned GLBs remain intact. The designer has 7,326 triangles, developer 7,435, receptionist 8,966 and walker 8,640. The production motion system already supplies timed wrist, posture, gaze, greeting and conversation cues. The inherited Phase 2 finger bindings use three joints per finger.

The isolated browser inspection exposed three issues that the original normalised-quaternion test did not catch.

* The exported hierarchy starts at Bip01_Pelvis. Applying seat drop to an absent Bip01 ignored the vertical translation. The pelvis now receives the 35 cm drop when the root is absent.
* Facial translations were in metres while the parent matrix scales local coordinates by about 0.01. The inverse parent linear transform restores eyelid, mouth and brow travel. Both lids now contribute. A regression test checks the eyelid gap, seat displacement and return to rest.
* Both palms faced upwards during the typing pose. Wrist-dependent local roll now turns them over the keys and releases as the hands leave that pose.

## Evidence under .asset-cache/p3

- cast.jpg and cycles/all-PREVIEW-0c06d0b68eb2 contain the CPU reference portraits, left hands, jackets and atlas passes.
- hero.jpg and hero/render-PREVIEW-c436f2b03484 show an experimental welded, re-quadulated and subdivided mesh. Hands looked smoother but the developer fringe separated and the walker hair cards remained obvious. Rejected for runtime. The experiment remains in worker/portrait.py in the evidence folder.
- rig-before.jpg, rig-scale.jpg, rig-roll.jpg and rig-check.jpg show the actual Three.js skeleton in a controlled SwiftShader scene. Rows are designer, developer, receptionist, walker. Final columns show blink, open face, seated tailoring, left and right hands. Run npm run studio:cast to regenerate. The comparison intentionally uses the same typing pose for everyone, including the walker.

Remaining work includes detailed hair and eye surfaces, natural ears, individual fingernails, garment folds, shoe detail, seated contact through the full action cycle and a validated close-range LOD. The diagnostic fixture omits desk geometry. The hand orientation check cannot certify key or mouse contact.
