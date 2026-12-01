"""Portable, real-origin browser harness; all test data stays in isolated profiles."""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "app/src/main/assets"
OUTPUT = Path(os.environ.get("WARDROBE_TEST_OUTPUT", ROOT / "tests/artifacts"))


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextmanager
def app_origin():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ASSETS)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/index.html"
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def browser_options(playwright):
    options = {"headless": True}
    executable = os.environ.get("WARDROBE_BROWSER_PATH")
    channel = os.environ.get("WARDROBE_BROWSER_CHANNEL")
    if executable:
        options["executable_path"] = executable
    elif channel:
        options["channel"] = channel
    elif not Path(playwright.chromium.executable_path).exists():
        candidates = [
            Path(os.environ.get("PROGRAMFILES", "C:/Program Files")) / "Google/Chrome/Application/chrome.exe",
            Path(os.environ.get("PROGRAMFILES(X86)", "C:/Program Files (x86)")) / "Microsoft/Edge/Application/msedge.exe",
            Path("/usr/bin/chromium"),
            Path("/usr/bin/chromium-browser"),
            Path("/usr/bin/google-chrome"),
        ]
        found = next((path for path in candidates if path.is_file()), None)
        if found:
            options["executable_path"] = str(found)
    return options


def launch_browser(playwright):
    return playwright.chromium.launch(**browser_options(playwright))


def block_external_requests(context):
    # Local-only suites must never accidentally call a live provider.
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith("http://127.0.0.1:") else route.abort())


def open_app(page, origin):
    page.set_default_timeout(10000)
    page.goto(origin)
    page.wait_for_function("() => document.querySelector('#app')?.children.length > 0")


def screenshot(page, name):
    OUTPUT.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(OUTPUT / name), full_page=False)
