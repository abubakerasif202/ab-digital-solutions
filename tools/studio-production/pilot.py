"""Supervise one bounded Studio floor bake. Never derive a GPU quote from idle usage."""
from decimal import Decimal
import re
import signal
import subprocess
import sys
import time
from pathlib import Path

from colab import env, session

D = Decimal
FLOOR = D("190.90")
LIMIT = D("5")
SHUTDOWN = 120
tool = Path(__file__).with_name("colab.py")


def deadline(balance, max_hourly_rate):
    if max_hourly_rate is None or not max_hourly_rate.is_finite() or max_hourly_rate <= 0:
        raise ValueError("No verified pre-allocation hourly ceiling. No launch.")
    available = min(LIMIT, balance - FLOOR)
    seconds = int(available * D(".8") * 3600 / max_hourly_rate) - SHUTDOWN
    if seconds < 180:
        raise ValueError("Insufficient provisioning, work and shutdown window")
    return min(seconds, 1800)


def usage():
    text = subprocess.check_output(["colab","--auth","adc","usage"],env=env,text=True,timeout=15)
    match = re.search(r"Current balance: ([0-9.]+) compute units\s+Usage rate: ([0-9.]+)/hr\s+Active assignments: (\d+)",text)
    if not match:
        raise RuntimeError("Unrecognised Colab usage output")
    return D(match[1]), D(match[2]), int(match[3])


def stop():
    for _ in range(3):
        try:
            subprocess.run(["colab","--auth","adc","stop",*session],env=env,timeout=20,check=False)
            if usage()[2] == 0:
                return
        except subprocess.SubprocessError:
            pass
        time.sleep(2)
    raise RuntimeError("Termination unconfirmed. Check ab-studio-pilot immediately.")


def supervise(accelerator, verified_rate):
    start_balance, rate, active = usage()
    if active or rate:
        raise RuntimeError("Account not idle. No launch.")
    print("Starting balance",start_balance,"units")
    duration = deadline(start_balance, verified_rate)
    if env.get("AB_COLAB_APPROVAL") != "five-units" or accelerator not in ("T4","L4"):
        raise RuntimeError("Pilot not enabled")
    # Include provisioning in the wall clock. Interrupt even a stalled CLI child.
    def interrupt(*_):
        raise TimeoutError("Pilot cutoff or shutdown requested")
    signal.signal(signal.SIGTERM,interrupt)
    signal.signal(signal.SIGALRM,interrupt)
    signal.alarm(duration)
    try:
        subprocess.run(["colab","--auth","adc","start",*session,"--gpu",accelerator],env=env,check=True,timeout=120)
        for task in ("gpu-test","upload","floors","receivers"):
            balance,rate,active=usage()
            if active != 1 or not 0 < rate <= verified_rate or balance <= max(FLOOR+1,start_balance-4):
                raise RuntimeError("Rate, balance or assignment changed")
            subprocess.run([sys.executable,str(tool),task],env=env,check=True)
    finally:
        signal.alarm(0)
        stop()
        print("Ending balance",usage()[0],"units")


if __name__=="__main__":
    # CLI 0.8.1 exposes aggregate current usage only. No operator-supplied guess.
    try:
        supervise(None,None)
    except ValueError as error:
        sys.exit(str(error))
