"""Scan ~/Downloads/llvd course folders and build courses.json for the UI."""
import json
import os
import re
import subprocess
import unicodedata

ROOT = os.path.expanduser("~/Downloads/llvd")

COURSES = [
    {
        "folder": "italian-for-absolute-beginners",
        "title": "Italian for Absolute Beginners",
        "short": "Absolute Beginners",
        "level": "A1",
        "desc": "Saudações, apresentações, números e as primeiras estruturas da língua italiana.",
    },
    {
        "folder": "italian-part-1-basic-elements-and-simple-conversations",
        "title": "Italian, Part 1: Basic Elements and Simple Conversations",
        "short": "Parte 1 · Elementos básicos",
        "level": "A1–A2",
        "desc": "Substantivos, artigos, adjetivos e os verbos em -are, -ere e -ire, região a região.",
    },
    {
        "folder": "italian-part-2-possessives-prepositions-and-pronouns",
        "title": "Italian, Part 2: Possessives, Prepositions and Pronouns",
        "short": "Parte 2 · Possessivos e pronomes",
        "level": "A2",
        "desc": "Possessivos, preposições, verbos modais, imperativo e objetos diretos e indiretos.",
    },
    {
        "folder": "italian-part-3-building-more-complex-sentences",
        "title": "Italian, Part 3: Building More Complex Sentences",
        "short": "Parte 3 · Frases complexas",
        "level": "B1",
        "desc": "Nomes irregulares, verbos reflexivos e recíprocos, pronomes ci e ne, passato prossimo.",
    },
    {
        "folder": "italian-part-4-using-and-expanding-your-skills",
        "title": "Italian, Part 4: Using and Expanding Your Skills",
        "short": "Parte 4 · Aprofundar",
        "level": "B1–B2",
        "desc": "Passato prossimo com essere, imperfeito, voz impessoal, futuro, comparativos e superlativos.",
    },
]

# region name as it appears in the lesson title -> (canonical, display PT)
REGIONS = {
    "sicily": ("Sicily", "Sicília"),
    "lombardy": ("Lombardy", "Lombardia"),
    "lazio": ("Lazio", "Lázio"),
    "aosta": ("Aosta Valley", "Vale de Aosta"),
    "trentino-alto adige": ("Trentino-Alto Adige", "Trentino-Alto Ádige"),
    "puglia": ("Puglia", "Apúlia"),
    "abruzzo": ("Abruzzo", "Abruzzo"),
    "molise": ("Molise", "Molise"),
    "liguria": ("Liguria", "Ligúria"),
    "campania": ("Campania", "Campânia"),
    "emilia-romagna": ("Emilia-Romagna", "Emília-Romanha"),
    "friuli": ("Friuli-Venezia Giulia", "Friuli-Venezia Giulia"),
    "basilicata": ("Basilicata", "Basilicata"),
    "marches": ("The Marches", "Marcas"),
    "veneto": ("Veneto", "Vêneto"),
    "piedmont": ("Piedmont", "Piemonte"),
    "sardinia": ("Sardinia", "Sardenha"),
    "umbria": ("Umbria", "Úmbria"),
    "tuscany": ("Tuscany", "Toscana"),
    "calabria": ("Calabria", "Calábria"),
}

TS_RE = re.compile(
    r"(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})"
)


def ts_to_sec(h, m, s, ms):
    ms = ms.ljust(3, "0")[:3]
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000


def parse_srt(path):
    lines = []
    with open(path, encoding="utf-8-sig", errors="replace") as fh:
        raw = fh.read().replace("\r\n", "\n")
    for block in re.split(r"\n\s*\n", raw):
        parts = block.strip().split("\n")
        if len(parts) < 2:
            continue
        m = TS_RE.search(block)
        if not m:
            continue
        g = m.groups()
        start = ts_to_sec(*g[0:4])
        end = ts_to_sec(*g[4:8])
        idx = parts.index([p for p in parts if TS_RE.search(p)][0])
        text = " ".join(p.strip() for p in parts[idx + 1 :]).strip()
        if not text:
            continue
        lines.append({"start": round(start, 3), "end": round(end, 3), "text": text})
    return lines


def probe_duration(path):
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "quiet", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", path],
            capture_output=True, text=True, timeout=60,
        )
        return int(float(out.stdout.strip()))
    except Exception:
        return 0


def detect_region(title):
    low = title.lower()
    for key, (canon, disp) in REGIONS.items():
        if key in low:
            return canon, disp
    return None, None


def clean_lesson_title(name):
    return re.sub(r"^\d+\s+", "", name).strip()


courses_out = []
for order, meta in enumerate(COURSES):
    cdir = os.path.join(ROOT, meta["folder"])
    lessons = []
    for dirpath, _dirnames, filenames in os.walk(cdir):
        for fn in sorted(filenames):
            if not fn.endswith(".mp4"):
                continue
            stem = fn[:-4]
            m = re.match(r"(\d+)\s+(.*)", stem)
            index = int(m.group(1)) if m else 0
            title = clean_lesson_title(stem)
            base = os.path.join(dirpath, stem)
            srt = base + ".srt"
            transcript = parse_srt(srt) if os.path.exists(srt) else []
            duration = probe_duration(os.path.join(dirpath, fn))
            if not duration and transcript:
                duration = int(transcript[-1]["end"])
            region, region_pt = detect_region(title)
            rel_video = os.path.relpath(os.path.join(dirpath, fn), ROOT)
            lessons.append({
                "id": f"{meta['folder']}--{index:02d}",
                "index": index,
                "title": title,
                "region": region,
                "regionPt": region_pt,
                "durationSec": duration,
                "video": "/videos/" + rel_video,
                "hasTranscript": bool(transcript),
                "transcript": transcript,
            })
    lessons.sort(key=lambda l: (l["index"], l["title"]))
    courses_out.append({
        "id": meta["folder"],
        "title": meta["title"],
        "short": meta["short"],
        "level": meta["level"],
        "desc": meta["desc"],
        "lessons": lessons,
    })

os.makedirs(os.path.join(ROOT, "ui", "src", "data"), exist_ok=True)
out = os.path.join(ROOT, "ui", "src", "data", "courses.json")
with open(out, "w", encoding="utf-8") as fh:
    json.dump({"courses": courses_out}, fh, ensure_ascii=False)

total = sum(len(c["lessons"]) for c in courses_out)
print(f"OK {total} lessons -> {out} ({os.path.getsize(out)//1024} KB)")
for c in courses_out:
    regions = {l["region"] for l in c["lessons"] if l["region"]}
    print(f"  {c['title']}: {len(c['lessons'])} lições, {len(regions)} regiões")
