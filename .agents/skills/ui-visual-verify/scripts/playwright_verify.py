#!/usr/bin/env python3
"""
Automated Playwright smoke check & multi-viewport screenshot capture for VenDee Care.

Uses system Google Chrome (/usr/bin/google-chrome) when available so no extra
browser download is required. Injects deterministic current-month (Asia/Bangkok)
localStorage seed data via dev-preview-env/scripts/generate_seed_payload.mjs.

Example:
  python3 .agents/skills/ui-visual-verify/scripts/playwright_verify.py \
    --base-url http://localhost:3000 \
    --routes /,/customers,/medications,/dashboard,/settings \
    --viewports iphone15,iphone17promax \
    --themes light \
    --out-dir /path/to/artifacts/scratch/ui-verify
"""

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

VIEWPORT_PRESETS = {
    "iphone15": {
        "label": "iPhone 15 (390x844 @3x)",
        "viewport": {"width": 390, "height": 844},
        "device_scale_factor": 3,
        "is_mobile": True,
        "has_touch": True,
    },
    "iphone17promax": {
        "label": "iPhone 17 Pro Max (440x956 @3x)",
        "viewport": {"width": 440, "height": 956},
        "device_scale_factor": 3,
        "is_mobile": True,
        "has_touch": True,
    },
    "desktop": {
        "label": "Desktop (1280x800 @2x)",
        "viewport": {"width": 1280, "height": 800},
        "device_scale_factor": 2,
        "is_mobile": False,
        "has_touch": False,
    },
}

BAD_TOKEN_PATTERNS = [
    (r"\bundefined\b", "undefined"),
    (r"\bNaN\b", "NaN"),
    (r"\[object Object\]", "[object Object]"),
    (r"฿\s*NaN", "฿NaN"),
    (r"Invalid date", "Invalid date"),
]

NEXT_ERROR_MARKERS = [
    "Application error: a client-side exception",
    "Unhandled Runtime Error",
    "Hydration failed",
    "This page could not be found.",
]


def repo_root() -> Path:
    return Path(__file__).resolve().parents[4]


def find_chrome_executable() -> str | None:
    for candidate in (
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
    ):
        if os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return None


def load_seed_payload(mode: str, theme: str, empty: bool) -> dict[str, str]:
    script = (
        repo_root()
        / ".agents"
        / "skills"
        / "dev-preview-env"
        / "scripts"
        / "generate_seed_payload.mjs"
    )
    cmd = ["node", str(script), "--mode", mode, "--theme", theme]
    if empty:
        cmd.append("--empty")
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out)


def slugify_route(route: str) -> str:
    clean = route.strip("/")
    if not clean:
        return "home"
    return re.sub(r"[^a-zA-Z0-9_-]+", "_", clean)


def build_init_script(payload: dict[str, str]) -> str:
    encoded = json.dumps(payload, ensure_ascii=False)
    return f"""
    (() => {{
      const seed = {encoded};
      try {{
        for (const [k, v] of Object.entries(seed)) {{
          window.localStorage.setItem(k, v);
        }}
      }} catch (e) {{
        console.error("Failed to inject seed payload:", e);
      }}
    }})();
    """


def main() -> int:
    parser = argparse.ArgumentParser(description="VenDee Care Playwright UI verifier")
    parser.add_argument("--base-url", default="http://localhost:3000")
    parser.add_argument("--routes", default="/,/customers,/medications,/dashboard,/settings")
    parser.add_argument("--viewports", default="iphone15,iphone17promax")
    parser.add_argument("--themes", default="light")
    parser.add_argument("--mode", choices=["isolated", "supabase"], default="isolated")
    parser.add_argument("--empty", action="store_true", help="Seed empty arrays instead of sample records")
    parser.add_argument("--no-seed", action="store_true", help="Skip localStorage seed injection")
    parser.add_argument("--out-dir", default="/tmp/vendee-ui-verify")
    parser.add_argument("--expect-text", default="", help="Comma-separated substrings required in visible text")
    parser.add_argument("--forbid-text", default="", help="Comma-separated substrings forbidden in visible text")
    parser.add_argument("--full-page", action="store_true", help="Capture full scrollable page")
    parser.add_argument("--wait-ms", type=int, default=1200, help="Extra settle time after networkidle")
    parser.add_argument("--timeout-ms", type=int, default=30000)
    args = parser.parse_args()

    base_url = args.base_url.rstrip("/")
    base_origin = f"{urlparse(base_url).scheme}://{urlparse(base_url).netloc}"
    routes = [r.strip() if r.strip().startswith("/") else f"/{r.strip()}" for r in args.routes.split(",") if r.strip()]
    viewports = [v.strip() for v in args.viewports.split(",") if v.strip()]
    themes = [t.strip() for t in args.themes.split(",") if t.strip()]
    expect_texts = [s.strip() for s in args.expect_text.split(",") if s.strip()]
    forbid_texts = [s.strip() for s in args.forbid_text.split(",") if s.strip()]

    for vp in viewports:
        if vp not in VIEWPORT_PRESETS:
            print(f"ERROR: Unknown viewport '{vp}'. Choices: {', '.join(VIEWPORT_PRESETS)}", file=sys.stderr)
            return 2

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    chrome_path = find_chrome_executable()
    launch_kwargs: dict = {
        "headless": True,
        "args": ["--no-sandbox", "--disable-dev-shm-usage"],
    }
    if chrome_path:
        launch_kwargs["executable_path"] = chrome_path

    results = []
    any_failed = False

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        try:
            for theme in themes:
                payload = None if args.no_seed else load_seed_payload(args.mode, theme, args.empty)
                for vp_key in viewports:
                    preset = VIEWPORT_PRESETS[vp_key]
                    context = browser.new_context(
                        viewport=preset["viewport"],
                        device_scale_factor=preset["device_scale_factor"],
                        is_mobile=preset["is_mobile"],
                        has_touch=preset["has_touch"],
                        color_scheme="dark" if theme == "dark" else "light",
                        locale="th-TH",
                        timezone_id="Asia/Bangkok",
                    )
                    if payload is not None:
                        context.add_init_script(build_init_script(payload))

                    for route in routes:
                        page = context.new_page()
                        console_errors: list[str] = []
                        page_errors: list[str] = []
                        http_failures: list[str] = []

                        def handle_console(msg):
                            if msg.type == "error":
                                txt = msg.text
                                # Ignore benign missing favicon noise if any
                                if "favicon.ico" in txt and "404" in txt:
                                    return
                                console_errors.append(txt)

                        def handle_response(resp):
                            if resp.status >= 400 and resp.url.startswith(base_origin):
                                if resp.url.endswith("/favicon.ico") and resp.status == 404:
                                    return
                                http_failures.append(f"{resp.status} {resp.url}")

                        page.on("console", handle_console)
                        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
                        page.on("response", handle_response)

                        url = f"{base_url}{route}"
                        slug = slugify_route(route)
                        screenshot_path = out_dir / f"{slug}__{vp_key}__{theme}.png"

                        nav_error = None
                        try:
                            page.goto(url, wait_until="domcontentloaded", timeout=args.timeout_ms)
                            try:
                                page.wait_for_load_state("networkidle", timeout=10000)
                            except Exception:
                                pass
                            page.wait_for_timeout(args.wait_ms)
                        except Exception as exc:
                            nav_error = str(exc)

                        metrics = {
                            "text": "",
                            "scrollWidth": 0,
                            "innerWidth": preset["viewport"]["width"],
                            "hasNextErrorOverlay": False,
                            "hasDarkClass": False,
                        }
                        if not nav_error:
                            try:
                                metrics = page.evaluate(
                                    """() => ({
                                      text: document.body ? document.body.innerText : "",
                                      scrollWidth: document.documentElement.scrollWidth,
                                      innerWidth: window.innerWidth,
                                      hasNextErrorOverlay: Boolean(
                                        document.querySelector('[data-nextjs-dialog]') ||
                                        document.querySelector('nextjs-portal')?.shadowRoot?.querySelector('[data-nextjs-dialog]')
                                      ),
                                      hasDarkClass: document.documentElement.classList.contains('dark')
                                    })"""
                                )
                            except Exception as exc:
                                nav_error = f"DOM evaluation failed: {exc}"

                        try:
                            page.screenshot(path=str(screenshot_path), full_page=args.full_page)
                        except Exception as exc:
                            nav_error = nav_error or f"Screenshot failed: {exc}"

                        page.close()

                        # Evaluate 4 Gates
                        visible_text = metrics.get("text", "")
                        bad_tokens_found = [
                            label for pat, label in BAD_TOKEN_PATTERNS if re.search(pat, visible_text)
                        ]
                        error_markers_found = [
                            marker for marker in NEXT_ERROR_MARKERS if marker in visible_text
                        ]
                        missing_expected = [s for s in expect_texts if s not in visible_text]
                        present_forbidden = [s for s in forbid_texts if s in visible_text]
                        overflow_px = metrics.get("scrollWidth", 0) - metrics.get("innerWidth", 0)

                        gate_runtime = (
                            nav_error is None
                            and len(page_errors) == 0
                            and len(console_errors) == 0
                            and not metrics.get("hasNextErrorOverlay", False)
                            and len(error_markers_found) == 0
                        )
                        gate_network = len(http_failures) == 0
                        gate_content = (
                            len(visible_text.strip()) > 0
                            and len(bad_tokens_found) == 0
                            and len(missing_expected) == 0
                            and len(present_forbidden) == 0
                        )
                        gate_layout = overflow_px <= 1

                        passed = gate_runtime and gate_network and gate_content and gate_layout
                        if not passed:
                            any_failed = True

                        entry = {
                            "route": route,
                            "viewport": vp_key,
                            "viewportLabel": preset["label"],
                            "theme": theme,
                            "hasDarkClass": metrics.get("hasDarkClass", False),
                            "passed": passed,
                            "gates": {
                                "runtime": gate_runtime,
                                "network": gate_network,
                                "content": gate_content,
                                "layout": gate_layout,
                            },
                            "overflowPx": overflow_px,
                            "consoleErrors": console_errors,
                            "pageErrors": page_errors,
                            "httpFailures": http_failures,
                            "badTokensFound": bad_tokens_found,
                            "errorMarkersFound": error_markers_found,
                            "missingExpected": missing_expected,
                            "presentForbidden": present_forbidden,
                            "navError": nav_error,
                            "screenshot": str(screenshot_path),
                            "textSample": visible_text.strip()[:300],
                        }
                        results.append(entry)

                        status = "PASS" if passed else "FAIL"
                        print(
                            f"[{status}] {route:<16} {vp_key:<14} {theme:<5} "
                            f"rt={'ok' if gate_runtime else 'ERR'} "
                            f"net={'ok' if gate_network else 'ERR'} "
                            f"txt={'ok' if gate_content else 'ERR'} "
                            f"ovf={overflow_px:+d}px "
                            f"-> {screenshot_path.name}"
                        )
                        if not passed:
                            for detail_key in (
                                "navError",
                                "pageErrors",
                                "consoleErrors",
                                "httpFailures",
                                "badTokensFound",
                                "errorMarkersFound",
                                "missingExpected",
                                "presentForbidden",
                            ):
                                val = entry[detail_key]
                                if val:
                                    print(f"       {detail_key}: {val}")

                    context.close()
        finally:
            browser.close()

    summary = {
        "baseUrl": base_url,
        "chromePath": chrome_path,
        "mode": args.mode,
        "passed": not any_failed,
        "totalChecks": len(results),
        "failedChecks": sum(1 for r in results if not r["passed"]),
        "results": results,
    }
    summary_path = out_dir / "summary.json"
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSummary written to {summary_path} ({summary['totalChecks'] - summary['failedChecks']}/{summary['totalChecks']} passed)")
    return 1 if any_failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
