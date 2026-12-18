#!/usr/bin/env python3
"""Generate every SVG in assets/ for the Amjad26 profile README.

Run:  python3 tools/gen_assets.py
Needs fonttools (pip install fonttools) and Inter Display Black for the
wordmark; everything else is hand-written SVG with SMIL animation.
"""
import math, os, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
os.makedirs(os.path.join(OUT, "icons"), exist_ok=True)
os.makedirs(os.path.join(OUT, "projects"), exist_ok=True)

# Palette: aubergine ink with amber (radar pulse) and teal (echo / body).
BG = "#17131F"
BG2 = "#1F1A2A"
LINE = "#342C46"
GRID = "#2A2338"
AMBER = "#F5B33D"
AMBER_D = "#D98A0B"
TEAL = "#2DD4BF"
TEAL_D = "#0F9E8C"
ROSE = "#F472B6"
TEXT = "#F4EFE7"
MUTED = "#B3A9C6"
FONT = "'Segoe UI',Inter,'Helvetica Neue',Arial,sans-serif"
MONO = "'JetBrains Mono',Consolas,'DejaVu Sans Mono',monospace"


def svg(w, h, body, label, extra_defs=""):
    lab = label.replace("&", "&amp;")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="0 0 {w} {h}" role="img" aria-label="{lab}"><title>{lab}</title>'
            f'<defs>{extra_defs}</defs>{body}</svg>\n')


def save(name, content):
    p = os.path.join(OUT, name)
    with open(p, "w", encoding="utf-8") as f:
        f.write(content)
    print("wrote", name, len(content))


def arc(cx, cy, r, a0, a1):
    """SVG arc path from angle a0 to a1 (degrees, 0 = right, clockwise)."""
    x0 = cx + r * math.cos(math.radians(a0)); y0 = cy + r * math.sin(math.radians(a0))
    x1 = cx + r * math.cos(math.radians(a1)); y1 = cy + r * math.sin(math.radians(a1))
    return f"M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}"


def t(x, y, s, size=14, fill=TEXT, weight=400, anchor="start", family=FONT, extra=""):
    s = s.replace("&", "&amp;").replace("<", "&lt;")
    return (f'<text x="{x}" y="{y}" fill="{fill}" font-family="{family}" font-size="{size}" '
            f'font-weight="{weight}" text-anchor="{anchor}" {extra}>{s}</text>')


def panel(w, h, rx=14):
    return f'<rect x=".5" y=".5" width="{w-1}" height="{h-1}" rx="{rx}" fill="{BG}" stroke="{LINE}"/>'


# ---------------------------------------------------------------- hero (four research areas feeding one model)
def hero():
    W, H = 960, 400
    CW, CH = 236, 158
    cards = [  # x, y, title, sub, accent
        (22, 22, "CONTACTLESS SENSING", "UWB radar and video", AMBER),
        (22, 220, "BIOMEDICAL AI", "gait, breathing, imaging", ROSE),
        (702, 22, "IOT AND EMBEDDED", "sensor networks, edge devices", TEAL),
        (702, 220, "CYBERSECURITY", "industrial IoT malware", AMBER),
    ]
    labels = ["activity: waving", "gait: normal", "rail track: fault found", "malware: blocked"]
    CYC, SLOT = 8, 2
    defs = (f'<pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse">'
            f'<circle cx="2" cy="2" r="1.1" fill="{GRID}"/></pattern>'
            f'<radialGradient id="glow" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#2B1F3D"/>'
            f'<stop offset="1" stop-color="{BG}"/></radialGradient>'
            f'<linearGradient id="core" x1="0" x2="1"><stop offset="0" stop-color="{TEAL}"/><stop offset="1" stop-color="{AMBER}"/></linearGradient>')
    b = [f'<rect width="{W}" height="{H}" rx="18" fill="url(#glow)"/>',
         f'<rect width="{W}" height="{H}" rx="18" fill="url(#g)"/>',
         f'<rect x=".5" y=".5" width="{W-1}" height="{H-1}" rx="18" fill="none" stroke="{LINE}"/>']

    def slot_vals(on0, on1):
        return f'values="0;0;1;1;0;0" keyTimes="0;{on0-0.01:.3f};{on0+0.01:.3f};{on1-0.01:.3f};{on1+0.01:.3f};1"'

    # core box with a small network
    bx0, by0, bx1, by1 = 372, 104, 588, 272
    b.append(f'<rect x="{bx0}" y="{by0}" width="{bx1-bx0}" height="{by1-by0}" rx="16" fill="{BG2}" stroke="{LINE}"/>')
    b.append(t(480, by0 + 24, "one machine learning core", 12, MUTED, 600, "middle", MONO))
    layers = [(420, [146, 178, 210, 242]), (480, [162, 194, 226]), (540, [178, 210])]
    for (x0, ys0), (x1, ys1) in zip(layers, layers[1:]):
        for ya in ys0:
            for yb in ys1:
                b.append(f'<line x1="{x0}" y1="{ya}" x2="{x1}" y2="{yb}" stroke="url(#core)" stroke-width="1.2" opacity=".25">'
                         f'<animate attributeName="opacity" values=".2;.85;.2" dur="{SLOT}s" begin="1.5s" repeatCount="indefinite"/></line>')
    for li, (x, ys) in enumerate(layers):
        for y in ys:
            col = [TEAL, MUTED, AMBER][li]
            b.append(f'<circle cx="{x}" cy="{y}" r="7" fill="{BG}" stroke="{col}" stroke-width="2"/>')
    # output pill under the core
    b.append(f'<rect x="364" y="292" width="232" height="38" rx="19" fill="{BG2}" stroke="{LINE}"/>')
    for i, lab in enumerate(labels):
        col = cards[i][4]
        base = "1" if i == 0 else "0"
        b.append(t(480, 316, lab, 14, col, 600, "middle", MONO,
                   f'opacity="{base}"><animate attributeName="opacity" {slot_vals(.2, .45)} dur="{CYC}s" begin="{i*SLOT}s" repeatCount="indefinite"/'))
    # connectors and travelling data dots
    ends = [((CW + 22, 101), (bx0, 150)), ((CW + 22, 299), (bx0, 226)),
            ((702, 101), (bx1, 150)), ((702, 299), (bx1, 226))]
    for i, ((sx, sy), (ex, ey)) in enumerate(ends):
        mx = (sx + ex) / 2
        d = f"M{sx} {sy} C{mx} {sy} {mx} {ey} {ex} {ey}"
        col = cards[i][4]
        b.append(f'<path d="{d}" fill="none" stroke="{LINE}" stroke-width="2" stroke-dasharray="4 6"/>')
        b.append(f'<circle r="5" fill="{col}" opacity="0"><animateMotion path="{d}" keyPoints="0;1;1" keyTimes="0;.2;1" calcMode="linear" dur="{CYC}s" begin="{i*SLOT}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="opacity" {slot_vals(.0 + .011, .2)} dur="{CYC}s" begin="{i*SLOT}s" repeatCount="indefinite"/></circle>')
    # cards
    for i, (x, y, title, sub, col) in enumerate(cards):
        g = [f'<g transform="translate({x} {y})">',
             f'<rect x=".5" y=".5" width="{CW-1}" height="{CH-1}" rx="14" fill="{BG}" stroke="{LINE}"/>',
             f'<rect x=".5" y=".5" width="{CW-1}" height="{CH-1}" rx="14" fill="none" stroke="{col}" stroke-width="1.5" opacity="0">'
             f'<animate attributeName="opacity" {slot_vals(.2, .45)} dur="{CYC}s" begin="{i*SLOT}s" repeatCount="indefinite"/></rect>',
             t(16, 26, title, 11, col, 700, family=MONO, extra='letter-spacing="1"'),
             t(16, 44, sub, 12, MUTED, 400)]
        g.append([art_sensing, art_bio, art_iot, art_security][i]())
        g.append('</g>')
        b += g
    return svg(W, H, "".join(b), "Four research areas, contactless sensing, biomedical AI, IoT and cybersecurity, each send data into one machine learning core that labels what it sees", defs)


def art_sensing():
    o = [f'<rect x="20" y="78" width="18" height="44" rx="5" fill="none" stroke="{AMBER}" stroke-width="2"/>']
    for k in range(3):
        o.append(f'<circle cx="29" cy="{90 + k*11}" r="2.5" fill="{AMBER}"/>')
    for i in range(3):
        o.append(f'<path d="{arc(42, 100, 10, -35, 35)}" fill="none" stroke="{AMBER}" stroke-width="2.5" stroke-linecap="round">'
                 f'<animate attributeName="d" dur="2.4s" begin="{i*0.8}s" repeatCount="indefinite" values="{arc(42, 100, 10, -35, 35)};{arc(42, 100, 110, -35, 35)}"/>'
                 f'<animate attributeName="opacity" dur="2.4s" begin="{i*0.8}s" repeatCount="indefinite" values="0;1;.8;0" keyTimes="0;.1;.7;1"/></path>')
    fx = 186
    o.append(f'<g stroke="{TEAL}" stroke-width="2.5" stroke-linecap="round" fill="none">'
             f'<circle cx="{fx}" cy="70" r="8"/><path d="M{fx} 78 V112 M{fx} 112 L{fx-10} 140 M{fx} 112 L{fx+10} 140 M{fx} 88 L{fx-14} 104"/>'
             f'<path d="M{fx} 88 L{fx+16} 74"><animateTransform attributeName="transform" type="rotate" values="0 {fx} 88;-28 {fx} 88;0 {fx} 88" dur="1.2s" repeatCount="indefinite"/></path></g>')
    return "".join(o)


def art_bio():
    pts = []
    for xx in range(0, 121, 3):
        yv = 100 + 16 * math.sin(xx / 9.5) * (0.6 + 0.4 * math.cos(xx / 40))
        pts.append(f"{16 + xx} {yv:.1f}")
    d = "M" + " L".join(pts)
    o = [f'<path d="{d}" fill="none" stroke="{GRID}" stroke-width="2"/>',
         f'<path d="{d}" fill="none" stroke="{ROSE}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="260" stroke-dashoffset="0">'
         f'<animate attributeName="stroke-dashoffset" values="260;0;0" keyTimes="0;.75;1" dur="3s" repeatCount="indefinite"/></path>',
         t(16, 140, "breathing", 11, MUTED, 400, family=MONO)]
    # pressure insole with sensors lighting heel to toe
    fx = 190
    o.append(f'<path d="M{fx-14} 136 C{fx-22} 120 {fx-20} 96 {fx-18} 80 C{fx-16} 62 {fx+16} 60 {fx+18} 78 C{fx+20} 98 {fx+16} 122 {fx+12} 136 C{fx+6} 146 {fx-8} 146 {fx-14} 136 Z" fill="none" stroke="{TEAL}" stroke-width="2"/>')
    for k, (sx, sy) in enumerate([(fx - 2, 132), (fx - 6, 104), (fx + 8, 100), (fx + 2, 76)]):
        o.append(f'<circle cx="{sx}" cy="{sy}" r="5" fill="{ROSE}" opacity=".25">'
                 f'<animate attributeName="opacity" values=".25;1;.25" dur="1.6s" begin="{k*0.3}s" repeatCount="indefinite"/></circle>')
    return "".join(o)


def art_iot():
    cx, cy = 118, 102
    o = []
    nodes = [(36, 70), (36, 134), (200, 70), (200, 134)]
    for k, (nx, ny) in enumerate(nodes):
        o.append(f'<line x1="{nx}" y1="{ny}" x2="{cx}" y2="{cy}" stroke="{LINE}" stroke-width="2"/>')
        o.append(f'<rect x="-3.5" y="-3.5" width="7" height="7" fill="{TEAL}" transform="translate({nx} {ny})">'
                 f'<animateTransform attributeName="transform" type="translate" values="{nx} {ny};{cx} {cy}" dur="1.8s" begin="{k*0.45}s" repeatCount="indefinite"/></rect>')
        o.append(f'<circle cx="{nx}" cy="{ny}" r="9" fill="{BG}" stroke="{TEAL}" stroke-width="2"/>'
                 f'<circle cx="{nx}" cy="{ny}" r="3" fill="{AMBER}"><animate attributeName="opacity" values="1;.2;1" dur="1.8s" begin="{k*0.45}s" repeatCount="indefinite"/></circle>')
    pins = "".join(f'<path d="M{cx-12+j*8} {cy-20} v-6 M{cx-12+j*8} {cy+20} v6 M{cx-20} {cy-12+j*8} h-6 M{cx+20} {cy-12+j*8} h6"/>' for j in range(4))
    o.append(f'<g stroke="{MUTED}" stroke-width="2">{pins}</g>')
    o.append(f'<rect x="{cx-20}" y="{cy-20}" width="40" height="40" rx="6" fill="{BG2}" stroke="{TEAL}" stroke-width="2"/>')
    o.append(t(cx, cy + 4, "MCU", 11, TEAL, 700, "middle", MONO))
    return "".join(o)


def art_security():
    sx = 172
    o = [f'<line x1="16" y1="104" x2="226" y2="104" stroke="{GRID}" stroke-width="2"/>']
    # safe packets pass the shield
    for k in range(2):
        o.append(f'<rect x="-6" y="-6" width="12" height="12" rx="3" fill="{TEAL}" opacity="0" transform="translate(20 104)">'
                 f'<animateTransform attributeName="transform" type="translate" values="20 104;226 104" dur="3s" begin="{k*1.5}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur="3s" begin="{k*1.5}s" repeatCount="indefinite"/></rect>')
    # malicious packet stops at the shield
    o.append(f'<rect x="-6" y="-6" width="12" height="12" rx="3" fill="{ROSE}" opacity="0" transform="translate(20 104)">'
             f'<animateTransform attributeName="transform" type="translate" values="20 104;{sx-26} 104;{sx-26} 104" keyTimes="0;.55;1" dur="3s" begin=".75s" repeatCount="indefinite"/>'
             f'<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.1;.6;.75;1" dur="3s" begin=".75s" repeatCount="indefinite"/></rect>')
    o.append(f'<path d="M{sx} 74 L{sx+22} 82 V102 C{sx+22} 118 {sx+11} 128 {sx} 134 C{sx-11} 128 {sx-22} 118 {sx-22} 102 V82 Z" fill="{BG2}" stroke="{AMBER}" stroke-width="2.5"/>')
    o.append(f'<path d="M{sx-9} 104 L{sx-2} 111 L{sx+10} 96" fill="none" stroke="{AMBER}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(t(16, 140, "blocked", 11, ROSE, 600, family=MONO,
               extra=f'opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.5;.55;.8;1" dur="3s" begin=".75s" repeatCount="indefinite"/'))
    return "".join(o)


# ---------------------------------------------------------------- wordmark (text as paths)
def wordmark(text="MUHAMMAD AMJAD RAZA"):
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    font_path = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
    f = TTFont(font_path)
    gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm
    hmtx = f["hmtx"]
    size = 76; scale = size / upm; track = 0.06 * upm
    x = 0; paths = []
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (scale, 0, 0, -scale, x * scale, 0))
        gs[g].draw(tp)
        d = pen.getCommands()
        if d:
            paths.append(d)
        x += hmtx[g][0] + track
    target = 900.0
    scale = scale * target / ((x - track) * scale)
    paths = []; x = 0
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (scale, 0, 0, -scale, x * scale, 0)))
        if pen.getCommands():
            paths.append(pen.getCommands())
        x += hmtx[g][0] + track
    width = (x - track) * scale
    W, H = 960, 110
    ox = (W - width) / 2; oy = 84
    defs = (f'<linearGradient id="wm" x1="0" x2="1"><stop offset="0" stop-color="{AMBER_D}"/>'
            f'<stop offset=".5" stop-color="#C2410C"/><stop offset="1" stop-color="{TEAL_D}"/></linearGradient>'
            f'<linearGradient id="sweep" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>'
            f'<stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
            f'<clipPath id="txt"><path transform="translate({ox:.1f} {oy})" d="{" ".join(paths)}"/></clipPath>')
    body = (f'<path transform="translate({ox:.1f} {oy})" fill="url(#wm)" d="{" ".join(paths)}"/>'
            f'<g clip-path="url(#txt)"><rect x="-160" y="0" width="120" height="{H}" fill="url(#sweep)">'
            f'<animate attributeName="x" values="-160;{W+40};{W+40}" keyTimes="0;.55;1" dur="6s" repeatCount="indefinite"/></rect></g>'
            f'<rect x="{ox:.0f}" y="98" width="{width:.0f}" height="3" rx="1.5" fill="url(#wm)" opacity=".5"/>')
    return svg(W, H, body, text.title(), defs)


# ---------------------------------------------------------------- buttons
def button(name, label, icon, w=196):
    body = (f'<rect x=".5" y=".5" width="{w-1}" height="46" rx="23" fill="{BG}" stroke="{LINE}"/>'
            f'<g transform="translate(18 11)">{icon}</g>' + t(54, 29, label, 15, TEXT, 600))
    save(name, svg(w, 47, body, label))


IC_LABS = (f'<g fill="none" stroke="{AMBER}" stroke-width="1.8">' +
           "".join(f'<rect x="{(i%3)*9}" y="{(i//3)*9}" width="7" height="7" rx="1.5"/>' for i in range(9)) + '</g>'
           f'<rect x="9" y="9" width="7" height="7" rx="1.5" fill="{AMBER}"><animate attributeName="opacity" values="1;.2;1" dur="2s" repeatCount="indefinite"/></rect>')
IC_SITE = (f'<g fill="none" stroke="{TEAL}" stroke-width="1.8" stroke-linecap="round"><circle cx="5" cy="20" r="2.5" fill="{TEAL}"/>'
           f'<path d="{arc(5,20,9,-60,0)}"/><path d="{arc(5,20,16,-60,0)}"><animate attributeName="opacity" values="1;.3;1" dur="1.8s" repeatCount="indefinite"/></path>'
           f'<path d="{arc(5,20,23,-60,0)}"><animate attributeName="opacity" values=".3;1;.3" dur="1.8s" repeatCount="indefinite"/></path></g>')
IC_MAIL = (f'<g fill="none" stroke="{AMBER}" stroke-width="1.8" stroke-linejoin="round"><rect x="0" y="3" width="25" height="18" rx="3"/>'
           f'<path d="M1 5 L12.5 14 L24 5"/></g>')
IC_GH = (f'<g fill="none" stroke="{TEAL}" stroke-width="1.8" stroke-linecap="round"><circle cx="5" cy="4" r="3"/><circle cx="5" cy="21" r="3"/>'
         f'<circle cx="20" cy="9" r="3"/><path d="M5 7 V18 M20 12 C20 17 9 14 6 18"/></g>')
IC_IN = (f'<rect x="0" y="0" width="24" height="24" rx="5" fill="none" stroke="{TEAL}" stroke-width="1.8"/>'
         + t(5, 18, "in", 14, TEAL, 700))


# ---------------------------------------------------------------- divider: an echo trace with a travelling blip
def divider():
    W = 960
    pts = []
    for xx in range(0, W + 1, 4):
        d = abs(xx - 480) / 480
        yv = math.sin(xx / 9) * 5 * math.exp(-((xx - 480) / 120) ** 2) + math.sin(xx / 4.5) * 1.2 * (1 - d)
        pts.append(f"{xx} {14 + yv:.1f}")
    path = "M" + " L".join(pts)
    body = (f'<path d="{path}" fill="none" stroke="#8C7FA6" stroke-width="1.4" opacity=".7"/>'
            f'<path d="{path}" fill="none" stroke="{AMBER}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="70 {W*2}">'
            f'<animate attributeName="stroke-dashoffset" values="70;-{W+20}" dur="6s" repeatCount="indefinite"/></path>')
    return svg(W, 28, body, "divider")


# ---------------------------------------------------------------- featured labs card
SUBJ = ["SEC", "OOP", "PF", "DSA", "DBS", "DBA", "OS", "ASM", "SNA", "CN", "WEB", "AI", "ADB", "MAD", "HCI", "DLD", "ICT", "PHY", "DCN", "CC", "CG", "DS"]


def labs_card():
    W, H = 960, 230
    b = [panel(W, H, 16),
         t(40, 54, "FEATURED · FREE", 13, AMBER, 700, extra='letter-spacing="2"'),
         t(40, 98, "Interactive Lab Manuals", 36, TEXT, 700),
         t(40, 132, "25 subjects · 420 labs, free for every student.", 16, MUTED),
         t(40, 156, "Live editors, simulators, quizzes and concept cards on every lab.", 16, MUTED),
         f'<rect x="40" y="178" width="196" height="30" rx="15" fill="none" stroke="{TEAL_D}"/>',
         t(138, 198, "amjad26.github.io", 14, TEAL, 600, "middle", MONO)]
    gx, gy, cw, ch, gap = 590, 34, 40, 44, 6
    for i, s in enumerate(SUBJ):
        c, r = i % 7, i // 7
        x, y = gx + c * (cw + gap), gy + r * (ch + gap)
        delay = (c + r * 2) * 0.25
        b.append(f'<rect x="{x}" y="{y}" width="{cw}" height="{ch}" rx="8" fill="{BG2}" stroke="{LINE}">'
                 f'<animate attributeName="stroke" values="{LINE};{AMBER};{LINE}" dur="4s" begin="{delay:.2f}s" repeatCount="indefinite"/></rect>')
        b.append(t(x + cw / 2, y + 27, s, 12, TEXT, 700, "middle", MONO))
    b.append(t(gx + 3.5 * (cw + gap) - gap / 2, 205, "one tile per subject", 12, MUTED, 400, "middle"))
    return svg(W, H, "".join(b), "Interactive Lab Manuals: 25 subjects and 420 labs at amjad26.github.io")


def lab_card(name, title, sub, art, label):
    W, H = 240, 190
    body = (panel(W, H, 14) + f'<rect x="12" y="12" width="216" height="108" rx="10" fill="{BG2}"/>' + art
            + t(18, 150, title, 15, TEXT, 700) + t(18, 172, sub, 12, MUTED))
    save(name, svg(W, H, body, label))


def art_sec():
    a = []
    for i, (p, c) in enumerate(zip("HEY", "KHB")):
        x = 40 + i * 30
        a.append(f'<rect x="{x}" y="30" width="24" height="26" rx="5" fill="none" stroke="{MUTED}"/>' + t(x + 12, 49, p, 14, TEXT, 700, "middle", MONO))
        a.append(f'<rect x="{x}" y="76" width="24" height="26" rx="5" fill="none" stroke="{AMBER}"/>'
                 f'<text x="{x+12}" y="95" fill="{AMBER}" font-family="{MONO}" font-size="14" font-weight="700" text-anchor="middle" opacity="0">{c}'
                 f'<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;{.2+i*.12:.2f};{.28+i*.12:.2f};.9;1" dur="4s" repeatCount="indefinite"/></text>')
        a.append(f'<path d="M{x+12} 58 V72" stroke="{MUTED}" stroke-width="1.5"/>')
    a.append(f'<circle cx="185" cy="66" r="26" fill="none" stroke="{TEAL}" stroke-width="2"/>'
             f'<g><animateTransform attributeName="transform" type="rotate" values="0 185 66;-41 185 66;-41 185 66;0 185 66" keyTimes="0;.3;.85;1" dur="4s" repeatCount="indefinite"/>'
             + "".join(f'<circle cx="{185+20*math.cos(math.radians(k*45-90)):.1f}" cy="{66+20*math.sin(math.radians(k*45-90)):.1f}" r="2.5" fill="{TEAL}"/>' for k in range(8))
             + '</g>' + t(185, 71, "+3", 13, AMBER, 700, "middle", MONO))
    return "".join(a)


def art_dsa():
    nodes = {45: (120, 32), 25: (80, 62), 65: (160, 62), 15: (58, 96), 30: (102, 96), 75: (182, 96)}
    edges = [(45, 25), (45, 65), (25, 15), (25, 30), (65, 75)]
    a = [f'<line x1="{nodes[u][0]}" y1="{nodes[u][1]}" x2="{nodes[v][0]}" y2="{nodes[v][1]}" stroke="{LINE}" stroke-width="2"/>' for u, v in edges]
    path = [45, 25, 30]
    for k, (x, y) in nodes.items():
        if k in path:
            i = path.index(k)
            anim = (f'<animate attributeName="stroke" values="{MUTED};{MUTED};{AMBER};{AMBER};{MUTED}" '
                    f'keyTimes="0;{.1+i*.2:.2f};{.15+i*.2:.2f};.9;1" dur="4s" repeatCount="indefinite"/>')
        else:
            anim = ""
        a.append(f'<circle cx="{x}" cy="{y}" r="13" fill="{BG}" stroke="{MUTED}" stroke-width="2">{anim}</circle>' + t(x, y + 4, str(k), 11, TEXT, 700, "middle", MONO))
    a.append(t(200, 32, "find 30", 10, TEAL, 600, "middle", MONO))
    return "".join(a)


def art_cn():
    pos = [("PC0", 34, 66), ("R1", 96, 40), ("R2", 150, 92), ("PC1", 208, 66)]
    a = []
    for (n1, x1, y1), (n2, x2, y2) in zip(pos, pos[1:]):
        a.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{LINE}" stroke-width="2"/>')
    for n, x, y in pos:
        if n.startswith("R"):
            a.append(f'<circle cx="{x}" cy="{y}" r="15" fill="{BG}" stroke="{TEAL}" stroke-width="2"/>'
                     f'<path d="M{x-7} {y} H{x+7} M{x} {y-7} V{y+7}" stroke="{TEAL}" stroke-width="2"/>')
        else:
            a.append(f'<rect x="{x-14}" y="{y-11}" width="28" height="20" rx="3" fill="{BG}" stroke="{MUTED}" stroke-width="2"/>'
                     f'<rect x="{x-6}" y="{y+10}" width="12" height="3" fill="{MUTED}"/>')
        a.append(t(x, y + 30 if y < 90 else y - 22, n, 10, MUTED, 600, "middle", MONO))
    x0, y0 = pos[0][1], pos[0][2]
    rel = " L".join(f"{x-x0},{y-y0}" for _, x, y in pos)
    a.append(f'<circle cx="{x0}" cy="{y0}" r="5" fill="{AMBER}"><animateMotion dur="3s" repeatCount="indefinite" path="M{rel}"/></circle>')
    return "".join(a)


def art_ai():
    N = {"S": (36, 66), "A": (90, 36), "B": (90, 96), "C": (148, 36), "D": (148, 96), "G": (204, 66)}
    E = [("S", "A"), ("S", "B"), ("A", "C"), ("B", "D"), ("C", "G"), ("D", "G"), ("A", "D")]
    order = ["S", "A", "B", "C", "D", "G"]
    a = [f'<line x1="{N[u][0]}" y1="{N[u][1]}" x2="{N[v][0]}" y2="{N[v][1]}" stroke="{LINE}" stroke-width="2"/>' for u, v in E]
    for k, (x, y) in N.items():
        i = order.index(k)
        col = AMBER if k == "G" else TEAL
        a.append(f'<circle cx="{x}" cy="{y}" r="13" fill="{BG}" stroke="{MUTED}" stroke-width="2">'
                 f'<animate attributeName="fill" values="{BG};{BG};{col};{col};{BG}" keyTimes="0;{.08+i*.12:.2f};{.12+i*.12:.2f};.92;1" dur="4s" repeatCount="indefinite"/></circle>'
                 + t(x, y + 4, k, 12, TEXT, 700, "middle", MONO))
    return "".join(a)


# ---------------------------------------------------------------- stats strip
def stats():
    W, H = 960, 112
    items = [("24", "journal articles"), ("7", "in Q1 journals"), ("13", "countries of co-authors"), ("420", "interactive labs built")]
    b = []
    for i, (n, l) in enumerate(items):
        x = i * 242
        col = AMBER if i % 2 == 0 else TEAL
        b.append(f'<rect x="{x+.5}" y=".5" width="233" height="{H-1}" rx="14" fill="{BG}" stroke="{LINE}"/>'
                 + t(x + 117, 58, n, 40, col, 800, "middle") + t(x + 117, 86, l, 14, MUTED, 500, "middle"))
    return svg(W, H, "".join(b), "24 journal articles, 7 in Q1 journals, co-authors in 13 countries, 420 interactive labs built")


# ---------------------------------------------------------------- research icons (48x48)
def icon(name, inner, label):
    body = f'<rect x=".5" y=".5" width="47" height="47" rx="12" fill="{BG}" stroke="{LINE}"/>' + inner
    save("icons/" + name, svg(48, 48, body, label))


def icons():
    icon("sensing.svg", f'<circle cx="31" cy="15" r="4" fill="none" stroke="{TEAL}" stroke-width="2"/>'
         f'<path d="M31 19 V31 M31 31 L26 40 M31 31 L36 40 M25 24 H37" stroke="{TEAL}" stroke-width="2" stroke-linecap="round" fill="none"/>'
         f'<g fill="none" stroke="{AMBER}" stroke-width="2" stroke-linecap="round"><path d="{arc(9,26,6,-50,50)}"/><path d="{arc(9,26,11,-50,50)}"/></g>',
         "Contactless sensing of people")
    icon("medical.svg", f'<path d="M20 10 H28 V20 H38 V28 H28 V38 H20 V28 H10 V20 H20 Z" fill="none" stroke="{TEAL}" stroke-width="2" stroke-linejoin="round"/>'
         f'<path d="M8 30 H17 L20 24 L24 34 L27 30 H40" fill="none" stroke="{AMBER}" stroke-width="2" stroke-linejoin="round"/>',
         "Medical AI and rehabilitation")
    icon("security.svg", f'<path d="M24 8 L37 13 V23 C37 31 31 37 24 40 C17 37 11 31 11 23 V13 Z" fill="none" stroke="{TEAL}" stroke-width="2" stroke-linejoin="round"/>'
         f'<rect x="18" y="23" width="12" height="9" rx="2" fill="{AMBER}"/><path d="M20 23 V20 A4 4 0 0 1 28 20 V23" fill="none" stroke="{AMBER}" stroke-width="2"/>',
         "Cybersecurity")
    icon("iot.svg", f'<rect x="15" y="15" width="18" height="18" rx="3" fill="none" stroke="{TEAL}" stroke-width="2"/>'
         f'<rect x="20" y="20" width="8" height="8" rx="1" fill="{AMBER}"/>'
         + "".join(f'<path d="M{19+k*5} 9 V15 M{19+k*5} 33 V39 M9 {19+k*5} H15 M33 {19+k*5} H39" stroke="{MUTED}" stroke-width="2"/>' for k in range(3)),
         "IoT and embedded systems")
    icon("signals.svg", f'<path d="M8 28 C12 18 15 18 18 28 S24 38 28 28 S34 18 38 24" fill="none" stroke="{TEAL}" stroke-width="2"/>'
         f'<path d="M10 38 L22 32 L30 34 L40 14" fill="none" stroke="{AMBER}" stroke-width="2" stroke-dasharray="3 3"/>'
         f'<circle cx="40" cy="14" r="2.5" fill="{AMBER}"/>', "Signals and forecasting")
    icon("biomech.svg", f'<circle cx="18" cy="11" r="3.5" fill="{AMBER}"/>'
         f'<path d="M18 15 L20 26 L14 36 M20 26 L27 34 M18 18 L26 15 L34 9" fill="none" stroke="{TEAL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
         f'<circle cx="38" cy="32" r="3" fill="none" stroke="{AMBER}" stroke-width="2"/>', "Sports biomechanics")


# ---------------------------------------------------------------- project illustrations (460x210)
def proj(name, inner, label):
    W, H = 460, 210
    body = panel(W, H, 14) + inner
    save("projects/" + name, svg(W, H, body, label))


def projects():
    # 1. UWB radar activity recognition at home
    a = [f'<rect x="30" y="70" width="22" height="60" rx="5" fill="{BG2}" stroke="{AMBER}" stroke-width="2"/>']
    for i in range(3):
        a.append(f'<path d="{arc(52,100,30,-30,30)}" fill="none" stroke="{AMBER}" stroke-width="2"><animate attributeName="d" values="{arc(52,100,30,-30,30)};{arc(52,100,170,-30,30)}" dur="2.7s" begin="{i*.9}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="opacity" values="1;0" dur="2.7s" begin="{i*.9}s" repeatCount="indefinite"/></path>')
    # chair + seated person
    a.append(f'<path d="M190 150 V110 M190 130 H226 V150" stroke="{MUTED}" stroke-width="3" fill="none" stroke-linecap="round"/>'
             f'<circle cx="205" cy="70" r="11" fill="none" stroke="{TEAL}" stroke-width="2.5"/>'
             f'<path d="M205 81 L203 112 L226 114 L228 150 M204 92 L222 100" stroke="{TEAL}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    a.append(f'<g><animateTransform attributeName="transform" type="rotate" values="0 222 100;-25 222 100;0 222 100" dur="1.8s" repeatCount="indefinite"/>'
             f'<path d="M222 100 L238 88" stroke="{AMBER}" stroke-width="2.5" stroke-linecap="round"/></g>')
    for i, h in enumerate([30, 52, 22, 74, 40, 28, 58, 34, 20]):
        x = 290 + i * 16
        a.append(f'<rect x="{x}" y="{150-h}" width="10" height="{h}" rx="2" fill="{AMBER if i==3 else TEAL_D}" opacity="{1 if i==3 else .7}"/>')
    a.append(t(290, 172, "9 activities, 30 people", 12, MUTED, 500, family=MONO))
    proj("uwb-har.svg", "".join(a), "Illustration: a radar beside a seated person, with bars for nine activity classes")
    # 2. driver drowsiness from radar breathing
    a = [f'<circle cx="120" cy="105" r="52" fill="none" stroke="{MUTED}" stroke-width="6"/>'
         f'<circle cx="120" cy="105" r="10" fill="{MUTED}"/><path d="M70 105 H110 M130 105 H170 M120 115 V155" stroke="{MUTED}" stroke-width="5"/>']
    pts = " L".join(f"{200+x} {100+(math.sin(x/12)*18 if x<120 else math.sin(120/12+(x-120)/26)*12):.1f}" for x in range(0, 230, 3))
    a.append(f'<path d="M{pts}" fill="none" stroke="{TEAL}" stroke-width="2.5"/>')
    a.append(f'<rect x="320" y="60" width="2" height="80" fill="{AMBER}"><animate attributeName="x" values="200;428;200" dur="5s" repeatCount="indefinite"/></rect>')
    a.append(t(200, 170, "alert", 12, TEAL, 600, family=MONO) + t(330, 170, "drowsy", 12, AMBER, 700, family=MONO))
    proj("drowsiness.svg", "".join(a), "Illustration: a steering wheel beside a breathing signal that slows from alert to drowsy")
    # 3. cervical images -> features -> classifier
    a = []
    import random
    rnd = random.Random(7)
    a.append(f'<rect x="28" y="40" width="130" height="130" rx="10" fill="{BG2}" stroke="{LINE}"/>')
    for _ in range(14):
        x, y, r = rnd.uniform(45, 140), rnd.uniform(57, 153), rnd.uniform(6, 13)
        a.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="none" stroke="{ROSE}" stroke-width="1.6" opacity=".8"/>'
                 f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r/3:.1f}" fill="{ROSE}" opacity=".7"/>')
    a.append(f'<rect x="28" y="96" width="130" height="2" fill="{TEAL}" opacity=".8"><animate attributeName="y" values="42;166;42" dur="4s" repeatCount="indefinite"/></rect>')
    for i in range(8):
        a.append(f'<rect x="196" y="{44+i*16}" width="26" height="12" rx="2" fill="{TEAL_D}" opacity="{.35+.08*i:.2f}"/>')
    a.append(f'<path d="M164 105 H190 M228 105 H262" stroke="{MUTED}" stroke-width="2" stroke-dasharray="3 4"/>')
    for i, (lab, w) in enumerate([("class 1", 34), ("class 2", 92), ("class 3", 22)]):
        y = 68 + i * 34
        a.append(t(272, y + 12, lab, 12, TEXT, 500, family=MONO) + f'<rect x="346" y="{y}" width="{w}" height="14" rx="7" fill="{AMBER if w>50 else LINE}"/>')
    proj("cervical.svg", "".join(a), "Illustration: cell image scanned into a feature vector, then sorted by a classifier")
    # 4. IIoT malware: three feature views fused with attention
    a = [f'<path d="M30 160 V100 L60 84 V100 L90 84 V100 L120 84 V160 Z" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-linejoin="round"/>'
         f'<rect x="96" y="60" width="12" height="28" fill="none" stroke="{MUTED}" stroke-width="2.5"/>']
    views = [("tags", 56), ("ratios", 105), ("binary", 154)]
    for lab, y in views:
        a.append(f'<path d="M128 125 C160 125 160 {y} 190 {y}" fill="none" stroke="{TEAL_D}" stroke-width="2"/>'
                 f'<rect x="190" y="{y-14}" width="78" height="28" rx="7" fill="{BG2}" stroke="{TEAL}"/>' + t(229, y + 5, lab, 12, TEXT, 600, "middle", MONO)
                 + f'<path d="M268 {y} C298 {y} 298 105 326 105" fill="none" stroke="{AMBER_D}" stroke-width="2"/>')
    a.append(f'<circle cx="346" cy="105" r="22" fill="none" stroke="{AMBER}" stroke-width="2.5"><animate attributeName="r" values="20;24;20" dur="2s" repeatCount="indefinite"/></circle>'
             + t(346, 110, "fuse", 12, AMBER, 700, "middle", MONO)
             + f'<path d="M370 105 H404" stroke="{AMBER}" stroke-width="2"/>'
             + f'<path d="M408 92 L428 92 L432 105 L428 118 L408 118 Z" fill="{AMBER}" opacity=".85"/>')
    proj("iiot-malware.svg", "".join(a), "Illustration: three views of a malware sample fused by attention into one family label")


# ---------------------------------------------------------------- toolkit
def toolkit():
    rows = [("RESEARCH", ["Python", "Deep learning", "Ensemble models", "Transformers", "CNN-LSTM", "XGBoost", "GAN augmentation", "PoseNet"]),
            ("SIGNALS & HARDWARE", ["UWB radar", "Signal processing", "Force-sensing resistors", "Arduino", "ESP32", "Raspberry Pi"]),
            ("TEACHING STACK", ["C++", "Java", "SQL Server", "Oracle", "MongoDB", "Linux & Bash", "Packet Tracer", "8086 assembly", "React", "Flutter"])]
    W = 960
    b = []
    y = 20
    for label, items in rows:
        b.append(t(24, y + 22, label, 12, AMBER if label != "TEACHING STACK" else TEAL, 700, extra='letter-spacing="1.5"'))
        x = 200
        for it in items:
            w = 18 + len(it) * 7.6
            if x + w > W - 20:
                x = 200; y += 40
            b.append(f'<rect x="{x}" y="{y}" width="{w:.0f}" height="32" rx="16" fill="{BG2}" stroke="{LINE}"/>' + t(x + w / 2, y + 21, it, 13, TEXT, 500, "middle"))
            x += w + 10
        y += 52
    H = y + 8
    return svg(W, H, panel(W, H, 16) + "".join(b), "Toolkit: Python, deep learning, ensembles, UWB radar, signal processing, Arduino, ESP32, Raspberry Pi; teaching in C++, Java, SQL, Linux, Packet Tracer, assembly, React and Flutter")


def medal():
    body = (f'<path d="M18 4 L28 26 M38 4 L28 26" stroke="{TEAL}" stroke-width="5" stroke-linecap="round"/>'
            f'<circle cx="28" cy="36" r="15" fill="{BG}" stroke="{AMBER}" stroke-width="3"/>'
            f'<path d="M28 28 L30.5 33.5 L36 34 L32 38 L33 43.5 L28 40.8 L23 43.5 L24 38 L20 34 L25.5 33.5 Z" fill="{AMBER}"/>')
    return svg(56, 56, body, "medal")


def certificate():
    body = (f'<rect x="4" y="8" width="48" height="34" rx="4" fill="{BG}" stroke="{TEAL}" stroke-width="2.5"/>'
            f'<path d="M12 18 H40 M12 25 H32" stroke="{MUTED}" stroke-width="2.5" stroke-linecap="round"/>'
            f'<circle cx="40" cy="38" r="7" fill="{AMBER}"/><path d="M36 44 L35 52 L40 49 L45 52 L44 44" fill="{AMBER}"/>')
    return svg(56, 56, body, "certificate")


if __name__ == "__main__":
    save("hero.svg", hero())
    save("wordmark.svg", wordmark())
    button("btn-labs.svg", "Lab Manuals", IC_LABS)
    button("btn-research.svg", "Research", IC_SITE, 172)
    button("btn-email.svg", "Email", IC_MAIL, 136)
    button("btn-linkedin.svg", "LinkedIn", IC_IN, 160)
    button("btn-github.svg", "GitHub", IC_GH, 148)
    save("divider.svg", divider())
    save("labs-card.svg", labs_card())
    lab_card("lab-security.svg", "Information Security", "14 labs · Python", art_sec(), "Information Security labs: ciphers step by step")
    lab_card("lab-dsa.svg", "Data Structures", "16 labs · Java, C++, Python", art_dsa(), "Data Structures and Algorithms labs: a binary search tree search")
    lab_card("lab-networks.svg", "Computer Networks", "14 labs · Packet Tracer", art_cn(), "Computer Networks labs: a packet crossing two routers")
    lab_card("lab-ai.svg", "Artificial Intelligence", "16 labs · search to RAG", art_ai(), "Artificial Intelligence labs: a search from S to G")
    save("stats.svg", stats())
    icons()
    projects()
    save("toolkit.svg", toolkit())
    save("medal.svg", medal())
    save("certificate.svg", certificate())
