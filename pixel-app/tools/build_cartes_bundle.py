#!/usr/bin/env python3
"""Build the new page (web/cartes/index.html) as ONE self-contained offline HTML file: Pixel sans Pi, for the Android app.

    python3 tools/build_cartes_bundle.py OUT.html

Like tools/build_app_bundle.py (the old page): window.PIXEL_LOCAL is set, and Pixel Lab's in-page stand-in for the server
(web/lab/demo-hub.js), web/local.js and web/cartes/local-cartes.js are loaded before the page's pont.js. Everything is
inlined: the styles, the fonts, the markup, every script of web/cartes/index.html in its order, the 3D engine
(web/cartes/kit/pixel-3d/, which pixel3d.js then does not load: window.PIXEL_3D_DEDANS). The build stops if a file is
missing or if anything would be loaded.
"""
import base64
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_app_bundle import WEB, script, version  # noqa: E402  (the same escaping and version as the old page's)

PAGE = WEB / "cartes" / "index.html"
# What demo-hub.js needs of the old page to run without its screen (screens.js): the moods and themes it lists, the rules of
# what it keeps (his character, meals, habits, souvenirs: without a file, its S[key] and its actions are not there)).
OLD = ["themes.js", "scenes/nourrir.js", "caractere.js", "habitudes.js", "souvenirs.js"]
HUB = ["lab/demo-hub.js", "variantes-local.js", "local.js", "cartes/local-cartes.js"]
KINDS = {".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2",
         ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp"}


def served(href, base=PAGE.parent):
    """The file of web/ behind an address: /app/… or app/… (the server serves web/ there), or relative to base."""
    clean = href.split("?")[0].split("#")[0]
    if re.match(r"[a-z]+:|//", clean, re.I):
        sys.exit(f"{href}: comes from the network, not in an offline page")
    m = re.match(r"/?app/(.*)", clean)
    path = (WEB / m.group(1) if m else base / clean).resolve()
    if WEB not in path.parents or not path.is_file():
        sys.exit(f"{href}: not a file of pixel-app/web (missing?)")
    return path


def style(path):
    css = re.sub(r"/\*.*?\*/", "", path.read_text(encoding="utf-8"), flags=re.S)

    def inline(m):
        href = m.group(2).strip()
        if href.startswith(("data:", "#", "%23")):
            return m.group(0)
        file = served(href, path.parent)
        kind = KINDS.get(file.suffix.lower())
        if not kind:
            sys.exit(f"{path}: url({href}): unknown type")
        return f'url("data:{kind};base64,' + base64.b64encode(file.read_bytes()).decode() + '")'

    # a quoted url() may hold quotes and brackets (an inline SVG): taken whole
    css = re.sub(r"url\(\s*([\"'])((?:(?!\1).)*)\1\s*\)|url\(\s*()([^\"')]*)\)",
                 lambda m: inline(m) if m.group(1) else inline(re.match(r"url\((\s*)([^)]*)\)", m.group(0))), css)
    if "@import" in css or "</style" in css.lower():
        sys.exit(f"{path}: @import or </style, not in an offline page")
    return css


def engine():
    """The 3D engine's files, in the order pixel3d.js loads them."""
    js = served("app/cartes/kit/pixel3d.js").read_text(encoding="utf-8")
    m = re.search(r"const FICHIERS\s*=\s*\[([^\]]*)\]", js)
    if not m:
        sys.exit("cartes/kit/pixel3d.js: its list FICHIERS is not found")
    if "PIXEL_3D_DEDANS" not in js:
        sys.exit("cartes/kit/pixel3d.js: it must load nothing when window.PIXEL_3D_DEDANS is set")
    return [f"cartes/kit/pixel-3d/{name}.js" for name in re.findall(r"'([^']+)'", m.group(1))]


def jokes():
    """His jokes, [question, answer]: the server only gives their number, ecrans/parler.js has the words (it reads this very file when there is a Pi)."""
    js = re.sub(r"/\*.*?\*/", "", served("app/scenes/habitudes.js").read_text(encoding="utf-8"), flags=re.S)
    found = [[a.replace("\\'", "'"), b.replace("\\'", "'")] for a, b in re.findall(r"B\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\)", js)]
    if len(found) < 5:
        sys.exit("scenes/habitudes.js: his jokes are not found")
    return found


def build():
    if not PAGE.is_file():
        sys.exit(f"{PAGE}: missing")
    page = re.sub(r"<!--.*?-->", "", PAGE.read_text(encoding="utf-8"), flags=re.S)
    head, rest = re.split(r"<body[^>]*>", page, maxsplit=1)
    opening = re.search(r"<body[^>]*>", page).group(0)
    tag = r'<script\b[^>]*?\bsrc="([^"]+)"[^>]*>\s*</script>'
    sources = [served(s).relative_to(WEB).as_posix() for s in re.findall(tag, page)]
    markup = re.sub(tag, "", re.split(r"</body>", rest)[0])
    inline_js = re.findall(r"<script\b[^>]*>(.*?)</script>", page, re.S)
    if any(s.strip() for s in inline_js):
        sys.exit("cartes/index.html: a script written in the page: put it in a .js file")
    if re.search(r"<(script|link|iframe|object|embed)\b|\b(src|srcset|poster)\s*=\s*[\"'](?!data:)|url\((?![\"']?(data:|#))", markup, re.I):
        sys.exit("cartes/index.html: the markup loads something (an image, a frame…): not in an offline page")
    if "cartes/pont.js" not in sources or "cartes/kit/pixel3d.js" not in sources:
        sys.exit("cartes/index.html: cartes/pont.js and cartes/kit/pixel3d.js must be among its scripts")

    early = [served(s).relative_to(WEB).as_posix() for s in re.findall(tag, head)]        # the head's scripts stay in the head
    order = [s for s in sources[len(early):] if s not in OLD + HUB and "/pixel-3d/" not in s]
    order[order.index("cartes/pont.js"):order.index("cartes/pont.js")] = OLD + HUB
    order[order.index("cartes/kit/pixel3d.js"):order.index("cartes/kit/pixel3d.js")] = engine()

    styles = re.findall(r'<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"', head)
    if not styles:
        sys.exit("cartes/index.html: no stylesheet")
    css = "\n".join(style(served(h)).strip() for h in styles)
    css += "\n" + "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", head, re.S))
    if re.search(r"@import|url\(\s*(?![\"']?(data:|#|%23))", css):
        sys.exit("cartes/index.html: a style would load something")
    metas = re.findall(r'<meta\s+(?:charset|name="(?:viewport|theme-color)")[^>]*>', head)
    title = re.search(r"<title>.*?</title>", head, re.S)
    htmltag = re.search(r"<html[^>]*>", page)

    config = {"v": 1, "built": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "version": version()}
    def inline(names):
        return [x for n in names for x in (f"<script>/* {n} */", script(served("app/" + n)).strip(), "</script>")]

    out = ["<!doctype html>", htmltag.group(0) if htmltag else '<html lang="fr">', "<head>", *metas, title.group(0) if title else "<title>Pixel</title>",
           "<style>", css, "</style>",
           "<script>window.PIXEL_LOCAL = " + json.dumps(config, ensure_ascii=False) + "; window.PIXEL_3D_DEDANS = true; window.PixelHabitudesPack = "
           + json.dumps({"blagues": jokes()}, ensure_ascii=False).replace("</", "<\\/") + ";</script>",
           *inline(early), "</head>", opening, markup.strip(), *inline(order), "</body>", "</html>"]
    return "\n".join(out) + "\n", early + order


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: python3 tools/build_cartes_bundle.py OUT.html")
    html, order = build()
    dest = Path(sys.argv[1])
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(html, encoding="utf-8")
    print(f"{dest}: {len(html.encode()) // 1024} Ko, Pixel sans Pi (cartes), scripts : {', '.join(order)}")


if __name__ == "__main__":
    main()
