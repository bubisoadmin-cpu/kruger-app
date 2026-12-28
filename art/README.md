# Artwork source

The 3D models and scenes behind every picture in the app. You only need this
folder to change the artwork; the app itself uses the finished pictures in
`assets/`.

| File | What it makes |
| --- | --- |
| `sculpt.py` | The shapes of the elephant, leopard, giraffe and hornbill |
| `lib.py` | Wood, stone and paint materials, plus the 4x4, road marker and book |
| `scene.py` | The six landscapes |
| `spin.py` | 36 pictures of a figure, one for every 10 degrees |
| `icon.py` | The elephant on the app icon |
| `assemble.py` | Turns the renders into the files in `assets/` |

To make everything again (about 45 minutes on a 4-core computer), with
Python 3.13 and `npm install` already done:

```bash
cd art
python3 -m venv .venv
.venv/bin/pip install bpy==5.3.1 pillow scikit-image
bash build.sh
```

To redo one picture, run its line from `build.sh` and then the `assemble.py`
line.
