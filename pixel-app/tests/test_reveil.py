"""Pi alarm, with a simulated clock and no speaker or network."""
import asyncio
import datetime as dt
import io
import os
from pathlib import Path
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pixel import reveil
from pixel.deck import Deck
from pixel.state import Hub


class AlarmTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.addCleanup(time.tzset)
        tz = patch.dict(os.environ, TZ="Europe/Paris")
        tz.start()
        self.addCleanup(tz.stop)
        time.tzset()
        self.at("2026-11-09 06:55")
        clock = patch("pixel.reveil.time.time", side_effect=lambda: self.now)
        clock.start()
        self.addCleanup(clock.stop)
        # No test may play a real sound, even when exercising a non-demo Pi.
        player = patch("pixel.reveil.play")
        self.play = player.start()
        self.addCleanup(player.stop)
        self.restart()

    def restart(self):
        self.hub = Hub({}, demo=True)
        self.alarm = reveil.setup(self.hub, self.folder)
        self.addCleanup(self.alarm.silence)

    @property
    def state(self):
        return self.hub.s["reveil"]

    def at(self, value, fold=0):
        self.now = int(dt.datetime.fromisoformat(value).replace(fold=fold).timestamp())

    async def program(self, days=None, times=None):
        await self.hub.dispatch("reveil.set", {"days": [0, 1, 2, 3, 4] if days is None else days,
                                               "times": times or ["07:00", "09:00"], "version": self.state["version"]})

    async def test_disabled_then_weekday_and_weekend(self):
        self.assertEqual(self.state["next"], "")
        await self.program([5, 6, 2])
        self.assertEqual(self.state["days"], [2, 5, 6])
        self.assertEqual(self.state["day"], "mer.")
        self.assertEqual(self.state["next"], "07:00")
        self.at("2026-11-09 07:00")
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])
        self.at("2026-11-13 18:02")
        await self.alarm.tick()
        self.assertEqual(self.state["day"], "sam.")
        self.assertEqual(self.state["next"], "09:00")
        self.at("2026-11-14 09:00")
        await self.alarm.tick()
        self.assertEqual(self.state["ring"], self.now)
        self.assertEqual(self.state["clock"], "09:00")
        await self.hub.dispatch("reveil.stop", {"ring": self.now})
        await self.program([])
        self.restart()
        self.assertEqual(self.state["next"], "")

    async def test_snooze_persists_and_old_stop_cannot_cancel_next_ring(self):
        await self.program()
        self.at("2026-11-09 07:00:03")
        await self.alarm.tick()
        first = self.now
        self.restart()
        self.assertEqual(self.state["ring"], first)
        await self.hub.dispatch("reveil.snooze", {"ring": first})
        self.assertEqual(self.state["next"], "07:05")
        self.restart()
        self.now += 299
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])
        self.now += 1
        await self.alarm.tick()
        await self.hub.dispatch("reveil.stop", {"ring": first})
        self.assertEqual(self.state["ring"], self.now)
        await self.hub.dispatch("reveil.stop", {"ring": self.now})
        self.restart()
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])
        self.assertEqual(self.state["day"], "mar.")
        self.play.assert_not_called()

    async def test_deck_buttons_take_priority(self):
        deck = Deck(self.hub, {})
        await self.program()
        self.at("2026-11-09 07:00")
        await self.alarm.tick()
        await deck.press(0)
        self.assertEqual(self.hub.s["act"]["name"], "reveil.set")
        await deck.press(6)
        self.assertEqual(self.state["snooze"], self.now + 300)
        self.now += 300
        await self.alarm.tick()
        await deck.press(8)
        self.assertFalse(self.state["ring"])
        self.assertEqual(self.hub.s["act"]["name"], "reveil.stop")

    async def test_never_rings_late_after_power_off_and_stops_after_15_min(self):
        await self.program()
        self.at("2026-11-09 12:00")
        self.restart()
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])
        self.at("2026-11-10 07:02")
        await self.alarm.tick()
        self.assertEqual(self.state["ring"], self.now)
        self.now += 900
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])

    async def test_clock_sync_after_power_outage(self):
        await self.program()
        self.at("2026-11-09 07:00")
        await self.alarm.tick()
        self.at("2026-11-09 04:00")
        self.restart()
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])
        self.at("2026-11-09 07:04")
        await self.alarm.tick()
        self.assertTrue(self.state["ring"])

    async def test_snooze_across_midnight_coincides_with_next_alarm(self):
        self.at("2026-11-13 22:00")
        await self.program([4, 5], ["23:59", "00:04"])
        self.at("2026-11-13 23:59")
        await self.alarm.tick()
        await self.alarm.snooze(self.now)
        self.now += 300
        await self.alarm.tick()
        self.assertEqual(self.state["clock"], "00:04")
        await self.alarm.stop(self.now)
        self.now += 1
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])

    async def test_skipped_and_repeated_hours(self):
        for day, expected in (("2026-03-29", "03:15"), ("2026-10-25", "02:15")):
            self.at(day + " 00:01")
            await self.program([6], ["07:00", "02:15"])
            self.assertEqual(self.state["next"], expected)
            self.at(day + " " + expected)
            await self.alarm.tick()
            self.assertEqual(self.state["ring"], self.now)
            await self.alarm.stop(self.now)
        self.at("2026-10-25 02:15", fold=1)
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])

    async def test_invalid_stale_and_rescheduled(self):
        await self.program()
        for bad in ([True], [-1], [1, 1], [7], "1"):
            await self.program(bad)
        for t in ("24:01", "06:60", "1:30", []):
            await self.program(times=[t, "09:00"])
        await self.alarm.configure(["06:00", "10:00"], [6], 0)
        self.assertEqual(self.state["version"], 1)
        self.at("2026-11-09 07:00:03")
        await self.program()
        await self.alarm.tick()
        self.assertFalse(self.state["ring"])
        await self.program(times=["07:01", "09:00"])
        self.now += 60
        await self.alarm.tick()
        self.assertEqual(self.state["ring"], self.now)

    async def test_broken_settings_and_failed_write(self):
        (self.folder / "reveil.json").write_text("not JSON")
        with self.assertLogs("pixel.reveil", level="WARNING"):
            self.restart()
        self.assertTrue(self.state["error"])
        self.assertEqual(self.state["days"], [])
        await self.program()
        self.assertFalse(self.state["error"])
        with patch.object(Path, "write_text", side_effect=OSError), self.assertLogs("pixel.reveil", level="WARNING"):
            await self.program([])
            self.assertTrue(self.state["error"])
            self.assertTrue(self.state["days"])
            self.at("2026-11-09 07:00")
            await self.alarm.tick()
            self.assertTrue(self.state["ring"])
            await self.alarm.stop(self.now)
            self.assertFalse(self.state["ring"])

    async def test_pi_plays_even_without_browser(self):
        self.hub.demo = False
        await self.program()
        self.at("2026-11-09 07:00")
        await self.alarm.tick()
        await asyncio.sleep(0)
        self.play.assert_awaited_once_with(0)
        await self.alarm.stop(self.now)
        self.assertIsNone(self.alarm.sound)

    async def test_audio_issue_is_visible(self):
        self.hub.demo = False
        self.play.side_effect = OSError
        with self.assertLogs("pixel.reveil", level="WARNING"):
            await self.hub.dispatch("reveil.test")
            await asyncio.sleep(0)
        self.assertEqual(self.state["audio"], "error")
        self.assertFalse(self.state["ring"])

    def test_wave(self):
        with wave.open(io.BytesIO(reveil.melody(0))) as f:
            self.assertEqual((f.getnchannels(), f.getsampwidth(), f.getframerate()), (1, 2, 22050))
            self.assertAlmostEqual(f.getnframes() / f.getframerate(), 1, places=2)
            self.assertNotEqual(set(f.readframes(f.getnframes())), {0})


if __name__ == "__main__":
    unittest.main()
