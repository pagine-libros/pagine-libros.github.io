"""Calcula el nivel de dificultad (1 fácil, 2 medio, 3 difícil) de cada libro descargado.

Mide tres cosas del texto: largo de las oraciones, largo de las palabras y cuántas
palabras poco comunes usa (comparando con todo el resto de libros). Los libros más
fáciles (30 %) quedan en 1 y los más difíciles (30 %) en 3.
También guarda cuántos minutos toma leer cada libro (para las listas «Clásicos cortos»).
Uso: python scripts/build_levels.py [idioma]  → data/niveles_<idioma>.json y data/largo_<idioma>.json
"""
import collections, gzip, html, json, os, re, statistics, sys, urllib.request

LANG = sys.argv[1] if len(sys.argv) > 1 else "it"
BOOKS = "books"
TAG = re.compile(r"<[^>]+>")
WORD = re.compile(r"[^\W\d_]+", re.U)
SENT = re.compile(r"[.!?;:]+")
SAMPLE = 120_000  # caracteres por libro, suficiente para medir
# Palabras más usadas del idioma actual (lista de frecuencias de subtítulos, FrequencyWords de hermitdave).
FREQ_URL = "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/{lang}/{lang}_50k.txt"
COMMON = 5000
CHARS_PER_MIN = 1000  # ritmo de lectura tranquilo en un idioma que se está aprendiendo


def common_words(lang):
    cache = os.path.join(os.environ.get("TMPDIR", "/tmp"), f"freq_{lang}.txt")
    if not os.path.exists(cache):
        urllib.request.urlretrieve(FREQ_URL.format(lang=lang), cache)
    out = set()
    with open(cache, encoding="utf-8") as f:
        for line in f:
            if len(out) >= COMMON:
                break
            out.add(line.split(" ")[0].lower())
    return out


def text_of(path):
    with open(path, "rb") as f:
        raw = f.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    data = json.loads(raw)
    chs = data.get("ch", [])
    allh = " ".join(c.get("h", "") for c in chs)
    # cuánto es verso: líneas cortadas con <br> o marcadas como verso, contra el largo del texto
    lines = allh.count("<br") + allh.count('class="ln')
    poem = min(1.0, lines * 45 / max(1, len(TAG.sub("", allh))))
    # saltar el primer capítulo si es portada/prefacio corto
    body = " ".join(TAG.sub(" ", c.get("h", "")) for c in chs[1:] or chs)
    body = html.unescape(body)
    total = len(re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", allh))))
    if len(body) > SAMPLE * 2:  # tomar del medio, que es lo más representativo
        mid = len(body) // 2
        body = body[mid - SAMPLE // 2: mid + SAMPLE // 2]
    return body, poem, total


def main():
    avail = set(map(str, json.load(open(f"data/disponibles.json"))))
    cat = json.load(open(f"data/{LANG}.json"))
    books = cat if isinstance(cat, list) else cat.get("books", cat)
    ids = [str(b["id"]) for b in books if str(b["id"]) in avail]
    words_by, sents_by, poem_by, mins = {}, {}, {}, {}
    common = common_words(LANG)
    for i in ids:
        p = os.path.join(BOOKS, f"{i}.json.gz")
        if not os.path.exists(p):
            continue
        t, poem_by[i], total = text_of(p)
        mins[i] = max(1, round(total / CHARS_PER_MIN))
        w = [x.lower() for x in WORD.findall(t)]
        if len(w) < 300:
            continue
        words_by[i] = w
        sents_by[i] = max(1, len([s for s in SENT.split(t) if WORD.search(s)]))
    raw = {}
    for i, w in words_by.items():
        raw[i] = (
            len(w) / sents_by[i],                       # palabras por oración
            sum(map(len, w)) / len(w),                  # letras por palabra
            sum(1 for x in w if x not in common) / len(w),  # palabras poco comunes hoy
            poem_by[i],                                  # cuánto es verso
        )
    if not raw:
        print("sin libros"); return
    cols = list(zip(*raw.values()))
    mu = [statistics.mean(c) for c in cols]
    sd = [statistics.pstdev(c) or 1 for c in cols]
    weights = (0.25, 0.15, 0.50, 0.55)
    score = {i: sum(wt * (v - m) / s for wt, v, m, s in zip(weights, vals, mu, sd)) for i, vals in raw.items()}
    order = sorted(score, key=score.get)
    n = len(order)
    level = {}
    for k, i in enumerate(order):
        level[i] = 1 if k < n * 0.3 else 3 if k >= n * 0.7 else 2
    os.makedirs("data", exist_ok=True)
    with open(f"data/niveles_{LANG}.json", "w") as f:
        json.dump(level, f, separators=(",", ":"), sort_keys=True)
    with open(f"data/largo_{LANG}.json", "w") as f:
        json.dump(mins, f, separators=(",", ":"), sort_keys=True)
    print(n, "libros:", collections.Counter(level.values()))


if __name__ == "__main__":
    main()
