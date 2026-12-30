"""Key Audio2Face-3D blendshape weights onto a Blender mesh's shape keys.

Run inside Blender (4.4+ / 5.x):
  blender scene.blend --background --python a2f_to_blender.py -- \
      --csv out/animation_frames.csv --object Head [--fps 30] [--start 1] \
      [--strength 1.0] [--audio out/out.wav] [--save result.blend]

Input: animation_frames.csv from NVIDIA's nim_a2f_3d_client.py (columns
timeCode, blendShapes.<Name>, ...). ARKit names are matched to shape keys
case-insensitively (EyeBlinkLeft -> eyeBlinkLeft). Prints one JSON line.
"""
import argparse, csv, json, sys

import bpy


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--csv", required=True)
    p.add_argument("--object", required=True, help="mesh object with ARKit shape keys")
    p.add_argument("--fps", type=float, default=None, help="default: scene fps")
    p.add_argument("--start", type=int, default=1, help="frame where the audio starts")
    p.add_argument("--strength", type=float, default=1.0, help="multiplier on every weight")
    p.add_argument("--audio", default=None, help="add this wav to the sequencer at --start")
    p.add_argument("--save", default=None, help="save the .blend here")
    return p.parse_args(argv)


def main():
    a = parse()
    scene = bpy.context.scene
    obj = bpy.data.objects.get(a.object)
    if obj is None or obj.type != "MESH" or not obj.data.shape_keys:
        print(json.dumps({"ok": False, "error": f"no mesh with shape keys named {a.object!r}"}))
        return
    fps = a.fps or scene.render.fps / scene.render.fps_base
    keys = obj.data.shape_keys
    by_lower = {kb.name.lower(): kb for kb in keys.key_blocks[1:]}

    with open(a.csv, newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        print(json.dumps({"ok": False, "error": "csv has no rows"}))
        return
    cols = [c for c in rows[0] if c.startswith("blendShapes.")]
    matched, missing = {}, []
    for c in cols:
        kb = by_lower.get(c.split(".", 1)[1].lower())
        (matched.__setitem__(c, kb) if kb else missing.append(c.split(".", 1)[1]))

    last = a.start
    for r in rows:
        frame = a.start + float(r["timeCode"]) * fps
        last = max(last, frame)
        for c, kb in matched.items():
            kb.value = max(kb.slider_min, min(kb.slider_max, float(r[c]) * a.strength))
            kb.keyframe_insert("value", frame=frame)

    scene.frame_start = min(scene.frame_start, a.start)
    scene.frame_end = max(scene.frame_end, int(last + 0.999))

    if a.audio:
        se = scene.sequence_editor or scene.sequence_editor_create()
        strips = se.strips if hasattr(se, "strips") else se.sequences  # 4.4+ / older
        strips.new_sound("a2f_voice", bpy.path.abspath(a.audio), 1, a.start)

    if a.save:
        bpy.ops.wm.save_as_mainfile(filepath=a.save)

    print(json.dumps({
        "ok": True, "object": obj.name, "frames": len(rows), "fps": fps,
        "frame_range": [a.start, int(last + 0.999)],
        "keyed_shapes": len(matched), "missing_shapes": missing,
        "unused_shape_keys": sorted(kb.name for kb in keys.key_blocks[1:] if kb not in matched.values()),
    }))


main()
