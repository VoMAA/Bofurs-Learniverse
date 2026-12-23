#!/usr/bin/env python3
"""
Capture 14 upload-ready Google Play Store screenshots from the built Learniverse app:
  - 7 Portrait Phone PNGs   (1080x1920: 432x768 @ 2.5x) -> store-assets/screenshots/phone/
  - 7 Landscape Tablet PNGs (1920x1200: 1280x800 @ 1.5x) -> store-assets/screenshots/tablet/

Usage:
  /opt/pyenv/shims/python scripts/capture-store-screenshots.py [base_url]
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

BASE_URL = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://localhost:4173"
OUT_ROOT = Path(__file__).resolve().parent.parent / "store-assets" / "screenshots"

SCREENS = [
    ("01-home.png", "#home?skipIntro=1", None),
    ("02-phonics-trace.png", "#phonics/trace", None),
    ("03-counting-make5.png", "#counting/bonds", None),
    ("04-space-solar-system.png", "#space/build", None),
    ("05-colours-draw.png", "#colours/draw", "draw_space_dog"),
    ("06-shapes-puzzles.png", "#shapes/puzzle", None),
    ("07-memory-cards.png", "#memory/space", "flip_memory_pair"),
]

PROFILES = [
    ("phone", {"width": 432, "height": 768}, 2.5),
    ("tablet", {"width": 1280, "height": 800}, 1.5),
]


def wait_ready(page):
    page.evaluate(
        """async () => {
            await document.fonts.ready;
            const imgs = Array.from(document.querySelectorAll('img'));
            await Promise.all(imgs.map((img) => {
                if (img.complete) return Promise.resolve();
                return new Promise((res) => {
                    img.addEventListener('load', res, { once: true });
                    img.addEventListener('error', res, { once: true });
                    setTimeout(res, 2500);
                });
            }));
        }"""
    )
    page.wait_for_timeout(950)


def run_action(page, action):
    if action == "draw_space_dog":
        btn = page.locator('button[aria-label="Space Dog"]').first
        if btn.count() > 0:
            btn.click()
            wait_ready(page)
    elif action == "flip_memory_pair":
        cards = page.locator(".mem-card")
        if cards.count() >= 4:
            # Find matching pair on the 4-card deck (or just flip cards 0 & 2 and settle)
            cards.nth(0).click()
            page.wait_for_timeout(250)
            cards.nth(1).click()
            page.wait_for_timeout(450)
            # If cards flip back quickly on mismatch, retry 0 & 2; wait briefly for crisp mid-show state
            flipped = page.locator(".mem-card.is-flipped, .mem-card.is-matched").count()
            if flipped == 0:
                cards.nth(0).click()
                page.wait_for_timeout(220)
                cards.nth(2).click()
                page.wait_for_timeout(520)
            wait_ready(page)
            # Ensure at least 1 card front is visible right before screenshot
            if page.locator(".mem-card.is-flipped, .mem-card.is-matched").count() == 0:
                cards.nth(0).click()
                page.wait_for_timeout(450)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            args=[
                "--disable-gpu-sandbox",
                "--autoplay-policy=no-user-gesture-required",
            ]
        )
        for profile, viewport, dsf in PROFILES:
            out_dir = OUT_ROOT / profile
            out_dir.mkdir(parents=True, exist_ok=True)
            context = browser.new_context(
                viewport=viewport,
                device_scale_factor=dsf,
                reduced_motion="reduce",
            )
            page = context.new_page()
            # Pre-seed skipIntro flag via initial visit
            page.goto(f"{BASE_URL}/#home?skipIntro=1", wait_until="networkidle")
            page.evaluate(
                """() => {
                    localStorage.setItem('bofur_seen_intro', '1');
                    localStorage.setItem('bofur_learniverse_intro_seen', '1');
                }"""
            )
            for filename, hash_route, action in SCREENS:
                page.goto(f"{BASE_URL}/{hash_route}", wait_until="networkidle")
                wait_ready(page)
                if action:
                    run_action(page, action)
                target = out_dir / filename
                page.screenshot(path=str(target), full_page=False, animations="disabled")
                print(f"CAPTURED {profile}/{filename}")
            context.close()
        browser.close()


if __name__ == "__main__":
    main()
