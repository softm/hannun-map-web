"""Run the sample on loopback with locally installed Chrome."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


def check(browser, width, height, url):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(url)
    page.wait_for_selector('[data-mode=split][aria-pressed=true]')
    page.locator("#map").click(position={"x": 150, "y": 26})
    status = page.locator("output").inner_text()
    assert "아래" in status or "오른쪽" in status, status
    panel = page.locator("#panel")
    area = panel.bounding_box()
    page.mouse.move(area["x"] + 100, area["y"] + 12)
    page.mouse.down()
    page.mouse.move(area["x"] + 100, area["y"] - 55)
    page.mouse.up()
    assert page.locator("[data-mode=list]").get_attribute("aria-pressed") == "true"
    page.click("#back")
    assert page.locator("[data-mode=split]").get_attribute("aria-pressed") == "true"
    page.click("[data-mode=focus]")
    assert panel.is_hidden()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    print(width, height, status)
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
        for w, h in [(390, 844), (1440, 900), (844, 390)]:
            check(browser, w, h, f"http://127.0.0.1:{server.server_port}/examples/")
        browser.close()
    server.shutdown()
