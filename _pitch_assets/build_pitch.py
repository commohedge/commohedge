# -*- coding: utf-8 -*-
"""CommoHedge — Pitch deck Forvis Mazars XFactory (7e promotion)."""

from __future__ import annotations

import os
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import nsmap, qn
from pptx.util import Emu, Inches, Pt
from lxml import etree

ROOT = os.path.dirname(os.path.abspath(__file__))
ASSETS = ROOT
OUT = os.path.join(
    os.path.expanduser("~"),
    "Downloads",
    "CommoHedge_Pitch_Deck_XFactory_v3.pptx",
)
OUT_PROJECT = os.path.join(
    os.path.dirname(ROOT),
    "CommoHedge_Pitch_Deck_XFactory_v3.pptx",
)

W, H = 13.333, 7.5

BG = "0B1220"
BG2 = "10192B"
CARD = "141E30"
CARD2 = "18243A"
LINE = "2A3850"
LIME = "AEF833"
LIME_DK = "8BC91A"
WHITE = "F5F8FC"
MUTED = "A8B4C8"
SOFT = "D5DDEA"
NAVY = "070E1D"
RED = "FF6B6B"
AMBER = "F5C542"


def C(hex_color: str) -> RGBColor:
    h = hex_color.lstrip("#")
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def set_run(run, text, size, color, bold=False, font="Segoe UI", italic=False):
    run.text = text
    run.font.size = Pt(size)
    run.font.color.rgb = C(color)
    run.font.bold = bold
    run.font.italic = italic
    run.font.name = font
    rPr = run._r.get_or_add_rPr()
    ea = rPr.find(qn("a:ea"))
    if ea is None:
        ea = etree.SubElement(rPr, qn("a:ea"))
    ea.set("typeface", font)
    latin = rPr.find(qn("a:latin"))
    if latin is None:
        latin = etree.SubElement(rPr, qn("a:latin"))
    latin.set("typeface", font)


def add_text(slide, text, x, y, w, h, size=14, color=WHITE, bold=False,
             align=PP_ALIGN.LEFT, font="Segoe UI", italic=False, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.auto_size = None
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.0)
    tf.margin_bottom = Inches(0.0)
    try:
        tf._txBody.bodyPr.set("anchor", {MSO_ANCHOR.TOP: "t", MSO_ANCHOR.MIDDLE: "ctr", MSO_ANCHOR.BOTTOM: "b"}[anchor])
    except Exception:
        pass
    p = tf.paragraphs[0]
    p.alignment = align
    p.space_before = Pt(0)
    p.space_after = Pt(0)
    run = p.add_run()
    set_run(run, text, size, color, bold, font, italic)
    return box


def add_para(tf, text, size, color, bold=False, align=PP_ALIGN.LEFT, space_before=0, space_after=0, italic=False):
    if tf.paragraphs[0].text == "" and len(tf.paragraphs) == 1 and not tf.paragraphs[0].runs:
        p = tf.paragraphs[0]
    else:
        p = tf.add_paragraph()
    p.alignment = align
    p.space_before = Pt(space_before)
    p.space_after = Pt(space_after)
    run = p.add_run()
    set_run(run, text, size, color, bold, italic=italic)
    return p


def rect(slide, x, y, w, h, fill, line=None, radius=None):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h),
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = C(fill)
    if line:
        shape.line.color.rgb = C(line)
        shape.line.width = Pt(1)
    else:
        shape.line.fill.background()
    if radius is not None:
        # tighten default rounding
        try:
            shape.adjustments[0] = radius
        except Exception:
            pass
    return shape


def bg(slide, color=BG):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = C(color)


def footer(slide, num, total=12):
    rect(slide, 0, 7.22, W, 0.28, NAVY)
    add_text(slide, "COMMOHEDGE  ·  CANDIDATURE FORVIS MAZARS XFACTORY  ·  7e PROMOTION",
             0.45, 7.24, 9.4, 0.22, size=10, color=MUTED, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    add_text(slide, f"{num:02d}  /  {total:02d}",
             10.6, 7.24, 2.25, 0.22, size=10, color=LIME, bold=True,
             align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)


def kicker(slide, text, x=0.5, y=0.26):
    add_text(slide, text.upper(), x, y, 12.3, 0.26, size=11, color=LIME, bold=True)


def title(slide, text, x=0.5, y=0.50, w=12.3, h=0.52, size=28):
    add_text(slide, text, x, y, w, h, size=size, color=WHITE, bold=True)


def subtitle(slide, text, x=0.5, y=1.04, w=12.3, h=0.40, size=14):
    add_text(slide, text, x, y, w, h, size=size, color=MUTED)


def pic_fit(slide, path, x, y, max_w, max_h):
    im = Image.open(path)
    ar = im.width / im.height
    w, h = max_w, max_w / ar
    if h > max_h:
        h = max_h
        w = max_h * ar
    # center in the box
    ox = x + (max_w - w) / 2
    oy = y + (max_h - h) / 2
    return slide.shapes.add_picture(path, Inches(ox), Inches(oy), Inches(w), Inches(h)), w, h


def new_slide(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    bg(slide)
    return slide


def build():
    prs = Presentation()
    prs.slide_width = Inches(W)
    prs.slide_height = Inches(H)
    prs.core_properties.title = "CommoHedge — Pitch Deck XFactory"
    prs.core_properties.author = "CommoHedge"
    prs.core_properties.subject = "Candidature Forvis Mazars XFactory — 7e promotion"

    logo = os.path.join(ASSETS, "logo-white.png")
    pricers = os.path.join(ASSETS, "frame-pricers.png")
    exposures = os.path.join(ASSETS, "frame-exposures.png")
    strategy = os.path.join(ASSETS, "frame-strategy.png")
    hedging = os.path.join(ASSETS, "frame-hedging.png")
    futures = os.path.join(ASSETS, "frame-futures.png")
    vol = os.path.join(ASSETS, "frame-vol.png")
    landing = os.path.join(ASSETS, "landing-clean.png")

    # =====================================================================
    # SLIDE 1 — Présentation et vision
    # =====================================================================
    s = new_slide(prs)
    rect(s, 0, 0, 0.12, H, LIME)
    s.shapes.add_picture(logo, Inches(0.5), Inches(0.38), Inches(0.42), Inches(0.42))
    add_text(s, "COMMOHEDGE", 1.02, 0.42, 4.2, 0.34, size=18, color=WHITE, bold=True, anchor=MSO_ANCHOR.MIDDLE)

    add_text(s, "PITCH DECK  ·  FORVIS MAZARS XFACTORY", 0.5, 1.15, 7.2, 0.28, size=12, color=LIME, bold=True)
    add_text(s, "Le Bloomberg des PME\npour le risque commodity & FX", 0.5, 1.50, 7.3, 1.55, size=30, color=WHITE, bold=True)
    add_text(
        s,
        "CommoHedge combine un terminal déjà en ligne, du conseil en risk management et une mise en relation avec banques et salles de marché — pour que les PME et ETI accèdent enfin à la data, au pricing et à la couverture.",
        0.5, 3.20, 7.15, 1.15, size=15, color=SOFT,
    )

    # vision chips
    chips = [
        ("VISION", "Démocratiser la data et\nle risk management pour\nles PME, pas seulement\nles majors."),
        ("OFFRE", "Terminal SaaS + conseil\nrisk + mise en relation\navec banques et salles."),
        ("STADE", "Produit en ligne.\nConseil et intermédiation\nen structuration\ncommerciale."),
    ]
    for i, (k, v) in enumerate(chips):
        x = 0.5 + i * 2.45
        rect(s, x, 4.50, 2.32, 1.95, CARD, LINE, radius=0.08)
        add_text(s, k, x + 0.14, 4.62, 2.04, 0.28, size=11, color=LIME, bold=True)
        add_text(s, v, x + 0.14, 4.94, 2.04, 1.35, size=12, color=SOFT)

    add_text(s, "www.commohedge.com   ·   contact@commohedge.com   ·   Décembre 2026",
             0.5, 6.60, 7.3, 0.28, size=12, color=MUTED)

    rect(s, 8.00, 0.32, 4.95, 6.72, CARD, LINE, radius=0.04)
    add_text(s, "TERMINAL EN PRODUCTION", 8.16, 0.42, 4.65, 0.22, size=10, color=LIME, bold=True)
    pic_fit(s, pricers, 8.12, 0.68, 4.72, 2.95)
    add_text(s, "Pricer commodity  ·  prime, Greeks, payoff", 8.16, 3.64, 4.65, 0.20, size=10, color=MUTED)
    pic_fit(s, hedging, 8.12, 3.88, 4.72, 2.78)
    add_text(s, "Hedge book  ·  notionnel, MTM, statut", 8.16, 6.70, 4.65, 0.22, size=10, color=MUTED)
    footer(s, 1)

    # =====================================================================
    # SLIDE 2 — Problème
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "01  /  Problème")
    title(s, "Les risques matières premières et devises\nrestent trop difficiles à piloter", h=0.95, size=28)
    subtitle(s, "Quand les prix bougent plus vite que les budgets, les marges, les coûts d’approvisionnement et la visibilité financière se dégradent.", y=1.48, h=0.40)

    problems = [
        ("01", "MARGES EXPOSÉES",
         "Énergie, métaux, agriculture et FX déplacent le coût de revient. Un écart de quelques pourcents peut effacer une marge industrielle ou agroalimentaire."),
        ("02", "OUTILS DISPERSÉS",
         "Courbes, positions, valorisations et scénarios vivent dans Excel, des mails brokers et parfois un terminal trop cher. Les chiffres divergent avant le comité."),
        ("03", "QUANT HORS DE PORTÉE",
         "Pricer un collar, un Asian ou une barrière, calculer Greeks et MTM, stresser un book : cela demande des compétences et des outils que peu d’ETI internalisent."),
        ("04", "ACCÈS INÉGAL",
         "Bloomberg, CTRM et desks spécialisés restent dimensionnés pour les grands groupes. Le mid-market hedge encore trop souvent à l’aveugle, ou pas du tout."),
    ]
    for i, (n, t, d) in enumerate(problems):
        col, row = i % 2, i // 2
        x = 0.5 + col * 6.40
        y = 2.05 + row * 2.25
        rect(s, x, y, 6.15, 2.10, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.25, y + 0.22, 1.0, 0.36, size=20, color=LIME, bold=True)
        add_text(s, t, x + 1.20, y + 0.28, 4.6, 0.32, size=15, color=WHITE, bold=True)
        add_text(s, d, x + 0.25, y + 0.78, 5.65, 1.12, size=13, color=SOFT)
    footer(s, 2)

    # =====================================================================
    # SLIDE 3 — Solution et proposition de valeur
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "02  /  Solution")
    title(s, "Terminal, conseil et accès marché\nsur une même offre", h=0.95, size=28)
    subtitle(s, "Le logiciel mesure et price. Le conseil cadre la politique de risque. La mise en relation ouvre l’accès aux contreparties.", y=1.48)

    steps = [
        ("01", "EXPOSITION", "Cartographier les positions physiques et financières, par commodity, maturité et filiale."),
        ("02", "ANALYSE", "Lire spots, courbes futures, volatilité et paramètres de valorisation sur le même desk."),
        ("03", "COUVERTURE", "Pricer forwards, swaps, options et collars. Comparer les stratégies avant de booker."),
        ("04", "SUIVI", "Suivre MTM, hedge ratios, Greeks et scénarios jusqu’au pack comité."),
    ]
    for i, (n, t, d) in enumerate(steps):
        x = 0.50 + i * 3.20
        rect(s, x, 2.05, 3.05, 2.35, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.18, 2.18, 2.7, 0.32, size=14, color=LIME, bold=True)
        add_text(s, t, x + 0.18, 2.52, 2.7, 0.34, size=15, color=WHITE, bold=True)
        add_text(s, d, x + 0.18, 2.95, 2.70, 1.25, size=12, color=SOFT)

    values = [
        ("01  TERMINAL", "Pricing, expositions, hedge book, MTM et scénarios. La data et les calculs que les PME n’ont pas aujourd’hui sous Bloomberg."),
        ("02  CONSEIL RISK", "Diagnostic d’exposition, politique de couverture, lecture comité. Un accompagnement pour les directions qui n’ont pas de desk interne."),
        ("03  MISE EN RELATION", "Connecter l’entreprise avec banques, salles et contreparties capables d’exécuter la couverture — une fois le besoin cadré."),
        ("04  DATA PME", "Spots, courbes, vols et historiques lisibles, sans siège à 20–30 k$ par an. L’ambition : le Bloomberg des PME."),
    ]
    for i, (t, d) in enumerate(values):
        x = 0.50 + (i % 4) * 3.20
        y = 4.58
        rect(s, x, y, 3.05, 2.40, CARD2, LINE, radius=0.06)
        rect(s, x, y, 0.08, 2.40, LIME)
        add_text(s, t, x + 0.24, y + 0.18, 2.65, 0.55, size=13, color=WHITE, bold=True)
        add_text(s, d, x + 0.24, y + 0.78, 2.65, 1.45, size=12, color=SOFT)
    footer(s, 3)

    # =====================================================================
    # SLIDE 4 — Plateforme et captures
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "03  /  Plateforme")
    title(s, "Captures réelles du terminal en production", h=0.46, size=26)
    subtitle(s, "Pricing, expositions, strategy builder et hedge book — le produit, pas une maquette.", y=0.98, h=0.28)

    gallery = [
        (pricers, "PRICERS  ·  prime, MTM, Greeks et payoff"),
        (exposures, "EXPOSITIONS  ·  volumes, hedge ratios, maturités"),
        (strategy, "STRATEGY BUILDER  ·  fenêtre de hedge, spot, IV, modèle"),
        (hedging, "HEDGE BOOK  ·  notionnel, MTM, TTM, statut"),
    ]
    for i, (img, cap) in enumerate(gallery):
        col, row = i % 2, i // 2
        x = 0.38 + col * 6.48
        y = 1.36 + row * 2.88
        rect(s, x, y, 6.32, 2.76, CARD, LINE, radius=0.04)
        pic_fit(s, img, x + 0.08, y + 0.08, 6.16, 2.28)
        add_text(s, cap, x + 0.12, y + 2.40, 6.08, 0.28, size=11, color=LIME, bold=True)
    footer(s, 4)

    # =====================================================================
    # SLIDE 5 — Fonctionnalités
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "04  /  Fonctionnalités")
    title(s, "Pricing, hedging, MTM, stress testing", size=28)
    subtitle(s, "Quatre usages quotidiens, un même moteur de valorisation — Black-76 / Black-Scholes, barrières et Monte Carlo selon l’instrument.", y=1.05)

    feats = [
        ("PRICING", "Forwards, vanilles, barrières, Asians, swaps. Prime, forward, Greeks et payoff. Inputs marché ou Data Terminal."),
        ("HEDGING", "Strategy builder : fenêtre, volume, basis, modèle. Collars, layered hedges, export vers le hedge book."),
        ("MTM", "Valorisation mark-to-market du portefeuille, P&L latent, maturités proches, suivi IFRS 9 des instruments qualifiés."),
        ("STRESS TESTING", "Scénarios de prix, vol et basis. VaR / CVaR, hedge ratios avant/après couverture, lecture comité."),
    ]
    for i, (t, d) in enumerate(feats):
        y = 1.55 + i * 1.30
        rect(s, 0.45, y, 6.35, 1.20, CARD, LINE, radius=0.06)
        rect(s, 0.45, y, 0.10, 1.20, LIME)
        add_text(s, t, 0.75, y + 0.12, 5.85, 0.30, size=14, color=LIME, bold=True)
        add_text(s, d, 0.75, y + 0.46, 5.85, 0.64, size=13, color=SOFT)

    rect(s, 7.00, 1.55, 5.85, 2.62, CARD, LINE, radius=0.05)
    pic_fit(s, futures, 7.08, 1.62, 5.70, 2.18)
    add_text(s, "Data Terminal  ·  courbe futures Platinum", 7.12, 3.84, 5.60, 0.24, size=11, color=MUTED)

    rect(s, 7.00, 4.28, 5.85, 2.70, CARD, LINE, radius=0.05)
    pic_fit(s, vol, 7.08, 4.35, 5.70, 2.28)
    add_text(s, "Surface de volatilité implicite 3D  ·  calls", 7.12, 6.66, 5.60, 0.24, size=11, color=MUTED)
    footer(s, 5)

    # =====================================================================
    # SLIDE 6 — Marché
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "05  /  Marché cible")
    title(s, "PME et ETI exposées aux commodities\net au FX, encore sous-équipées", h=0.92, size=28)

    stats = [
        ("~ 2,1 Md$", "Marché mondial CTRM\nlogiciel en 2026", "Source : ComTech Advisory"),
        ("~ 1,3 Md$", "Plateformes de couverture\ncommodity pour corporates", "Ordre de grandeur 2025"),
        ("PME / ETI", "Cœur de cible : acheteurs,\nproducteurs, transformateurs", "Europe d’abord"),
    ]
    for i, (n, l, src) in enumerate(stats):
        x = 0.50 + i * 4.20
        rect(s, x, 1.62, 4.02, 1.55, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.20, 1.72, 3.62, 0.42, size=22, color=LIME, bold=True)
        add_text(s, l, x + 0.20, 2.16, 3.62, 0.58, size=13, color=WHITE)
        add_text(s, src, x + 0.20, 2.78, 3.62, 0.24, size=11, color=MUTED)

    icps = [
        ("INDUSTRIE & ÉNERGIE", "Acheteurs de brut, gaz, électricité, métaux. Besoin de figer un budget, de protéger une marge, de documenter la couverture."),
        ("AGROALIMENTAIRE", "Minotiers, traders agricoles, coopératives. Calendrier de récolte, basis local, collars et swaps sur grains et softs."),
        ("TRÉSORERIE & RISQUE", "DAF et trésoriers de PME/ETI. Besoin de data, de ratios et d’un MTM cohérent — sans monter un desk ni payer un terminal."),
        ("BANQUES & SALLES", "Contreparties d’exécution. CommoHedge cadre le besoin client, puis oriente vers la banque ou la salle adaptée."),
    ]
    for i, (t, d) in enumerate(icps):
        x = 0.50 + (i % 4) * 3.20
        rect(s, x, 3.38, 3.05, 2.35, CARD2, LINE, radius=0.06)
        add_text(s, t, x + 0.16, 3.52, 2.74, 0.50, size=12, color=LIME, bold=True)
        add_text(s, d, x + 0.16, 4.08, 2.74, 1.48, size=12, color=SOFT)

    rect(s, 0.50, 5.88, 12.35, 1.15, CARD, LINE, radius=0.05)
    add_text(s, "ESG  ·  IMPACT", 0.70, 6.00, 2.4, 0.26, size=11, color=LIME, bold=True)
    add_text(
        s,
        "Démocratiser data et couverture hors des majors renforce la résilience des PME industrielles et agricoles face à la volatilité énergétique — et réduit le risque opérationnel des hedges encore gérés sous Excel.",
        0.70, 6.28, 11.95, 0.62, size=13, color=SOFT,
    )
    footer(s, 6)

    # =====================================================================
    # SLIDE 7 — Concurrence
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "06  /  Concurrence")
    title(s, "Ni tableur, ni terminal généraliste,\nni CTRM logistique", h=0.90, size=28)

    headers = ["", "Excel /\nbrokers", "Bloomberg /\nLSEG", "CTRM\nenterprise", "CommoHedge"]
    rows = [
        ["Pricing dérivés commodity", "Limité", "Oui, coûteux", "Variable", "Natif"],
        ["Expositions + hedge book", "Manuel", "Peu adapté ETI", "Oui, lourd", "Natif"],
        ["MTM & scénarios comité", "Fragile", "Desk only", "Oui", "Oui"],
        ["Délai / coût de déploiement", "Immédiat", "Siège annuel", "Mois / projet", "SaaS"],
        ["Cible PME / ETI", "Par défaut", "Rarement", "Non", "Oui"],
    ]
    col_w = [3.15, 2.15, 2.25, 2.20, 2.35]
    x0, y0 = 0.50, 1.58
    # header
    x = x0
    for i, htxt in enumerate(headers):
        fill = LIME if i == 4 else CARD
        color = NAVY if i == 4 else MUTED
        rect(s, x, y0, col_w[i] - 0.06, 0.70, fill, radius=0.04)
        add_text(s, htxt, x + 0.08, y0 + 0.08, col_w[i] - 0.22, 0.56, size=11, color=color, bold=True,
                 align=PP_ALIGN.CENTER if i else PP_ALIGN.LEFT, anchor=MSO_ANCHOR.MIDDLE)
        x += col_w[i]
    for r, row in enumerate(rows):
        x = x0
        y = y0 + 0.78 + r * 0.62
        for i, cell in enumerate(row):
            fill = "1C2A22" if i == 4 else (CARD if r % 2 == 0 else CARD2)
            color = LIME if i == 4 else (WHITE if i == 0 else SOFT)
            rect(s, x, y, col_w[i] - 0.06, 0.56, fill, radius=0.03)
            add_text(s, cell, x + 0.08, y + 0.08, col_w[i] - 0.22, 0.40, size=12,
                     color=color, bold=(i == 0 or i == 4),
                     align=PP_ALIGN.CENTER if i else PP_ALIGN.LEFT, anchor=MSO_ANCHOR.MIDDLE)
            x += col_w[i]

    diffs = [
        ("Bloomberg des PME", "Data + pricing + risque, sans le coût d’un siège."),
        ("Au-delà du logiciel", "Conseil risk et mise en relation avec les contreparties."),
        ("Barrières", "Modèles quantitatifs, workflow desk, ADN marchés de l’équipe."),
    ]
    for i, (t, d) in enumerate(diffs):
        x = 0.50 + i * 4.20
        add_text(s, t.upper(), x, 6.28, 4.00, 0.24, size=11, color=LIME, bold=True)
        add_text(s, d, x, 6.52, 4.00, 0.42, size=13, color=SOFT)
    footer(s, 7)

    # =====================================================================
    # SLIDE 8 — Business model
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "07  /  Business model")
    title(s, "Quatre revenus : SaaS, data PME,\nconseil risk, intermédiation", h=0.90, size=28)
    subtitle(s, "Le terminal et la data créent la récurrence. Le conseil et la mise en relation monétisent l’accompagnement jusqu’à l’exécution.", y=1.48)

    offers = [
        ("01", "SAAS TERMINAL", "Abonnement desk / entreprise : pricing, expositions, hedge book, MTM, scénarios. Facturation annuelle, par siège ou par entité."),
        ("02", "DATA PME", "Accès packagé aux prix, courbes, vols et historiques — l’alternative accessible au siège Bloomberg pour les PME et ETI."),
        ("03", "CONSEIL RISK", "Missions de diagnostic, politique de couverture, stress comité et suivi. Honoraires de mission ou retainer mensuel."),
        ("04", "COURTAGE / INTERMÉDIATION", "Mise en relation avec banques, salles et contreparties. Rémunération à structurer (introduction / succès), dans le cadre réglementaire applicable."),
    ]
    for i, (n, t, d) in enumerate(offers):
        col, row = i % 2, i // 2
        x = 0.50 + col * 6.40
        y = 2.08 + row * 1.85
        rect(s, x, y, 6.15, 1.70, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.22, y + 0.22, 0.70, 0.32, size=16, color=LIME, bold=True)
        add_text(s, t, x + 0.95, y + 0.24, 4.90, 0.32, size=15, color=WHITE, bold=True)
        add_text(s, d, x + 0.22, y + 0.70, 5.70, 0.82, size=13, color=SOFT)

    rect(s, 0.50, 5.88, 12.35, 1.15, CARD2, LINE, radius=0.05)
    add_text(s, "LOGIQUE ÉCONOMIQUE", 0.70, 6.00, 4.0, 0.24, size=11, color=LIME, bold=True)
    add_text(
        s,
        "SaaS + data = récurrence. Conseil = entrée chez les PME peu autonomes. Intermédiation = valeur une fois la couverture décidée, avec les agréments et partenaires bancaires requis.",
        0.70, 6.28, 11.95, 0.62, size=13, color=SOFT,
    )
    footer(s, 8)

    # =====================================================================
    # SLIDE 9 — Stratégie commerciale
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "08  /  Go-to-market")
    title(s, "Entrer par la data et le conseil,\nconvertir vers le terminal et les banques", h=0.90, size=26)

    phases = [
        ("1", "ACQUISITION", "Site, contenus « alternative Bloomberg », diagnostic d’exposition. Cible : DAF et trésoriers de PME/ETI, pas seulement les desks."),
        ("2", "CONSEIL + PILOTE", "Mission courte : cartographier le risque, proposer une politique, ouvrir un essai terminal. Le client voit la data et le MTM."),
        ("3", "CONVERSION", "Abonnement SaaS / data, puis mise en relation avec banque ou salle pour exécuter. Extension filiales et retainer conseil."),
    ]
    for i, (n, t, d) in enumerate(phases):
        x = 0.50 + i * 4.20
        rect(s, x, 1.62, 4.02, 2.35, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.20, 1.76, 0.50, 0.36, size=20, color=LIME, bold=True)
        add_text(s, t, x + 0.70, 1.82, 3.05, 0.32, size=15, color=WHITE, bold=True)
        add_text(s, d, x + 0.20, 2.30, 3.62, 1.45, size=13, color=SOFT)

    geos = [
        ("ANCRAGE", "France / Europe", "Paris comme hub commercial et partenaires financiers. Premières PME/ETI industrielles, énergie et agro."),
        ("EXTENSION", "MENA & Afrique", "Mêmes douleurs d’approvisionnement, moins d’outils spécialisés. Approche partenaires locaux et corridors de négoce."),
        ("CANAUX", "Banques, salles, conseils", "Partenariats d’exécution avec banques et salles ; prescripteurs (experts-comptables, réseaux) — un levier naturel avec Mazars."),
    ]
    for i, (k, t, d) in enumerate(geos):
        x = 0.50 + i * 4.20
        rect(s, x, 4.15, 4.02, 2.80, CARD2, LINE, radius=0.06)
        add_text(s, k, x + 0.20, 4.30, 3.62, 0.24, size=11, color=LIME, bold=True)
        add_text(s, t, x + 0.20, 4.58, 3.62, 0.36, size=16, color=WHITE, bold=True)
        add_text(s, d, x + 0.20, 5.05, 3.62, 1.65, size=13, color=SOFT)
    footer(s, 9)

    # =====================================================================
    # SLIDE 10 — Équipe
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "09  /  Équipe fondatrice")
    title(s, "Quant et marchés :\ndeux fondateurs pour le terminal, le conseil et l’accès marché", h=0.90, size=26)

    team = [
        (os.path.join(ASSETS, "adnane.png"), "Adnane Moulim", "Quant & ingénierie financière",
         "Mathématiques appliquées, finance quantitative et ingénierie financière. Expérience des dérivés de matières premières, notamment chez Natixis. Porte les modèles de pricing, les Greeks, la robustesse des calculs et le conseil quantitatif auprès des PME."),
        (os.path.join(ASSETS, "hicham.png"), "Hicham Sabri", "Marchés, conseil & intermédiation",
         "Formation trading et finance de marché (ESLSCA). Expérience en banque d’investissement, notamment chez BNP Paribas CIB. Porte la lecture desk, les structures de couverture, le discours client et la mise en relation avec banques et salles."),
    ]
    for i, (photo, name, role, bio) in enumerate(team):
        x = 0.50 + i * 6.40
        rect(s, x, 1.62, 6.15, 4.55, CARD, LINE, radius=0.06)
        s.shapes.add_picture(photo, Inches(x + 0.28), Inches(1.82), Inches(1.55), Inches(1.55))
        add_text(s, name, x + 2.02, 2.10, 3.85, 0.40, size=20, color=WHITE, bold=True)
        add_text(s, role, x + 2.02, 2.52, 3.85, 0.32, size=13, color=LIME, bold=True)
        add_text(s, "Cofondateur", x + 2.02, 2.86, 3.85, 0.26, size=12, color=MUTED, bold=True)
        add_text(s, bio, x + 0.28, 3.55, 5.60, 2.35, size=14, color=SOFT)

    add_text(s, "Capacité d’exécution déjà démontrée : terminal en production, site commercial, modules pricing / expositions / hedges / market data.",
             0.50, 6.35, 12.3, 0.50, size=13, color=MUTED)
    footer(s, 10)

    # =====================================================================
    # SLIDE 11 — Roadmap
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "10  /  Roadmap")
    title(s, "À 1 an : convertir l’usage.\nÀ 5 ans : devenir le Bloomberg des PME.", h=0.92, size=28)

    rect(s, 0.50, 1.62, 6.15, 5.30, CARD, LINE, radius=0.06)
    rect(s, 0.50, 1.62, 6.15, 0.58, "1A2A18")
    add_text(s, "HORIZON 12 MOIS", 0.72, 1.74, 5.7, 0.36, size=16, color=LIME, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    y1 = [
        "Fiabiliser le moteur de pricing et les exports comité",
        "Sécuriser les licences data et les historiques",
        "Industrialiser l’essai guidé et l’onboarding desk",
        "Lancer les premières missions de conseil risk PME/ETI",
        "Signer les premiers abonnements SaaS / data",
        "Structurer partenariats banques-salles et cadre d’intermédiation",
    ]
    for i, item in enumerate(y1):
        y = 2.40 + i * 0.68
        rect(s, 0.78, y, 0.18, 0.18, LIME, radius=0.5)
        add_text(s, item, 1.12, y - 0.08, 5.25, 0.50, size=14, color=SOFT)

    rect(s, 6.85, 1.62, 6.00, 5.30, CARD, LINE, radius=0.06)
    rect(s, 6.85, 1.62, 6.00, 0.58, "1A2A18")
    add_text(s, "HORIZON 5 ANS", 7.07, 1.74, 5.55, 0.36, size=16, color=LIME, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    y5 = [
        "Devenir la référence data + risque commodity & FX des PME en Europe",
        "Réseau d’exécution : banques et salles partenaires",
        "Offre conseil industrialisée, retainer et académie client",
        "Présence MENA et Afrique via partenaires",
        "Intégrations ERP / TMS et connecteurs de marché",
        "Organisation scale-up : sales, conseil, quant, conformité",
    ]
    for i, item in enumerate(y5):
        y = 2.40 + i * 0.68
        rect(s, 7.12, y, 0.18, 0.18, LIME, radius=0.5)
        add_text(s, item, 7.46, y - 0.08, 5.15, 0.50, size=14, color=SOFT)
    footer(s, 11)

    # =====================================================================
    # SLIDE 12 — Financement
    # =====================================================================
    s = new_slide(prs)
    kicker(s, "11  /  Financement")
    title(s, "200 000 à 500 000 € pour passer\ndu produit en ligne à la traction commerciale", h=0.92, size=26)

    rect(s, 0.50, 1.62, 4.15, 3.55, CARD, LINE, radius=0.06)
    add_text(s, "LEVÉE CIBLE", 0.72, 1.80, 3.75, 0.26, size=12, color=LIME, bold=True)
    add_text(s, "200 – 500 k€", 0.72, 2.14, 3.75, 0.55, size=28, color=WHITE, bold=True)
    add_text(s, "Horizon 18–24 mois\nPré-amorçage / amorçage\nProduit déjà développé", 0.72, 2.80, 3.75, 1.05, size=14, color=SOFT)
    add_text(s, "Objectif : financer data, produit,\npremiers recrutements et go-to-market.", 0.72, 4.05, 3.75, 0.85, size=13, color=MUTED)

    uses = [
        ("35%", "Produit & data PME", "Terminal, UX, licences marché, historiques, droits d’usage."),
        ("25%", "Données & conformité", "Data, sécurité, cadre réglementaire conseil / intermédiation."),
        ("25%", "Commercial & conseil", "Missions pilotes, partenariats banques/salles, acquisition PME."),
        ("15%", "Équipe & infra", "Cloud, monitoring, premiers renforts sales / conseil."),
    ]
    for i, (p, t, d) in enumerate(uses):
        y = 1.62 + i * 0.90
        rect(s, 4.85, y, 8.00, 0.82, CARD2, LINE, radius=0.05)
        add_text(s, p, 5.05, y + 0.18, 1.15, 0.46, size=20, color=LIME, bold=True, anchor=MSO_ANCHOR.MIDDLE)
        add_text(s, t, 6.30, y + 0.10, 6.30, 0.28, size=14, color=WHITE, bold=True)
        add_text(s, d, 6.30, y + 0.42, 6.30, 0.30, size=12, color=SOFT)

    rect(s, 0.50, 5.35, 12.35, 1.65, CARD, LINE, radius=0.05)
    add_text(s, "CE QUE NOUS VENONS CHERCHER DANS LA XFACTORY", 0.72, 5.50, 11.9, 0.28, size=12, color=LIME, bold=True)
    add_text(
        s,
        "Structurer le modèle hybride SaaS + conseil + intermédiation : business model, conformité, financement et développement international. Le réseau Forvis Mazars accélère l’accès aux DAF de PME/ETI et aux partenaires bancaires. Produit en ligne : www.commohedge.com  ·  contact@commohedge.com",
        0.72, 5.86, 11.95, 0.95, size=14, color=SOFT,
    )
    footer(s, 12)

    # save
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    prs.save(OUT)
    print("Saved", OUT)
    try:
        prs.save(OUT_PROJECT)
        print("Saved", OUT_PROJECT)
    except PermissionError:
        print("Skipped locked copy", OUT_PROJECT)


if __name__ == "__main__":
    build()
