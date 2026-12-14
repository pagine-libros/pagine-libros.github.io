"""Arma el catálogo de la app desde Project Gutenberg.

Descarga pg_catalog.csv (lista oficial de todos los libros) y la página de
"más descargados" por idioma, y escribe data/<idioma>.json.
Lo corre GitHub Actions cada semana; no hace falta tocarlo a mano.
"""
import csv, html, io, json, os, re, sys, time, urllib.request

LANGS = ["it"]  # agregar "es", "en" cuando se activen en la app
CSV_URL = "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv"
TOP_URL = "https://www.gutenberg.org/ebooks/search/?query=l.{lang}&sort_order=downloads&start_index={start}"
UA = {"User-Agent": "pagine-catalog/1.0 (+https://pagine-libros.github.io)"}


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:  # noqa: BLE001
            print(f"  intento {i + 1} falló: {url} ({e})", file=sys.stderr)
            time.sleep(5 * (i + 1))
    raise SystemExit(f"No se pudo descargar {url}")


def split(v):
    return [x.strip() for x in (v or "").split(";") if x.strip()]


def author(raw):
    raw = re.sub(r"\s*\[[^\]]*\]\s*$", "", raw).strip()          # quita [Translator], [Editor]...
    raw = re.sub(r",\s*(-?\d{1,4}\??|\d{1,4}\??-\d{0,4}\??|BCE?.*|active.*|\d+th cent.*)\s*$", "", raw).strip()
    parts = [p.strip() for p in raw.split(",")]
    name = f"{parts[1]} {parts[0]}" if len(parts) >= 2 and parts[1] else parts[0]
    return re.sub(r"\s+", " ", name)


def years(raw):
    m = re.search(r"(\d{1,4}\??)-(\d{1,4}\??)", raw)
    return f"{m.group(1)}–{m.group(2)}" if m else ""


def top_downloads(lang, pages=12):
    """Devuelve {id: descargas} de los libros más descargados del idioma."""
    out = {}
    for p in range(pages):
        page = get(TOP_URL.format(lang=lang, start=1 + 25 * p))
        found = re.findall(r'href="/ebooks/(\d+)".*?<span class="extra">([\d,]+) downloads</span>', page, re.S)
        if not found:
            break
        for i, d in found:
            out.setdefault(int(i), int(d.replace(",", "")))
        time.sleep(1)
    return out


def main():
    os.makedirs("data", exist_ok=True)
    rows = list(csv.DictReader(io.StringIO(get(CSV_URL))))
    print(f"{len(rows)} filas en el catálogo")
    for lang in LANGS:
        try:
            dl = top_downloads(lang)
        except SystemExit as e:
            print(f"  sin ranking de descargas: {e}", file=sys.stderr)
            dl = {}
        books = []
        for r in rows:
            if r.get("Type") != "Text" or lang not in split(r.get("Language", "").replace(",", ";")):
                continue
            bid = int(r["Text#"])
            raw_authors = [a for a in split(r.get("Authors")) if not re.search(r"\[(Translator|Illustrator|Contributor|Commentator|Annotator)\]", a)]
            title = html.unescape(re.sub(r"\s+", " ", r.get("Title", "")).strip())
            books.append({
                "id": bid,
                "t": title,
                "a": [author(a) for a in raw_authors][:3],
                "y": years(raw_authors[0]) if raw_authors else "",
                "s": [s.split(" -- ")[0] for s in split(r.get("Subjects"))][:8],
                "b": [re.sub(r"^(Browsing|Category): ", "", b) for b in split(r.get("Bookshelves"))][:6],
                "d": dl.get(bid, 0),
                "f": r.get("Issued", "")[:4],
            })
        # Más descargados primero; después los más recientes en Gutenberg
        books.sort(key=lambda b: (-b["d"], -b["id"]))
        with open(f"data/{lang}.json", "w", encoding="utf-8") as fh:
            json.dump({"lang": lang, "updated": time.strftime("%Y-%m-%d"), "books": books}, fh, ensure_ascii=False, separators=(",", ":"))
        print(f"data/{lang}.json: {len(books)} libros, {sum(1 for b in books if b['d'])} con descargas")


if __name__ == "__main__":
    main()
