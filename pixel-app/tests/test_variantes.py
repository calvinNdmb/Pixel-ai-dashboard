"""python3 tests/test_variantes.py — arithmetic variants, no API or server required."""
import operator
import random
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pixel import exos, variantes  # noqa: E402
from pixel.state import Hub  # noqa: E402

OPS = {"+": operator.add, "−": operator.sub, "×": operator.mul, "÷": operator.floordiv}


def parse(question):
    left, op, right = question.removesuffix(" = ?").split()
    return int(left), op, int(right)


def key(question):
    a, op, b = parse(question)
    return (min(a, b), op, max(a, b)) if op in "+×" else (a, op, b)


def column_pattern(a, op, b):
    """Independent check, doing the sum one column at a time."""
    carry = 0
    flags = []
    for _ in range(max(len(str(a)), len(str(b)))):
        a, u = divmod(a, 10)
        b, v = divmod(b, 10)
        digit = OPS[op](u, v + carry)
        carry = int(not 0 <= digit <= 9)
        flags.append(carry)
    return tuple(flags)


class Variantes(unittest.TestCase):
    def series(self, expression, n=5, level="identique", previous=()):
        source = variantes.analyse(expression)["expression"]
        old = {key(source)}
        items = variantes.serie(expression, n, level, rng=random.Random(3), exclude=previous)
        self.assertEqual(len(items), n)
        for it in items:
            self.assertNotIn(key(it["q"]), old)
            old.add(key(it["q"]))
            x, op, y = parse(it["q"])
            self.assertEqual(op, parse(source)[1])
            self.assertTrue(0 <= x <= 9999 and 0 <= y <= 9999)
            if op == "÷":
                self.assertEqual(x % y, 0)
            result = OPS[op](x, y)
            self.assertGreaterEqual(result, 0)
            self.assertEqual(str(result), it["answer"])
            self.assertEqual(len(it["wrong"]), 3)
            self.assertEqual(len(set(map(int, [it["answer"], *it["wrong"]]))), 4)
            self.assertTrue(it["hint"])
            self.assertIn(it["answer"], it["explication"])
        return [it["q"] for it in items]

    def test_analysis(self):
        for text, expression, kind, description in (
            ("38 + 27 = 64", "38 + 27", "addition", "avec retenue"),
            ("50+20=?", "50 + 20", "addition", "sans retenue"),
            ("1 000 - 17 = …", "1000 − 17", "soustraction", "avec emprunt"),
            ("89 – 12", "89 − 12", "soustraction", "sans emprunt"),
            (" 7X8 ? ", "7 × 8", "table", "Table de 7"),
            ("28*6=", "28 × 6", "table", "Table de 6"),
            ("49:7 = □", "49 ÷ 7", "division", "exacte par 7"),
        ):
            model = variantes.analyse(text)
            self.assertEqual((model["expression"], model["kind"]), (expression, kind))
            self.assertIn(description, model["description"])
            self.assertNotIn("answer", model)

    def test_invalid(self):
        for source in (None, {}, "", "1+2+3", "7 ÷ 2", "7/0", "0:0", "-8+1", "3-9", "5 + 2.5", "1 + 3,5",
                       "3 ** 4", "1 + 2\n3 + 4", "1 + 2 = 4+5", "1 + 0 ; print(123)", "1+" + "1" * 1000, "10000+1"):
            with self.assertRaises(ValueError, msg=str(source)[:24]):
                variantes.analyse(source)
        for n in (False, None, -1, 0, 11, 3.5, "5"):
            with self.assertRaises(ValueError):
                variantes.serie("1+2", n)
        for level in (None, "expert", {}):
            with self.assertRaises(ValueError):
                variantes.serie("1+2", difficulte=level)

    def test_carries_and_borrows(self):
        for source in ("38 + 27", "78 + 62", "99 + 1", "5 + 2345", "9999 + 1", "2 + 3", "0 + 0",
                       "6543 − 1222", "1000 − 17", "82 − 36", "500 − 9", "0 − 0", "250 − 250"):
            a, op, b = parse(source)
            for q in self.series(source, 10):
                x, _, y = parse(q)
                self.assertEqual((len(str(x)), len(str(y))), (len(str(a)), len(str(b))))
                self.assertEqual(column_pattern(x, op, y), column_pattern(a, op, b))

    def test_tables_and_divisions(self):
        for q in self.series("7 × 8", 10):
            self.assertEqual(parse(q)[0], 7)
        for q in self.series("354 x 7", 10):
            x, _, y = parse(q)
            self.assertTrue(100 <= x <= 999 and y == 7)
        for q in self.series("56 ÷ 8", 10):
            self.assertEqual(parse(q)[2], 8)
        for q in self.series("223 * 23", 10):
            x, _, y = parse(q)
            self.assertTrue(100 <= x <= 999 and 10 <= y <= 99)

    def test_levels(self):
        for source in ("38 + 27", "82 − 31"):
            for q in self.series(source, 5, "facile"):
                x, op, y = parse(q)
                self.assertTrue(max(x, y) < 10 and not any(column_pattern(x, op, y)))
            for q in self.series(source, 5, "difficile"):
                x, op, y = parse(q)
                self.assertTrue(min(x, y) >= 100 and any(column_pattern(x, op, y)))
        for source in ("7 × 8", "56 ÷ 7"):
            for q in self.series(source, 5, "difficile"):
                x, op, y = parse(q)
                self.assertGreater(y if op == "×" else x // y, 12)

    def test_new_round(self):
        first = self.series("38 + 27", 10)
        self.assertEqual(first, self.series("38 + 27 = 64", 10))   # no role for a copied result
        reversed_first = [f"{parse(q)[2]}+{parse(q)[0]}" for q in first]
        second = self.series("38 + 27", 10, previous=reversed_first)
        self.assertTrue(set(map(key, first)).isdisjoint(map(key, second)))
        first = self.series("7 × 8", 10)
        second = self.series("7 × 8", 10, previous=first)
        self.assertEqual(len(set(first + second)), 11)              # all other factors before repeats
        with self.assertRaisesRegex(ValueError, "plus courte"):
            self.series("7 × 3", 10, "facile")
        with self.assertRaises(ValueError):
            self.series("9999 ÷ 9999")

    def test_independent_check(self):
        with patch.object(exos, "g_table", return_value=("7 × 8", -1, [], "", "", "", None)):
            with self.assertRaisesRegex(ValueError, "vérifier"):
                variantes.serie("7 × 8")

    def test_display_and_game(self):
        game = exos.Exos(rng=random.Random(8))
        for source in ("38 + 27", "94 - 12", "9999 × 9999", "9999 ÷ 1"):
            game.similaires(source)
            items = game.run["items"]
            view = game.public()["cur"]
            self.assertNotIn("answer", view)
            self.assertNotIn("expression", view)
            self.assertTrue(view["similaires"])
            self.assertEqual(view["clavier"], "num")
            self.assertEqual(game.repondre(items[0]["wrong"][0]), "indice")
            self.assertTrue(game.repondre(items[0]["answer"]))

    def test_auto_on_next_round(self):
        for score, hint, width in ((0, False, 1), (2, False, 2), (3, True, 2), (3, False, 3)):
            game = exos.Exos(rng=random.Random(8))
            game.similaires("38 + 27", 3, "auto")
            for i in range(3):
                if hint:
                    game.indice()
                if i < score:
                    game.repondre(game.cur["answer"])
                else:
                    game.passer()
                game.passer()
            self.assertEqual(game.public()["cur"]["bons"], score)
            game.encore()
            self.assertEqual(len(game.cur["q"].split()[0]), width)


class Endpoints(unittest.IsolatedAsyncioTestCase):
    async def test_private_model_and_shared_game(self):
        app, hub = web.Application(), Hub({}, demo=True)
        with tempfile.TemporaryDirectory() as d:
            game = exos.setup(hub, d)
            hub.exos_task.cancel()
            exos.routes(hub, app, "token")
            phone = {"Host": "pixel.local:8080"}
            access = {**phone, "X-Pixel-Token": "token"}
            analysis, series = "/api/exercices/analyse", "/api/exercices/serie"
            source = {"expression": "38 + 27", "nombre": 3}
            async with TestClient(TestServer(app)) as client:
                for url in (analysis, series):
                    self.assertEqual((await client.post(url, json=source, headers=phone)).status, 403)
                    self.assertEqual((await client.post(url, data="38 + 27", headers=access)).status, 415)
                    self.assertEqual((await client.post(url, json={"expression": "1" * 2049}, headers=access)).status, 413)
                    self.assertEqual((await client.post(url, json={"expression": "8/0"}, headers=access)).status, 400)
                response = await client.post(analysis, json=source, headers=access)
                self.assertEqual(response.headers["Cache-Control"], "no-store")
                self.assertIn("avec retenue", (await response.json())["description"])
                for bad in ({"nombre": False}, {"nombre": 100}, {"difficulte": []}):
                    self.assertEqual((await client.post(series, json={**source, **bad}, headers=access)).status, 400)
                self.assertIsNone(game.cur)
                self.assertEqual((await client.post(series, json=source, headers=access)).status, 200)
                question = hub.s["exos"]["cur"]
                self.assertEqual((question["n"], question["kind"]), (3, "addition"))
                self.assertNotIn("38 + 27", str(hub.snapshot()))
                self.assertNotIn("answer", question)
                self.assertEqual((await client.post(series, json=source, headers=access)).status, 409)
                self.assertEqual(game.cur["id"], question["id"])
                await hub.dispatch("exos.repondre", {"value": game.cur["answer"], "id": question["id"]})
                self.assertEqual(exos.Exos(game.path).stats["par_type"]["addition"], {"n": 1, "ok": 1})
                self.assertNotIn("38 + 27", game.path.read_text())


if __name__ == "__main__":
    unittest.main()
