from playwright.sync_api import sync_playwright, Error
from check import CHECK, HERE, SIZES, which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
    page = browser.new_page()
    page.set_content('<main style="height:200px;overflow:auto"></main>')
    page.add_style_tag(path=HERE.parents[1] / "src/detail-cards.css")
    page.evaluate("""() => {
        const pane = document.querySelector('main');
        function draw() {
            pane.innerHTML = '<section data-hn-card style="height:600px"><span data-hn-badge>미확인</span><button>갱신</button></section>';
        }
        window.detailFixture = {root:'main', scroller:()=>pane, badge:'span', target:'button',
            expected:[['span','미확인']], open:draw, refresh() {
                draw();
                pane.querySelector('button').focus({preventScroll:true});
                window.fault?.(pane);
            }};
    }""")
    for width, height in SIZES:
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate(CHECK)
    for defect, reason in [
        ("pane.scrollTop=0", "scroll "),
        ("document.activeElement.blur()", "lost focus"),
        ("pane.querySelector('span').textContent='정상'", "missing 미확인"),
        ("pane.querySelector('section').style.width='200vw'", "overflow"),
        ("pane.querySelector('span').style.whiteSpace='nowrap'", "overflow"),
        ("pane.insertAdjacentHTML('beforeend','상태 집계 기준')", "retired text"),
        ("pane.insertAdjacentHTML('beforeend','<p>제공하는 자료와 실제 상황은 다를 수 있습니다.</p>'.repeat(2))", "duplicate explanation"),
    ]:
        page.evaluate("() => {window.fault = pane => {" + defect + "}}")
        try:
            page.evaluate(CHECK)
        except Error as error:
            assert reason in str(error), error
        else:
            raise AssertionError(defect)
    browser.close()
