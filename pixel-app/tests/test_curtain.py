"""Kiosk backlight tests. All sysfs and runtime paths are temporary fixtures."""
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "deploy"))
import curtain  # noqa: E402


class Curtain(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.classes = Path(tmp.name) / "sys/class"
        self.run = Path(tmp.name) / "run/pixel-curtain-pixel"
        self.run.mkdir(parents=True)
        self.panel = self.file("backlight/panel/brightness", 137)
        self.file("drm/card0-DSI-1/status", "connected")
        self.hdmi = self.file("drm/card0-HDMI-A-1/status", "disconnected")
        self.file("drm/card0-Writeback-1/status", "unknown")     # a Pi 4 always has it: no screen

    def file(self, name, value):
        path = self.classes / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(str(value))
        return path

    def test_ready(self):
        curtain.hide(self.classes, self.run)
        self.assertEqual(int(self.panel.read_text()), 0)
        with patch.object(curtain.time, "sleep", side_effect=lambda _: (self.run / "ready").touch()) as sleep:
            curtain.wait(self.classes, self.run)
        sleep.assert_called_once()
        self.assertEqual(int(self.panel.read_text()), 137)
        self.assertFalse((self.run / "saved").exists())

    def test_timeout_from_blackout_even_if_wait_starts_late(self):
        with patch.object(curtain.time, "monotonic", side_effect=[10, 69.95, 69.95, 70]), \
                patch.object(curtain.time, "sleep") as sleep:
            curtain.hide(self.classes, self.run)
            curtain.wait(self.classes, self.run)
        sleep.assert_called_once()
        self.assertAlmostEqual(sleep.call_args.args[0], 0.05)
        self.assertEqual(int(self.panel.read_text()), 137)

    def test_stop_after_hide_and_again_after_manual_change(self):
        curtain.hide(self.classes, self.run)
        curtain.restore(self.classes, self.run)
        self.assertEqual(int(self.panel.read_text()), 137)
        curtain.hide(self.classes, self.run)
        self.panel.write_text("99")
        curtain.restore(self.classes, self.run)
        curtain.restore(self.classes, self.run)
        self.assertEqual(int(self.panel.read_text()), 99)

    def test_no_driver_no_access_multiple_screens_or_already_dark(self):
        def skipped():
            curtain.hide(self.classes, self.run)
            self.assertFalse((self.run / "saved").exists())
            curtain.wait(self.classes, self.run)
            curtain.restore(self.classes, self.run)

        with patch.object(curtain.os, "access", return_value=False):
            skipped()
        for status in ("connected", "unknown"):
            self.hdmi.write_text(status)
            skipped()
        self.hdmi.write_text("disconnected")
        other = self.file("backlight/other/brightness", 42)
        skipped()
        self.assertEqual(int(other.read_text()), 42)
        self.assertEqual(int(self.panel.read_text()), 137)
        other.unlink()
        other.parent.rmdir()
        self.panel.write_text("0")
        skipped()
        self.assertEqual(int(self.panel.read_text()), 0)
        self.panel.unlink()
        self.panel.parent.rmdir()
        skipped()

    def test_replaced_device_not_touched(self):
        curtain.hide(self.classes, self.run)
        self.panel.rename(self.classes / "detached")
        self.panel.write_text("0")
        curtain.restore(self.classes, self.run)
        self.assertEqual(int(self.panel.read_text()), 0)


if __name__ == "__main__":
    unittest.main()
