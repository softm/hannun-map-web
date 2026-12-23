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
    status = page.locator("#layout-status").inner_text()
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
    page.click("#lookup button")
    page.click("#results button:first-child")
    assert "/directions/" in page.get_attribute("#route", "href")
    page.click("#reverse")
    page.wait_for_selector("#status:has-text('한눈로 12')")
    for key, label in [("plain", "JSON"), ("gzip", "GZIP")]:
        page.click("#" + key)
        page.wait_for_selector(f"#status:has-text('{label} · 연습 데이터 2건')")
    page.context.grant_permissions(["geolocation"])
    page.context.set_geolocation({"latitude": 37, "longitude": 127})
    page.click("#locate")
    page.wait_for_selector("#status:has-text('37.00000')")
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
