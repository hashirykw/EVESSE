"""Renders the three social-share (Open Graph) images from og-v1/2/3.html.
Run from the repo root while `python3 -m http.server 8811` serves it:  python3 build/og/render.py
Each image is 1200 x 630; its centre 600 x 600 is a complete card, so the square thumbnails
(WhatsApp Web / desktop, iMessage on Mac) and the wide cards (phones, X, LinkedIn, Facebook) both read well."""
import asyncio, os
from playwright.async_api import async_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1200, 'height': 630}, device_scale_factor=2)
        for v in ('1', '2', '3'):
            await pg.goto('http://localhost:8811/build/og/og-v%s.html' % v, wait_until='networkidle')
            await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(500)
            raw = os.path.join(ROOT, 'build/og/.og-v%s@2x.png' % v)
            await pg.screenshot(path=raw)
            im = Image.open(raw).convert('RGB').resize((1200, 630), Image.LANCZOS)
            out = os.path.join(ROOT, 'assets/og/og-v%s.jpg' % v)
            im.save(out, 'JPEG', quality=88, optimize=True, progressive=True)
            os.remove(raw)
            print(out, os.path.getsize(out) // 1024, 'KB')
        await b.close()
asyncio.run(main())
