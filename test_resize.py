"""Exercise the published or local cove with a high-DPI resize drag."""
from pathlib import Path
from os import environ
from statistics import median
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).parent / 'Moonlit Cove.html').resolve().as_uri()
with sync_playwright() as pw:
    installed = Path.home() / 'Library/Caches/ms-playwright'
    bundled = next(installed.glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
    expected_api = environ.get('COVE_RENDERER')
    flags = {
        'webgl2': ['--enable-unsafe-swiftshader'],
    }.get(expected_api, [])
    browser = pw.chromium.launch(executable_path=str(bundled) if bundled else None, headless=True, args=flags)
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
    if expected_api == 'canvas2d':
        # Chromium's disable-webgl flag can leave worker contexts enabled.
        page.add_init_script("""window.Blob = class extends Blob {
          constructor(parts, options){
            if(options?.type === 'text/javascript'){
              parts = [`const context = OffscreenCanvas.prototype.getContext;
                OffscreenCanvas.prototype.getContext = function(kind, ...options){
                  return kind === 'webgl2' ? null : context.call(this, kind, ...options);
                };`, ...parts];
            }
            super(parts, options);
          }
        }""")
    cdp = page.context.new_cdp_session(page)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    page.add_init_script("""window.frames = [];
    const send = Worker.prototype.postMessage;
    const initialized = new WeakSet();
    Worker.prototype.postMessage = function(data, ...transfer) {
      if (!initialized.has(this)) {
        initialized.add(this);
        this.addEventListener('message', ({data}) => {
          frames.push({done: data, at: performance.now()})
        })
      }
      if (typeof data.seconds === 'number') {
        frames.push({size: data.size, sent: performance.now()})
      }
      return send.call(this, data, ...transfer);
    };""")
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.wait_for_function("frames.filter(x => x.done && !x.done.resized).length >= 10")
    steady = page.evaluate("frames.splice(0)")
    for i in range(47):
        page.set_viewport_size({"width": 1050 + 17*i, "height": 650 + 5*i})
        page.wait_for_timeout(22)
    page.set_viewport_size({"width": 1511, "height": 836})
    released = page.evaluate("performance.now()")
    page.wait_for_function("frames.some(x => x.size?.[0] === 1511)")
    page.wait_for_function("""() => {
      const sent = frames.findIndex(x => x.size?.[0] === 1511);
      return frames.slice(sent+1).some(x => x.done?.resized);
    }""")
    page.wait_for_timeout(300)
    drag = page.evaluate("frames.splice(0)")
    sent_sizes = [e["size"][:2] for e in drag if e.get("size")]
    assert sent_sizes[-1] == [1511, 836]
    assert len(sent_sizes) <= 3, f"Uncoalesced resize messages: {sent_sizes}"
    peak_pending = pending = 0
    for event in drag:
        if "sent" in event:
            pending += 1
            peak_pending = max(peak_pending, pending)
        elif "done" in event:
            pending = max(0, pending - 1)
    assert peak_pending <= 1, "More than one frame was submitted at once"
    settled = [e for e in drag if e.get("done", {}).get("resized")][-1]["at"] - released
    samples = [e for e in steady if "done" in e and not e["done"]["resized"]]
    renderer = samples[-1]["done"]["api"]
    if expected_api:
        assert renderer == expected_api, renderer
    intervals = [b["at"]-a["at"] for a, b in zip(samples, samples[1:])]
    print(f"47-step drag plus final size: {len(sent_sizes)} resize draws, settled in {settled:.0f} ms")
    print(f"Steady state ({renderer}): {median(e['done']['drawMs'] for e in samples):.1f} ms draw, "
          f"{median(intervals):.1f} ms frame interval")

    page.emulate_media(reduced_motion="reduce")
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("""() => {
      const sent = frames.findIndex(x => x.size?.[0] === 390);
      return sent >= 0 && frames.slice(sent+1).some(x => x.done?.resized);
    }""")
    # On rotation the entire water band remains tappable.
    button = page.locator("#action").bounding_box()
    assert button["width"] == 390 and button["height"] >= 104
    assert abs(button["x"] + button["width"]/2 - 390*.5) < 1
    assert abs(button["y"] + button["height"]/2 - 844*.56) < 1
    frame_count = page.evaluate("frames.length")
    page.wait_for_timeout(350)
    assert page.evaluate("frames.length") == frame_count, "Reduced motion queued more frames"
    assert not errors, errors
    browser.close()
