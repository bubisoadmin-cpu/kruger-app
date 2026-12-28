#!/bin/bash
# Makes all the artwork. Work files go in art/work, which is not saved to GitHub.
set -e
cd "$(dirname "$0")"
mkdir -p work/mesh work/out ../assets/scenes ../assets/figures
PY=.venv/bin/python
$PY sculpt.py elephant leopard giraffe hornbill
for scene in home map sightings plan create birds; do $PY scene.py $scene 1600 24; done
for figure in elephant leopard hornbill truck marker book; do $PY spin.py $figure 36 440; done
$PY icon.py
$PY assemble.py
