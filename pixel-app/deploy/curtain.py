"""Hide the desktop until the kiosk draws its first frame. Run as the Pixel user."""
import os
import pwd
import sys
import time
from pathlib import Path

LIMIT = 60


def hide(classes, run):
    panels = list((classes / "backlight").glob("*"))
    if len(panels) != 1 or (run / "ready").exists():
        return
    # A second monitor may have no backlight interface of its own.
    # Not « Writeback-1 »: the Pi's chip draws to memory through it, it is no screen, and its status is always "unknown".
    outputs = [s for s in (classes / "drm").glob("card*-*/status") if "-Writeback-" not in s.parent.name]
    if sum(s.read_text().strip() != "disconnected" for s in outputs) > 1:
        return
    brightness = panels[0] / "brightness"
    if not os.access(brightness, os.W_OK):
        return
    value = int(brightness.read_text())
    if value <= 0:
        return
    st = brightness.stat()
    # Close the record before dimming so ExecStopPost can recover even after SIGKILL.
    with (run / "saved").open("x") as f:
        f.write(f"{st.st_dev} {st.st_ino} {value} {time.monotonic() + LIMIT}\n")
    brightness.write_text("0\n")


def restore(classes, run):
    saved = run / "saved"
    if not saved.exists():
        return
    dev, ino, value, _ = saved.read_text().split()
    # Never use a path from the user-writable record. A hot-plug may have changed the list.
    for brightness in (classes / "backlight").glob("*/brightness"):
        st = brightness.stat()
        if (st.st_dev, st.st_ino) == (int(dev), int(ino)):
            if int(value) > 0 and int(brightness.read_text()) == 0:
                brightness.write_text(f"{int(value)}\n")
            break
    saved.unlink()


def wait(classes, run):
    saved = run / "saved"
    if not saved.exists():
        return
    try:
        deadline = min(time.monotonic() + LIMIT, float(saved.read_text().split()[3]))
        while not (run / "ready").exists():
            left = deadline - time.monotonic()
            if left <= 0:
                break
            time.sleep(min(0.1, left))
    finally:
        restore(classes, run)


if __name__ == "__main__":
    if os.getuid() == 0:
        sys.exit("Run the curtain as the Pixel user.")
    user = pwd.getpwuid(os.getuid()).pw_name
    action = {"hide": hide, "wait": wait, "restore": restore}[sys.argv[1]]
    action(Path("/sys/class"), Path("/run") / f"pixel-curtain-{user}")
