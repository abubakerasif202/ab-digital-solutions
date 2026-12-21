"""Use only the isolated ADC profile and the dedicated, explicitly approved pilot."""
import os
from pathlib import Path
import subprocess
import sys

cache = Path(".asset-cache/p2/colab")
cache.mkdir(parents=True, exist_ok=True)
session = ["-s", "ab-studio-pilot"]
env = dict(os.environ, CLOUDSDK_CONFIG=str(Path.home()/".config/gcloud-colab"))
env.pop("GOOGLE_APPLICATION_CREDENTIALS", None)


def cli(*args, code=None):
    subprocess.run(["colab", "--auth", "adc", *args], env=env, input=code,
                   text=True, check=True, timeout=1800 if code else 120)


def main(task):
    if task == "check":
        subprocess.run(["colab", "version"], check=True)
        cli("usage")
        cli("sessions")
    elif task == "usage":
        cli("usage")
    elif task == "stop":
        cli("stop", *session)
    elif task == "import":
        subprocess.run([sys.executable, str(Path(__file__).with_name("pack.py")), "import",
                        str(cache/"production.zip"), *sys.argv[2:]], check=True)
    elif task == "receivers":
        cli("download", *session, "/content/ab/out/diagnostics.zip", str(cache/"floors.zip"))
    elif task == "download":
        for name in ("production.zip", "diagnostics.zip"):
            cli("download", *session, "/content/ab/out/"+name, str(cache/name))
    else:
        if env.get("AB_COLAB_APPROVAL") != "five-units":
            raise SystemExit("No remote work started. Five-unit pilot requires explicit owner approval.")
        # Allocation is deliberately separate. Never implicitly provision or switch accelerators.
        if task == "upload":
            subprocess.run(["npm", "run", "studio:export-colab"], check=True)
            cli("upload", *session, ".asset-cache/premium/source.zip", "/content/ab-source.zip")
        elif task == "gpu-test":
            cli("exec", *session, code="""import subprocess
subprocess.run(['nvidia-smi','--query-gpu=name,memory.free,driver_version','--format=csv'],check=True)
""")
        elif task in ("render", "bake", "floors"):
            source = Path(__file__).with_name("remote.py").read_text()
            cli("exec", *session, "--timeout", "900", code=f"task = {task!r}\n" + source)
        else:
            raise SystemExit("Unknown task")


if __name__ == "__main__":
    main(sys.argv[1])
