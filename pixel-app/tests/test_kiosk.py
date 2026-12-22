"""Kiosk launcher and first-frame signal with a temporary home. No real commands or hardware."""
import os
import pwd
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
import server  # noqa: E402
from deploy import curtain  # noqa: E402


class Kiosk(unittest.TestCase):
    def test_autostart(self):
        with tempfile.TemporaryDirectory() as d:
            home = Path(d)
            for name, body in {"curl": "exit ${CURL_STATUS:-0}", "chromium-browser": 'echo "$@"',
                               "id": 'echo 1000', "sleep": "exit 0", "sudo": "exit 99"}.items():
                path = home / name
                path.write_text("#!/bin/sh\n" + body + "\n")
                path.chmod(0o700)

            def run(script, *args, status="0"):
                env = {"HOME": d, "PATH": d + ":/usr/bin:/bin", "CURL_STATUS": status}
                return subprocess.run(["sh", APP / "deploy" / script, *args], env=env,
                                      capture_output=True, timeout=5, text=True)

            run("demarrage.sh", "direct").check_returncode()
            self.assertIn("--app=http://localhost:8080/?kiosk=1&startup=direct", run("kiosk.sh").stdout)
            # Only the temporary user's opt-in flag changes the URL.
            (home / ".config/pixel/startup-direct").unlink()
            self.assertTrue(run("kiosk.sh").stdout.strip().endswith("?kiosk=1"))
            failed = run("kiosk.sh", status="7")
            self.assertNotEqual(failed.returncode, 0)
            self.assertNotIn("--app=", failed.stdout)

    def test_first_frame(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            classes = root / "sys/class"
            run = root / ("pixel-curtain-" + pwd.getpwuid(os.getuid()).pw_name)
            light = classes / "backlight/dsi/brightness"
            light.parent.mkdir(parents=True)
            light.write_text("192")
            with patch.object(server, "Path", return_value=root):
                server.kiosk_ready()
                self.assertFalse(run.exists())
                run.mkdir()
                curtain.hide(classes, run)
                self.assertEqual(int(light.read_text()), 0)
                server.kiosk_ready()
                server.kiosk_ready()
                self.assertTrue((run / "ready").is_file())
            curtain.wait(classes, run)
            self.assertEqual(int(light.read_text()), 192)


if __name__ == "__main__":
    unittest.main()
