"""Executed by colab.py over the existing kernel. No Drive or persistent keys."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zipfile

root = Path("/content/ab")
root.mkdir(exist_ok=True)
with zipfile.ZipFile("/content/ab-source.zip") as bundle:
    for item in bundle.infolist():
        name = Path(item.filename)
        if name.is_absolute() or ".." in name.parts or item.file_size > 4000000:
            raise ValueError(item.filename)
        bundle.extract(item, root)
subprocess.run([sys.executable, "-m", "pip", "install", "uv"], check=True)
python = root/"env/bin/python"
if not python.exists():
    subprocess.run(["uv", "venv", "--python", "3.11", str(root/"env")], check=True)
subprocess.run(["uv", "pip", "install", "--python", str(python), "bpy==4.5.3", "numpy==1.26.4"], check=True)
out = root/"out"
out.mkdir(exist_ok=True)
samples = []
started = time.monotonic()
script = "interiors.py" if task == "floors" else "render.py"
with subprocess.Popen([str(python), script, str(out)], cwd=root,
                      env=dict(os.environ, QUALITY="PREVIEW", AB_JOB=task, AB_REQUIRE_GPU="1")) as worker:
    while worker.poll() is None:
        probe = subprocess.run(["nvidia-smi", "--query-compute-apps=pid,used_gpu_memory",
                                "--format=csv,noheader,nounits"], capture_output=True, text=True)
        for line in probe.stdout.splitlines():
            if line.split(",")[0].strip() == str(worker.pid):
                utilisation = subprocess.run(["nvidia-smi","--query-gpu=name,utilization.gpu,memory.used",
                    "--format=csv,noheader,nounits"],capture_output=True,text=True,timeout=5)
                samples.append([time.time(), line, utilisation.stdout.strip()])
        time.sleep(.5)
    if worker.returncode:
        raise RuntimeError(f"Blender exited {worker.returncode}")
(out/f"{task}-gpu.json").write_text(json.dumps(dict(seconds=time.monotonic()-started, observations=samples)))
with zipfile.ZipFile(out/"diagnostics.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for item in out.rglob("*"):
        if item.suffix in (".png", ".json", ".rgb"):
            z.write(item, item.relative_to(out))
if not samples:
    raise RuntimeError("No worker GPU memory observations. Download diagnostics and verify before continuing.")
print("Cycles process GPU memory observations", len(samples))
