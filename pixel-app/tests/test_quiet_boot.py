"""python3 tests/test_quiet_boot.py — fake boot partition and sysfs, no Pi or sudo."""
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from deploy import quiet_boot as qb  # noqa: E402


class QuietBoot(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        p = Path(temp.name)
        self.enterContext(patch.multiple(qb, BOOT=p, BACKUP=p / "backup", MODEL=p / "model", LIGHTS=p / "lights"))
        self.enterContext(patch.object(Path, "is_mount", return_value=True))
        self.user = self.enterContext(patch.object(qb.os, "geteuid", return_value=0))
        self.log = self.enterContext(redirect_stdout(io.StringIO()))
        qb.MODEL.write_bytes(b"Raspberry Pi 4 Model B\x00")
        self.config, self.line = (p / f for f in qb.FILES)
        self.config.write_bytes(b"[all]\r\ndtoverlay=gpio-shutdown,gpio_pin=3\r\n[pi5]\r\ndisable_splash=0")
        self.line.write_bytes(b'console=tty1 root=PARTUUID=31-02 rootwait quiet splash quiet vt.global_cursor_default=1 '
                              b'systemd.show_status=auto other="foo splash" -- splash\n')
        self.original = self.read()

    def read(self):
        return self.config.read_bytes(), self.line.read_bytes()

    def test_check_unprivileged(self):
        self.user.return_value = 1000
        device = qb.LIGHTS / "dsi" / "device"
        device.mkdir(parents=True)
        driver = qb.BOOT / "fake-driver"
        driver.mkdir()
        (device / "driver").symlink_to(driver)
        with patch.object(qb, "write", side_effect=AssertionError):
            qb.configure("check")
            for action in ("enable", "disable"):
                with self.assertRaisesRegex(ValueError, "sudo"):
                    qb.configure(action)
        for s in ("dsi", "fake-driver", "disable_splash=1", *qb.FLAGS):
            self.assertIn(s, self.log.getvalue())
        self.assertNotIn("PARTUUID", self.log.getvalue())
        self.assertFalse(qb.BACKUP.exists())

    def test_reversible(self):
        qb.configure("enable")
        config, line = self.read()
        self.assertTrue(config.startswith(self.original[0]))
        self.assertTrue(config.endswith(b"[all]\r\ndisable_splash=1\r\n"))
        self.assertEqual(line, b'console=tty1 root=PARTUUID=31-02 rootwait other="foo splash" quiet logo.nologo '
                               b'vt.global_cursor_default=0 systemd.show_status=false -- splash\n')
        with patch.object(qb, "write", side_effect=AssertionError):
            qb.configure("enable")
        qb.configure("disable")
        qb.configure("disable")
        self.assertEqual(self.read(), self.original)
        self.assertFalse(qb.BACKUP.exists())

    def test_error_on_second_write(self):
        replace = qb.os.replace

        def fail(src, dest):
            if dest == self.line:
                raise OSError("disk full")
            replace(src, dest)

        with patch.object(qb.os, "replace", side_effect=fail), self.assertRaises(OSError):
            qb.configure("enable")
        self.assertEqual(self.read(), self.original)
        self.assertTrue(qb.BACKUP.exists())
        qb.configure("enable")
        # Simulate a power cut halfway through restoring both files.
        self.config.write_bytes(self.original[0])
        qb.configure("disable")
        self.assertEqual(self.read(), self.original)

    def test_edited_after_installation(self):
        qb.configure("enable")
        self.line.write_bytes(self.line.read_bytes().strip() + b" video=DSI-1:800x480\n")
        changed = self.read()
        for action in ("enable", "disable"):
            with self.assertRaisesRegex(ValueError, "cmdline.txt"):
                qb.configure(action)
            self.assertEqual(self.read(), changed)
        self.assertTrue(qb.BACKUP.exists())

    def test_refuse_unsafe_input(self):
        for text in ("root=123\nquiet\n", 'root=123 foo="', "rootwait splash", "root="):
            self.line.write_text(text)
            with self.assertRaises(ValueError):
                qb.configure("enable")
        self.line.write_bytes(self.original[1])
        self.config.write_text("cmdline=custom.txt\n")
        with self.assertRaises(ValueError):
            qb.configure("enable")
        self.config.write_bytes(self.original[0])
        qb.MODEL.write_text("other board")
        with self.assertRaises(ValueError):
            qb.configure("enable")
        self.assertFalse(qb.BACKUP.exists())
        self.assertEqual(self.read(), self.original)


if __name__ == "__main__":
    unittest.main()
