"""Descarga el texto de cada libro del catálogo y lo guarda listo para el lector.

Por cada libro baja la versión HTML de Project Gutenberg, quita los avisos
legales y el formato que no hace falta, la parte en capítulos y la guarda
comprimida en books/<id>.json.gz. El navegador la descomprime al abrir el libro.

Solo baja los libros que todavía no están, así que después de la primera vez
cada corrida es corta. Lo corre GitHub Actions; no hace falta tocarlo a mano.
"""
import gzip, html, json, os, re, sys, time, urllib.request
from html.parser import HTMLParser

LANGS = ["it", "es", "en"]
# Tope de libros con texto para leer en la app por idioma (el catálogo viene ordenado por descargas).
PER_LANG = {"en": 1200}
SRC = "https://www.gutenberg.org/cache/epub/{id}/pg{id}-images.html"
BASE = "https://www.gutenberg.org/cache/epub/{id}/"
UA = {"User-Agent": "pagine-books/1.0 (+https://pagine-libros.github.io)"}
MAX_PER_RUN = int(os.environ.get("MAX_BOOKS", "2000"))
MAX_MINUTES = float(os.environ.get("MAX_MINUTES", "300"))

KEEP = {"p", "br", "em", "i", "b", "strong", "blockquote", "img", "hr", "ul", "ol", "li",
        "table", "tr", "td", "th", "sup", "sub", "small", "pre", "div", "span"}
HEAD = {"h1", "h2", "h3", "h4", "h5", "h6"}
DROP = {"script", "style", "head", "title", "noscript"}
VOID = {"br", "img", "hr"}


def cls_for(tag, classes):
    c = " ".join(classes).lower()
    if tag in ("div", "span", "p"):
        if re.search(r"poem|stanza|verse|poetry", c):
            return "poem"
        if re.search(r"\bi\d+\b", c) and tag == "span":
            return "ln"
    if "center" in c or "figcenter" in c or "caption" in c:
        return "c"
    if "right" in c:
        return "r"
    return ""


class Cleaner(HTMLParser):
    """Convierte el HTML de Gutenberg en una lista de bloques limpios."""

    def __init__(self, bid):
        super().__init__(convert_charrefs=True)
        self.bid = bid
        self.out = []          # trozos de HTML limpio
        self.skip = 0          # profundidad dentro de algo que se descarta
        self.stack = []        # (tag, kept, skipping)
        self.heads = []        # (posición en out, nivel, texto)
        self.cur_head = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get("class") or "").split()
        ident = a.get("id") or ""
        skipping = (tag in DROP or ident in ("pg-header", "pg-footer")
                    or "pg-boilerplate" in classes or "pagenum" in classes
                    or (tag == "span" and "pageno" in " ".join(classes)))
        if tag in VOID:
            if self.skip or skipping:
                return
            if tag == "img" and a.get("src"):
                src = a["src"]
                if not re.match(r"https?://", src):
                    src = BASE.format(id=self.bid) + src.lstrip("./")
                self.out.append(f'<img src="{html.escape(src)}" alt="{html.escape(a.get("alt") or "")}" loading="lazy">')
            elif tag != "img":
                self.out.append(f"<{tag}>")
                if tag == "br" and self.cur_head is not None:
                    self.cur_head[2] += " "
            return
        if skipping:
            self.skip += 1
            self.stack.append((tag, False, True))
            return
        if self.skip:
            self.stack.append((tag, False, False))
            return
        if tag in HEAD:
            lvl = int(tag[1])
            self.cur_head = [len(self.out), lvl, ""]
            self.out.append(f"<h{min(lvl + 1, 4)}>")
            self.stack.append((tag, True, False))
            return
        if tag in KEEP:
            c = cls_for(tag, classes)
            if tag in ("div", "span") and not c:
                self.stack.append((tag, False, False))
                return
            self.out.append(f'<{tag} class="{c}">' if c else f"<{tag}>")
            self.stack.append((tag, True, False))
            return
        self.stack.append((tag, False, False))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        # cerrar hasta encontrar la etiqueta (el HTML de Gutenberg a veces viene mal cerrado)
        idx = next((i for i in range(len(self.stack) - 1, -1, -1) if self.stack[i][0] == tag), None)
        if idx is None:
            return
        while len(self.stack) > idx:
            t, kept, skipping = self.stack.pop()
            if skipping:
                self.skip -= 1
            elif kept:
                if t in HEAD:
                    self.out.append(f"</h{min(int(t[1]) + 1, 4)}>")
                    if self.cur_head:
                        self.heads.append(tuple(self.cur_head))
                        self.cur_head = None
                else:
                    self.out.append(f"</{t}>")

    def handle_data(self, data):
        if self.skip:
            return
        if self.cur_head is not None:
            self.cur_head[2] += data
        self.out.append(html.escape(data, quote=False))


def chapters(c):
    """Parte el libro en capítulos usando el nivel de título más útil."""
    heads = [h for h in c.heads if h[2].strip()]
    counts = {}
    for _, lvl, _ in heads:
        counts[lvl] = counts.get(lvl, 0) + 1
    usable = [lvl for lvl, n in counts.items() if 2 <= n <= 400]
    if usable:
        level = max(usable, key=lambda l: (counts[l], -l))
        cuts = [(pos, re.sub(r"\s+", " ", txt).strip()) for pos, lvl, txt in heads if lvl <= level]
    else:
        cuts = []
    parts = []
    start, title = 0, ""
    for pos, txt in cuts:
        if pos > start:
            parts.append((title, "".join(c.out[start:pos])))
        start, title = pos, txt
    parts.append((title, "".join(c.out[start:])))
    out = []
    for t, h in parts:
        h = re.sub(r"(<p>\s*</p>|<p class=\"\w+\">\s*</p>)", "", h)
        h = re.sub(r"\n\s*\n+", "\n", h).strip()
        if len(re.sub(r"<[^>]+>", "", h).strip()) < 2 and "<img" not in h:
            continue
        # capítulos enormes se parten en trozos de ~60 000 caracteres por párrafos
        if len(h) > 90000:
            chunk, size, n = [], 0, 1
            for piece in re.split(r"(?<=</p>)", h):
                chunk.append(piece)
                size += len(piece)
                if size > 60000:
                    out.append({"t": f"{t} ({n})" if t else f"Parte {len(out) + 1}", "h": "".join(chunk)})
                    chunk, size, n = [], 0, n + 1
            if chunk:
                out.append({"t": f"{t} ({n})" if t and n > 1 else (t or f"Parte {len(out) + 1}"), "h": "".join(chunk)})
        else:
            out.append({"t": t[:120], "h": h})
    # Unir capítulos muy cortos (portadas, dedicatorias) con el siguiente
    merged = []
    for ch in out:
        if merged and len(merged[-1]["h"]) < 400:
            merged[-1] = {"t": merged[-1]["t"] or ch["t"], "h": merged[-1]["h"] + ch["h"]}
        else:
            merged.append(ch)
    return merged


def build(bid):
    req = urllib.request.Request(SRC.format(id=bid), headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        raw = r.read().decode("utf-8", "replace")
    c = Cleaner(bid)
    c.feed(raw)
    c.close()
    chs = chapters(c)
    if not chs:
        raise ValueError("sin texto")
    return {"id": bid, "ch": chs}


def main():
    os.makedirs("books", exist_ok=True)
    t0 = time.time()
    done = failed = 0
    for lang in LANGS:
        if not os.path.exists(f"data/{lang}.json"):
            continue
        books = json.load(open(f"data/{lang}.json", encoding="utf-8"))["books"][:PER_LANG.get(lang)]
        fails_path = "books/_fallas.json"
        fails = json.load(open(fails_path)) if os.path.exists(fails_path) else {}
        for b in books:
            bid = b["id"]
            path = f"books/{bid}.json.gz"
            if os.path.exists(path) or fails.get(str(bid), 0) >= 3:
                continue
            if done >= MAX_PER_RUN or (time.time() - t0) / 60 > MAX_MINUTES:
                print("Límite de esta corrida alcanzado; sigue en la próxima.")
                break
            try:
                data = build(bid)
                with gzip.open(path, "wt", encoding="utf-8", compresslevel=9) as fh:
                    json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
                done += 1
                if done % 50 == 0:
                    print(f"  {done} libros listos ({time.time() - t0:.0f} s)")
            except Exception as e:  # noqa: BLE001
                failed += 1
                fails[str(bid)] = fails.get(str(bid), 0) + 1
                print(f"  {bid}: {e}", file=sys.stderr)
            time.sleep(0.6)
        with open(fails_path, "w") as fh:
            json.dump(fails, fh)
    have = sorted(int(f.split(".")[0]) for f in os.listdir("books") if f.endswith(".json.gz"))
    with open("data/disponibles.json", "w") as fh:
        json.dump(have, fh, separators=(",", ":"))
    print(f"Listo: {done} nuevos, {failed} con error, {len(have)} en total.")


if __name__ == "__main__":
    if len(sys.argv) > 1:  # prueba local: python build_books.py archivo.html id
        c = Cleaner(int(sys.argv[2]))
        c.feed(open(sys.argv[1], encoding="utf-8").read())
        chs = chapters(c)
        print(len(chs), "capítulos")
        for ch in chs[:5]:
            print("-", ch["t"], len(ch["h"]), ch["h"][:200].replace("\n", " "))
    else:
        main()
