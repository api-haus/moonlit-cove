"""Verify a packaged page plays offline and a normal refresh takes an update."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys

from playwright.sync_api import sync_playwright


class ReleaseHandler(SimpleHTTPRequestHandler):
    revision = b"first"
    status = 200

    def do_GET(self):
        if self.path.partition("?")[0] != "/":
            return super().do_GET()
        status = type(self).status
        body = (Path(self.directory) / "index.html").read_bytes().replace(
            b"<title>", b'<meta name="test-release" content="' + type(self).revision + b'"><title>', 1
        )
        if status != 200:
            body = b"Unavailable"
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_args):
        pass


dist = Path(__file__).parent / "dist"
handler = partial(ReleaseHandler, directory=dist)
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as pw:
            browser_cache = Path.home() / "Library/Caches/ms-playwright"
            exe = next(browser_cache.glob(
                "chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell"
            ), None)
            browser = pw.chromium.launch(executable_path=str(exe) if exe else None, args=["--mute-audio"]+(["--enable-gpu","--use-angle=metal"] if sys.platform=="darwin" else []))
            context = browser.new_context()
            page = context.new_page()
            page.set_default_timeout(10000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.add_init_script("""(() => {
              const connect = AudioNode.prototype.connect;
              AudioNode.prototype.connect = function(destination, ...args) {
                if (destination === this.context.destination) {
                  const analyser = this.context.createAnalyser();
                  connect.call(this, analyser);
                  window.offlinePeak = () => {
                    const samples = new Float32Array(analyser.fftSize);
                    analyser.getFloatTimeDomainData(samples);
                    return Math.max(...samples.map(Math.abs));
                  };
                }
                return connect.call(this, destination, ...args);
              };
            })()""")
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            revision = page.locator('meta[name="test-release"]')
            assert revision.get_attribute("content") == "first"
            page.wait_for_function("navigator.serviceWorker.controller !== null")

            context.set_offline(True)
            page.reload()
            assert revision.get_attribute("content") == "first"
            assert page.evaluate('''async()=>{
              const names=new Set(document.documentElement.innerHTML.match(/textures\\/[\\w.-]+avif/g));
              for(const name of names)if(!(await caches.match(new URL(name,location.href))))return false;
              return names.size>0
            }'''), "Textures are not kept for offline use"
            page.get_by_role("button", name="Play Moonlit Cove").click()
            page.wait_for_function("document.body.classList.contains('playing') || document.querySelector('#error').textContent")
            assert not page.locator('#error').text_content(), page.locator('#error').text_content()
            page.wait_for_function("window.offlinePeak?.() > 0.001")

            context.set_offline(False)
            ReleaseHandler.status = 503
            page.reload()
            assert revision.get_attribute("content") == "first"

            ReleaseHandler.status = 200
            ReleaseHandler.revision = b"second"
            page.reload()
            assert revision.get_attribute("content") == "second"
            context.set_offline(True)
            page.reload()
            assert revision.get_attribute("content") == "second"
            assert not errors, errors
            browser.close()
            print("Offline audio, server outage, first refresh after reconnect, and updated offline copy passed.")
    finally:
        server.shutdown()
        thread.join()
