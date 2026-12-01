import functools,http.server,threading,sys
from playwright.sync_api import sync_playwright
s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=sys.argv[1]))
threading.Thread(target=s.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch();page=b.new_page(viewport={"width":390,"height":844})
  page.goto(f"http://127.0.0.1:{s.server_port}/")
  page.wait_for_function("!document.querySelector('#send').disabled")
  page.locator("#send").click()
  page.wait_for_function("document.querySelector('#reply').textContent.includes('15 phút')")
  page.select_option("#engine","neural")
  page.locator("#send").click()
  page.wait_for_function("document.querySelector('#result').textContent.includes('transformer-22k-constrained')")
  assert "15 phút" in page.locator("#reply").text_content()
  page.select_option("#state","fault");page.locator("#question").fill("bật")
  page.locator("#send").click()
  page.wait_for_function("document.querySelector('#result').textContent.includes('denied')")
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
  b.close()
 print("PASS mobile browser rule/neural/denial")
finally:s.shutdown()
