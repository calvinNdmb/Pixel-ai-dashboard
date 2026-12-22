"""From a photo on the phone to a playable series on Pixel's screen, with a local fake Messages API.

    python3 tests/test_photo_exos_web.py     # requires Python Playwright and its Chromium
    PHOTO_EXOS_PORT=8674 CHROMIUM_PATH=/usr/bin/chromium python3 tests/test_photo_exos_web.py

Also checks the existing lesson → quiz path. No API key, Pi, Stream Deck, phone or camera needed.
"""
import asyncio
import base64
import contextlib
import io
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import anthropic
from aiohttp import web
from aiohttp.test_utils import TestServer
from PIL import Image
from playwright.async_api import async_playwright, expect

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
import server  # noqa: E402
from pixel import cours  # noqa: E402

PORT = int(os.getenv("PHOTO_EXOS_PORT", "8673"))
TOKEN = "photo-test"
LESSON = "Les unités qui dépassent neuf donnent une retenue."
QUIZ = "Combien d’unités font une dizaine ?"


@contextlib.asynccontextmanager
async def pixel(client, directory):
    """Serve the real pages, HTTP routes and WebSocket in demo mode. Only the Claude client is local."""
    ready = asyncio.get_running_loop().create_future()

    class Site(web.TCPSite):
        async def start(self):
            await super().start()
            ready.set_result(self)

    class Claude(server.Claude):
        def __init__(self, hub, cfg):
            super().__init__(hub, cfg)
            self.client, self.anthropic = client, anthropic

    args = SimpleNamespace(demo=True, host="127.0.0.1", port=PORT)
    cfg = {"data_dir": directory, "claude": {"problemes": False}}
    with patch.object(server, "Claude", Claude), patch.object(server.Deck, "connect"), patch.object(web, "TCPSite", Site):
        task = asyncio.create_task(server.serve(args, cfg, Path(directory), TOKEN))
        try:
            await asyncio.wait((task, ready), timeout=10, return_when=asyncio.FIRST_COMPLETED)
            if task.done():
                task.result()
            assert ready.done(), "Pixel did not start"
            yield f"http://127.0.0.1:{PORT}/ancien?t={TOKEN}"
        finally:
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
            if ready.done():
                await ready.result()._runner.cleanup()


async def upload(phone, path, retry=False):
    panel = phone.locator("#exCours")
    if not retry:
        async with phone.expect_file_chooser() as picker:
            await panel.get_by_role("button", name=re.compile("Prendre en photo")).click()
        chooser = await picker.value
        assert await chooser.element.get_attribute("capture") == "environment"
        await chooser.set_files(APP / "preview.png")  # arbitrary large PNG, the local fake supplies the transcription
    await expect(panel.locator(".ex-shots img")).to_have_count(1)
    async with phone.expect_response("**" + path) as reply:
        await panel.get_by_role("button", name=re.compile("Envoyer à Pixel|Réessayer")).click()
    response = await reply.value
    assert response.request.headers.get("x-pixel-token") == TOKEN
    content = await response.json()
    assert response.ok and content["ok"] and content["pages"] == 1, content
    return content["id"]


async def flow(phone, kiosk):
    await phone.locator(".exos-go").click()
    panel = phone.locator("#exCours")
    await expect(panel.get_by_role("button", name="Prendre en photo")).to_be_hidden()
    await panel.locator(".ex-lessons summary").click()
    await upload(phone, "/api/cours")
    await panel.get_by_text("Voir le texte", exact=True).click()
    await expect(panel.locator("pre")).to_have_text(LESSON)
    await expect(panel.locator(".ex-shots img")).to_have_count(0)
    await panel.get_by_role("button", name="Quiz", exact=True).click()
    await expect(phone.locator(".ex-question")).to_have_text(QUIZ)
    await phone.locator(".ex-actions").get_by_text("Arrêter", exact=True).click()
    print("OK   a photographed lesson still opens a quiz")

    await phone.locator("#exPhotoGo").click()
    # A phone linked by typing its address may not yet have granted Android camera access.
    await phone.evaluate("""() => {
        window.PixelPhotoPermission = true;
        window.PixelCameraGranted = false;
        window.ReactNativeWebView = {postMessage: text => {
          if (JSON.parse(text).photo_permission) PixelCours.cameraReady(false);
        }};
    }""")
    await panel.get_by_role("button", name="Prendre en photo").click()
    await expect(panel.locator(".ex-msg")).to_contain_text("galerie")
    await expect(panel.get_by_role("button", name="Choisir des photos")).to_be_enabled()
    await phone.evaluate("() => {window.PixelCameraGranted = true; PixelCours.cameraReady(true);}")
    failed = await upload(phone, "/api/exercices/photo")
    await expect(panel.locator(".ex-msg")).to_contain_text(cours.NO_EXERCISE, timeout=10000)
    # Lose the first poll after a successful retry. Recovery must not upload (or charge) twice.
    await phone.route("**/api/lectures/*", lambda route: route.abort(), times=1)
    second = await upload(phone, "/api/exercices/photo", retry=True)
    assert failed != second
    await expect(panel.locator(".ex-shots img")).to_have_count(1)
    async with phone.expect_response("**/api/lectures/" + second):
        await panel.get_by_role("button", name="Vérifier la lecture").click()
    print("OK   after a lost connection, the phone resumes the same reading")
    choices = panel.locator(".ex-sources button")
    await expect(choices).to_have_count(2, timeout=10000)
    await choices.nth(1).click()
    source = phone.locator("#exExpression")
    await expect(source).to_have_value(re.compile(r"38\s*[-−]\s*27"))
    await expect(phone.locator("#exSkill")).to_contain_text("incertaine")
    await source.fill("38 ÷ 0")
    await expect(panel.locator(".ex-model [role=alert]")).to_contain_text("zéro")
    await expect(phone.locator("#exStartSeries")).to_be_disabled()
    await source.fill("38 + 27")
    await expect(phone.locator("#exSkill")).to_contain_text("avec retenue")
    await expect(phone.locator("#exCount")).to_be_hidden()
    await expect(phone.locator("#exStartSeries")).to_have_text("Lancer 5 exercices")
    await panel.locator(".ex-adjust summary").click()
    await panel.get_by_role("button", name="Garder ce modèle").click()
    await expect(panel.locator(".ex-library summary")).to_contain_text("(1)")
    await expect(phone.locator("#exCount")).to_have_value("5")
    await phone.locator("#exCount").select_option("3")
    await expect(phone.locator("#exStartSeries")).to_have_text("Lancer 3 exercices")
    await expect(phone.locator("#exDifficulty")).to_have_value("identique")
    await phone.locator("#exStartSeries").click()
    print("OK   unreadable photo retained for retry, then an uncertain calculation selected and corrected")

    seen = {(27, 38)}
    for index in range(1, 5):
        await phone.wait_for_function(
            "() => window.PixelExos?.state?.cur?.etat === 'question' && PixelExos.state.cur.similaires")
        question = await phone.evaluate("PixelExos.state.cur")
        assert question["kind"] == "addition" and "answer" not in question and "explication" not in question, question
        assert (question["i"], question["n"]) == ((index - 1) % 3 + 1, 3)
        await expect(phone.locator(".ex-question")).to_have_text(question["q"])
        await kiosk.wait_for_function(
            "q => PixelExos.state?.cur?.id === q.id && PixelExos.state.cur.q === q.q && Screens.local.scr === 'visage'",
            arg=question)
        match = re.fullmatch(r"(\d{2})\s*\+\s*(\d{2})\s*=\s*\?", question["q"])
        assert match, question
        a, b = map(int, match.groups())
        key = tuple(sorted((a, b)))
        assert a % 10 + b % 10 >= 10 and key not in seen, question
        seen.add(key)
        if index == 4:
            print("OK   new series, same constraint, different numbers")
            break
        answer = str(a + b)
        buttons = phone.locator(".ex-choices")
        if index == 1:
            wrong = next(choice for choice in question["choices"] if choice != answer)
            await buttons.get_by_text(wrong, exact=True).click()
            await expect(phone.locator(".ex-hint")).to_be_visible()
        await buttons.get_by_text(answer, exact=True).click()
        await expect(phone.locator(".ex-result.ok")).to_be_visible()
        await expect(buttons.locator(".right")).to_have_text(answer)
        if index < 3:
            await phone.locator(".ex-actions").get_by_text("Suivant", exact=True).click()
        else:
            await expect(phone.locator(".ex-score")).to_have_text("3 / 3", timeout=10000)
            await phone.get_by_role("button", name="Nouvelle série").click()
            print("OK   both screens in sync, with a hint, verified answers and the right score")

    await phone.locator(".ex-actions").get_by_text("Arrêter", exact=True).click()
    await expect(panel).to_be_visible()
    await phone.reload()
    await phone.locator("#exPhotoGo").click()
    await expect(panel.locator(".ex-shots img")).to_have_count(0)
    await panel.locator(".ex-library summary").click()
    await panel.get_by_role("button", name="38 + 27", exact=True).click()
    await expect(source).to_have_value("38 + 27")
    await panel.get_by_role("button", name="Retirer 38 + 27").click()
    await expect(panel.locator(".ex-library")).to_be_hidden()
    print("OK   saved model without photo reused after reload, then forgotten")


async def main():
    calls, errors = [], []
    results = [
        {"lisible": True, "titre": "Les retenues", "matiere": "maths", "niveau": "CE2", "resume": "", "texte": LESSON},
        {"titre": "Les retenues", "questions": [{"question": QUIZ, "bonne_reponse": "10",
            "mauvaises_reponses": ["9", "11", "100"], "indice": "Compte sur tes doigts.", "explication": "10 unités."}]},
        {"exercices": []},
        {"exercices": [{"expression": "7 × 8", "incertain": False}, {"expression": "38 − 27", "incertain": True}]},
    ]

    async def messages(request):
        body = await request.json()
        calls.append(body["messages"][0]["content"])
        return web.json_response({"id": "msg_test", "type": "message", "role": "assistant", "model": body["model"],
                                  "content": [{"type": "text", "text": json.dumps(results[len(calls) - 1])}],
                                  "stop_reason": "end_turn", "stop_sequence": None,
                                  "usage": {"input_tokens": 2000, "output_tokens": 250}})

    api = web.Application(client_max_size=6 * 1024 * 1024)
    api.router.add_post("/v1/messages", messages)
    with tempfile.TemporaryDirectory() as directory:
        async with (
            TestServer(api) as fake,
            anthropic.AsyncAnthropic(api_key="test", base_url=str(fake.make_url("/")), max_retries=0) as client,
            pixel(client, directory) as url,
            async_playwright() as pw,
            await pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH")) as browser,
        ):
            phone = await browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            kiosk = await browser.new_page(viewport={"width": 800, "height": 480})
            for page in (phone, kiosk):
                page.set_default_timeout(10000)
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                await page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda route: route.abort())
            await kiosk.goto(url + "&kiosk=1")
            await phone.goto(url)
            await flow(phone, kiosk)
    assert not errors, errors
    assert len(calls) == 4 and LESSON in calls[1], "the generated series must not call Claude"
    for i in (0, 2, 3):
        photo, text = calls[i]
        assert photo["type"] == "image" and photo["source"]["media_type"] == "image/jpeg" and text["type"] == "text"
        with Image.open(io.BytesIO(base64.b64decode(photo["source"]["data"]))) as image:
            assert image.format == "JPEG" and max(image.size) == 1568
    assert calls[2][0] == calls[3][0], "the same photo should be resent"
    print("OK   only local Messages calls for the lesson, quiz and two photo reads, JPEGs resized by the phone")


if __name__ == "__main__":
    asyncio.run(main())
