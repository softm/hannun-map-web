"""Serve the calling project's local build in memory. Never call production APIs."""
import mimetypes
import os
from pathlib import Path
from shutil import which
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent
ORIGIN = "http://127.0.0.1:8917"
SIZES = [(320, 568), (390, 844), (740, 360), (1360, 850)]
CHECK = (HERE / "check.js").read_text()


def run(browser, site, entry, query, fixture):
    def serve(route):
        url = urlsplit(route.request.url)
        if f"{url.scheme}://{url.netloc}" != ORIGIN:
            return route.abort()
        path = (site / (unquote(url.path).lstrip("/") or "index.html")).resolve()
        if not path.is_relative_to(site) or not path.is_file():
            return route.fulfill(status=404)
        if entry and url.path.endswith(entry):
            return route.fulfill(content_type="text/javascript", body=path.read_text() + "\n;" + fixture)
        route.fulfill(content_type=mimetypes.guess_type(path)[0] or "application/octet-stream",
                      body=path.read_bytes())

    for width, height in SIZES:
        print(f"detail {width}x{height}", flush=True)
        page = browser.new_page(viewport=dict(width=width, height=height), service_workers="block",
                                reduced_motion="reduce")
        page.on("pageerror", lambda error: print("page error:", error, flush=True))
        page.set_default_timeout(15000)
        page.route("**/*", serve)
        page.goto(ORIGIN + "/" + query)
        if not entry:
            page.evaluate(f"() => {{ {fixture} }}")
        page.wait_for_function("window.detailFixture?.ready?.() ?? !!window.detailFixture")
        page.evaluate(CHECK)
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN") or which("google-chrome"))
        run(browser, Path(os.getenv("SITE", "dist")).resolve(), os.getenv("ENTRY", "/js/app.js"),
            os.getenv("QUERY", ""), Path("tests/detail-popup.js").read_text())
        browser.close()
