# -*- coding: utf-8 -*-
"""CommoHedge — general-purpose English pitch deck."""

from __future__ import annotations

import os
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt
from lxml import etree

ROOT = os.path.dirname(os.path.abspath(__file__))
ASSETS = ROOT
OUT_DOWNLOADS = os.path.join(os.path.expanduser("~"), "Downloads", "CommoHedge_Pitch_Deck_EN.pptx")
OUT_DESKTOP = os.path.join(os.path.expanduser("~"), "Desktop", "CommoHedge_Pitch_Deck_EN.pptx")
OUT_PROJECT = os.path.join(os.path.dirname(ROOT), "CommoHedge_Pitch_Deck_EN.pptx")

W, H = 13.333, 7.5

BG = "0B1220"
CARD = "141E30"
CARD2 = "18243A"
LINE = "2A3850"
LIME = "AEF833"
WHITE = "F5F8FC"
MUTED = "A8B4C8"
SOFT = "D5DDEA"
NAVY = "070E1D"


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
    latin = rPr.find(qn("a:latin"))
    if latin is None:
        latin = etree.SubElement(rPr, qn("a:latin"))
    latin.set("typeface", font)


def add_text(slide, text, x, y, w, h, size=14, color=WHITE, bold=False,
             align=PP_ALIGN.LEFT, italic=False, anchor=MSO_ANCHOR.TOP):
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
    set_run(run, text, size, color, bold, italic=italic)
    return box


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
    add_text(slide, "COMMOHEDGE   ·   COMMODITY & FX RISK   ·   COMPANY OVERVIEW",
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
    prs.core_properties.title = "CommoHedge — Company Overview"
    prs.core_properties.author = "CommoHedge"
    prs.core_properties.subject = "General-purpose pitch deck"

    logo = os.path.join(ASSETS, "logo-white.png")
    pricers = os.path.join(ASSETS, "frame-pricers.png")
    exposures = os.path.join(ASSETS, "frame-exposures.png")
    strategy = os.path.join(ASSETS, "frame-strategy.png")
    hedging = os.path.join(ASSETS, "frame-hedging.png")
    futures = os.path.join(ASSETS, "frame-futures.png")
    vol = os.path.join(ASSETS, "frame-vol.png")

    # SLIDE 1
    s = new_slide(prs)
    rect(s, 0, 0, 0.12, H, LIME)
    s.shapes.add_picture(logo, Inches(0.5), Inches(0.38), Inches(0.42), Inches(0.42))
    add_text(s, "COMMOHEDGE", 1.02, 0.42, 4.2, 0.34, size=18, color=WHITE, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    add_text(s, "COMPANY OVERVIEW", 0.5, 1.15, 7.2, 0.28, size=12, color=LIME, bold=True)
    add_text(s, "The Bloomberg for SMEs\nin commodity & FX risk", 0.5, 1.50, 7.3, 1.55, size=30, color=WHITE, bold=True)
    add_text(
        s,
        "CommoHedge combines a live hedging terminal, risk-management advisory and introductions to banks and trading desks — so SMEs and mid-market firms can finally access market data, pricing and hedging.",
        0.5, 3.20, 7.15, 1.15, size=15, color=SOFT,
    )
    chips = [
        ("VISION", "Democratize market data\nand risk tools for SMEs,\nnot only for majors."),
        ("OFFER", "SaaS terminal + risk\nadvisory + introductions\nto banks and desks."),
        ("STAGE", "Product is live.\nAdvisory and intermediation\nare being structured\ncommercially."),
    ]
    for i, (k, v) in enumerate(chips):
        x = 0.5 + i * 2.45
        rect(s, x, 4.50, 2.32, 1.95, CARD, LINE, radius=0.08)
        add_text(s, k, x + 0.14, 4.62, 2.04, 0.28, size=11, color=LIME, bold=True)
        add_text(s, v, x + 0.14, 4.94, 2.04, 1.35, size=12, color=SOFT)
    add_text(s, "www.commohedge.com    ·    contact@commohedge.com    ·    2026",
             0.5, 6.60, 7.3, 0.28, size=12, color=MUTED)

    rect(s, 8.00, 0.32, 4.95, 6.72, CARD, LINE, radius=0.04)
    add_text(s, "LIVE TERMINAL", 8.16, 0.42, 4.65, 0.22, size=10, color=LIME, bold=True)
    pic_fit(s, pricers, 8.12, 0.68, 4.72, 2.95)
    add_text(s, "Commodity pricer  ·  premium, Greeks, payoff", 8.16, 3.64, 4.65, 0.20, size=10, color=MUTED)
    pic_fit(s, hedging, 8.12, 3.88, 4.72, 2.78)
    add_text(s, "Hedge book  ·  notional, MTM, status", 8.16, 6.70, 4.65, 0.22, size=10, color=MUTED)
    footer(s, 1)

    # SLIDE 2
    s = new_slide(prs)
    kicker(s, "01  /  Problem")
    title(s, "Commodity and FX risk is still\ntoo hard to manage", h=0.95, size=28)
    subtitle(s, "When prices move faster than budgets, margins, procurement costs and financial visibility all deteriorate.", y=1.48, h=0.40)
    problems = [
        ("01", "MARGINS AT RISK",
         "Energy, metals, agriculture and FX move the cost base. A few percentage points can wipe out an industrial or food-processing margin."),
        ("02", "FRAGMENTED TOOLS",
         "Curves, positions, valuations and scenarios live in Excel, broker emails and sometimes a terminal that is too expensive. Numbers diverge before the committee."),
        ("03", "QUANT OUT OF REACH",
         "Pricing a collar, an Asian or a barrier, computing Greeks and MTM, stressing a book: most mid-market firms do not have the skills or tools in-house."),
        ("04", "UNEQUAL ACCESS",
         "Bloomberg, CTRM suites and specialist desks are built for large groups. SMEs still hedge late, poorly, or not at all."),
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

    # SLIDE 3
    s = new_slide(prs)
    kicker(s, "02  /  Solution")
    title(s, "Terminal, advisory and market access\nin one offer", h=0.95, size=28)
    subtitle(s, "Software measures and prices. Advisory frames the risk policy. Introductions open access to counterparties.", y=1.48)
    steps = [
        ("01", "EXPOSURE", "Map physical and financial positions by commodity, maturity and subsidiary."),
        ("02", "ANALYSIS", "Read spots, futures curves, volatility and valuation inputs on the same desk."),
        ("03", "HEDGING", "Price forwards, swaps, options and collars. Compare strategies before booking."),
        ("04", "MONITORING", "Track MTM, hedge ratios, Greeks and scenarios through to the board pack."),
    ]
    for i, (n, t, d) in enumerate(steps):
        x = 0.50 + i * 3.20
        rect(s, x, 2.05, 3.05, 2.35, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.18, 2.18, 2.7, 0.32, size=14, color=LIME, bold=True)
        add_text(s, t, x + 0.18, 2.52, 2.7, 0.34, size=15, color=WHITE, bold=True)
        add_text(s, d, x + 0.18, 2.95, 2.70, 1.25, size=12, color=SOFT)
    values = [
        ("01  TERMINAL", "Pricing, exposures, hedge book, MTM and scenarios. The data and calculations SMEs do not get from a Bloomberg seat."),
        ("02  RISK ADVISORY", "Exposure diagnosis, hedge policy, committee readout. Support for leadership teams with no internal desk."),
        ("03  INTRODUCTIONS", "Connect the company with banks, trading desks and counterparties that can execute the hedge — once the need is framed."),
        ("04  SME DATA", "Readable spots, curves, vols and history, without a $20–30k annual seat. The ambition: Bloomberg for SMEs."),
    ]
    for i, (t, d) in enumerate(values):
        x = 0.50 + (i % 4) * 3.20
        y = 4.58
        rect(s, x, y, 3.05, 2.40, CARD2, LINE, radius=0.06)
        rect(s, x, y, 0.08, 2.40, LIME)
        add_text(s, t, x + 0.24, y + 0.18, 2.65, 0.55, size=13, color=WHITE, bold=True)
        add_text(s, d, x + 0.24, y + 0.78, 2.65, 1.45, size=12, color=SOFT)
    footer(s, 3)

    # SLIDE 4
    s = new_slide(prs)
    kicker(s, "03  /  Platform")
    title(s, "Real screens from the live terminal", h=0.46, size=26)
    subtitle(s, "Pricing, exposures, strategy builder and hedge book — the product, not a mock-up.", y=0.98, h=0.28)
    gallery = [
        (pricers, "PRICERS   ·   premium, MTM, Greeks and payoff"),
        (exposures, "EXPOSURES   ·   volumes, hedge ratios, maturities"),
        (strategy, "STRATEGY BUILDER   ·   hedge window, spot, IV, model"),
        (hedging, "HEDGE BOOK   ·   notional, MTM, TTM, status"),
    ]
    for i, (img, cap) in enumerate(gallery):
        col, row = i % 2, i // 2
        x = 0.38 + col * 6.48
        y = 1.36 + row * 2.88
        rect(s, x, y, 6.32, 2.76, CARD, LINE, radius=0.04)
        pic_fit(s, img, x + 0.08, y + 0.08, 6.16, 2.28)
        add_text(s, cap, x + 0.12, y + 2.40, 6.08, 0.28, size=11, color=LIME, bold=True)
    footer(s, 4)

    # SLIDE 5
    s = new_slide(prs)
    kicker(s, "04  /  Features")
    title(s, "Pricing, hedging, MTM, stress testing", size=28)
    subtitle(s, "Four daily jobs, one valuation engine — Black-76 / Black-Scholes, barriers and Monte Carlo depending on the instrument.", y=1.05)
    feats = [
        ("PRICING", "Forwards, vanillas, barriers, Asians, swaps. Premium, forward, Greeks and payoff. Market inputs or Data Terminal."),
        ("HEDGING", "Strategy builder: window, volume, basis, model. Collars, layered hedges, export into the hedge book."),
        ("MTM", "Mark-to-market of the portfolio, unrealized P&L, nearby maturities, IFRS 9 tracking for qualifying instruments."),
        ("STRESS TESTING", "Price, vol and basis scenarios. VaR / CVaR, hedge ratios before and after protection, committee readout."),
    ]
    for i, (t, d) in enumerate(feats):
        y = 1.55 + i * 1.30
        rect(s, 0.45, y, 6.35, 1.20, CARD, LINE, radius=0.06)
        rect(s, 0.45, y, 0.10, 1.20, LIME)
        add_text(s, t, 0.75, y + 0.12, 5.85, 0.30, size=14, color=LIME, bold=True)
        add_text(s, d, 0.75, y + 0.46, 5.85, 0.64, size=13, color=SOFT)
    rect(s, 7.00, 1.55, 5.85, 2.62, CARD, LINE, radius=0.05)
    pic_fit(s, futures, 7.08, 1.62, 5.70, 2.18)
    add_text(s, "Data Terminal   ·   Platinum futures curve", 7.12, 3.84, 5.60, 0.24, size=11, color=MUTED)
    rect(s, 7.00, 4.28, 5.85, 2.70, CARD, LINE, radius=0.05)
    pic_fit(s, vol, 7.08, 4.35, 5.70, 2.28)
    add_text(s, "3D implied volatility surface   ·   calls", 7.12, 6.66, 5.60, 0.24, size=11, color=MUTED)
    footer(s, 5)

    # SLIDE 6
    s = new_slide(prs)
    kicker(s, "05  /  Market")
    title(s, "SMEs and mid-market firms exposed\nto commodities and FX, still underserved", h=0.92, size=26)
    stats = [
        ("~$2.1bn", "Global CTRM software\nmarket in 2026", "Source: ComTech Advisory"),
        ("~$1.3bn", "Corporate commodity\nhedging platforms", "2025 order of magnitude"),
        ("SME / mid-market", "Core target: buyers,\nproducers, processors", "Europe first"),
    ]
    for i, (n, l, src) in enumerate(stats):
        x = 0.50 + i * 4.20
        rect(s, x, 1.62, 4.02, 1.55, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.20, 1.72, 3.62, 0.42, size=22, color=LIME, bold=True)
        add_text(s, l, x + 0.20, 2.16, 3.62, 0.58, size=13, color=WHITE)
        add_text(s, src, x + 0.20, 2.78, 3.62, 0.24, size=11, color=MUTED)
    icps = [
        ("INDUSTRY & ENERGY", "Buyers of crude, gas, power and metals. Need to lock a budget, protect a margin and document the hedge."),
        ("AGRI-FOOD", "Millers, agri traders, cooperatives. Crop calendar, local basis, collars and swaps on grains and softs."),
        ("TREASURY & RISK", "CFOs and treasurers of SMEs. Need data, ratios and consistent MTM — without building a desk or buying a terminal."),
        ("BANKS & DESKS", "Execution counterparties. CommoHedge frames the client need, then routes it to the right bank or trading desk."),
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
        "Democratizing data and hedging beyond the majors strengthens industrial and agricultural SMEs against energy volatility — and reduces the operational risk of hedges still run in Excel.",
        0.70, 6.28, 11.95, 0.62, size=13, color=SOFT,
    )
    footer(s, 6)

    # SLIDE 7
    s = new_slide(prs)
    kicker(s, "06  /  Competition")
    title(s, "Not a spreadsheet, not a generalist\nterminal, not a logistics CTRM", h=0.90, size=28)
    headers = ["", "Excel /\nbrokers", "Bloomberg /\nLSEG", "Enterprise\nCTRM", "CommoHedge"]
    rows = [
        ["Commodity derivatives pricing", "Limited", "Yes, costly", "Variable", "Native"],
        ["Exposures + hedge book", "Manual", "Weak fit for SMEs", "Yes, heavy", "Native"],
        ["MTM & committee scenarios", "Fragile", "Desk only", "Yes", "Yes"],
        ["Time / cost to deploy", "Immediate", "Annual seat", "Months / project", "SaaS"],
        ["SME / mid-market fit", "Default", "Rarely", "No", "Yes"],
    ]
    col_w = [3.15, 2.15, 2.25, 2.20, 2.35]
    x0, y0 = 0.50, 1.58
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
        ("BLOOMBERG FOR SMEs", "Data + pricing + risk, without the cost of a seat."),
        ("BEYOND SOFTWARE", "Risk advisory and introductions to counterparties."),
        ("BARRIERS", "Quant models, desk workflow, markets DNA of the team."),
    ]
    for i, (t, d) in enumerate(diffs):
        x = 0.50 + i * 4.20
        add_text(s, t, x, 6.28, 4.00, 0.24, size=11, color=LIME, bold=True)
        add_text(s, d, x, 6.52, 4.00, 0.42, size=13, color=SOFT)
    footer(s, 7)

    # SLIDE 8
    s = new_slide(prs)
    kicker(s, "07  /  Business model")
    title(s, "Four revenue lines: SaaS, SME data,\nrisk advisory, intermediation", h=0.90, size=28)
    subtitle(s, "The terminal and the data create recurring revenue. Advisory and introductions monetize the path through to execution.", y=1.48)
    offers = [
        ("01", "SAAS TERMINAL", "Desk / enterprise subscription: pricing, exposures, hedge book, MTM, scenarios. Annual billing, per seat or per entity."),
        ("02", "SME DATA", "Packaged access to prices, curves, vols and history — an accessible alternative to a Bloomberg seat for SMEs."),
        ("03", "RISK ADVISORY", "Diagnosis, hedge policy, committee stress and follow-up. Project fees or a monthly retainer."),
        ("04", "BROKERAGE / INTRODUCTIONS", "Introductions to banks, desks and counterparties. Fees to be structured, within the applicable regulatory framework."),
    ]
    for i, (n, t, d) in enumerate(offers):
        col, row = i % 2, i // 2
        x = 0.50 + col * 6.40
        y = 2.08 + row * 1.85
        rect(s, x, y, 6.15, 1.70, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.22, y + 0.22, 0.70, 0.32, size=16, color=LIME, bold=True)
        add_text(s, t, x + 0.95, y + 0.24, 4.90, 0.32, size=14, color=WHITE, bold=True)
        add_text(s, d, x + 0.22, y + 0.70, 5.70, 0.82, size=13, color=SOFT)
    rect(s, 0.50, 5.88, 12.35, 1.15, CARD2, LINE, radius=0.05)
    add_text(s, "ECONOMIC LOGIC", 0.70, 6.00, 4.0, 0.24, size=11, color=LIME, bold=True)
    add_text(
        s,
        "SaaS + data = recurring revenue. Advisory opens the door with less autonomous SMEs. Intermediation captures value once the hedge is decided, with the required licenses and banking partners.",
        0.70, 6.28, 11.95, 0.62, size=13, color=SOFT,
    )
    footer(s, 8)

    # SLIDE 9
    s = new_slide(prs)
    kicker(s, "08  /  Go-to-market")
    title(s, "Enter through data and advisory,\nconvert into the terminal and the banks", h=0.90, size=26)
    phases = [
        ("1", "ACQUIRE", "Website, “Bloomberg alternative” content, exposure diagnosis. Target: CFOs and treasurers of SMEs, not only trading desks."),
        ("2", "ADVISE + PILOT", "Short engagement: map the risk, propose a policy, open a terminal trial. The client sees the data and the MTM."),
        ("3", "CONVERT", "SaaS / data subscription, then introduction to a bank or desk for execution. Expand subsidiaries and advisory retainers."),
    ]
    for i, (n, t, d) in enumerate(phases):
        x = 0.50 + i * 4.20
        rect(s, x, 1.62, 4.02, 2.35, CARD, LINE, radius=0.06)
        add_text(s, n, x + 0.20, 1.76, 0.50, 0.36, size=20, color=LIME, bold=True)
        add_text(s, t, x + 0.70, 1.82, 3.05, 0.32, size=15, color=WHITE, bold=True)
        add_text(s, d, x + 0.20, 2.30, 3.62, 1.45, size=13, color=SOFT)
    geos = [
        ("ANCHOR", "France / Europe", "Paris as the commercial and banking hub. First industrial, energy and agri SMEs."),
        ("EXPAND", "MENA & Africa", "Same procurement pain, fewer specialist tools. Local partners and trade corridors."),
        ("CHANNELS", "Banks, desks, advisors", "Execution partnerships with banks and desks; introducers such as accountants and professional networks."),
    ]
    for i, (k, t, d) in enumerate(geos):
        x = 0.50 + i * 4.20
        rect(s, x, 4.15, 4.02, 2.80, CARD2, LINE, radius=0.06)
        add_text(s, k, x + 0.20, 4.30, 3.62, 0.24, size=11, color=LIME, bold=True)
        add_text(s, t, x + 0.20, 4.58, 3.62, 0.36, size=16, color=WHITE, bold=True)
        add_text(s, d, x + 0.20, 5.05, 3.62, 1.65, size=13, color=SOFT)
    footer(s, 9)

    # SLIDE 10
    s = new_slide(prs)
    kicker(s, "09  /  Founding team")
    title(s, "Quant and markets:\ntwo founders for the terminal, advisory and market access", h=0.90, size=26)
    team = [
        (os.path.join(ASSETS, "adnane.png"), "Adnane Moulim", "Quant & financial engineering",
         "Applied mathematics, quantitative finance and financial engineering. Commodity derivatives experience, including at Natixis. Owns pricing models, Greeks, calculation robustness and quantitative advisory for SMEs."),
        (os.path.join(ASSETS, "hicham.png"), "Hicham Sabri", "Markets, advisory & intermediation",
         "Trading and market finance background (ESLSCA). Investment-banking experience, including at BNP Paribas CIB. Owns desk reading, hedge structures, client narrative and introductions to banks and trading desks."),
    ]
    for i, (photo, name, role, bio) in enumerate(team):
        x = 0.50 + i * 6.40
        rect(s, x, 1.62, 6.15, 4.55, CARD, LINE, radius=0.06)
        s.shapes.add_picture(photo, Inches(x + 0.28), Inches(1.82), Inches(1.55), Inches(1.55))
        add_text(s, name, x + 2.02, 2.10, 3.85, 0.40, size=20, color=WHITE, bold=True)
        add_text(s, role, x + 2.02, 2.52, 3.85, 0.32, size=13, color=LIME, bold=True)
        add_text(s, "Co-founder", x + 2.02, 2.86, 3.85, 0.26, size=12, color=MUTED, bold=True)
        add_text(s, bio, x + 0.28, 3.55, 5.60, 2.35, size=14, color=SOFT)
    add_text(s, "Execution already demonstrated: live terminal, commercial website, pricing / exposures / hedges / market-data modules.",
             0.50, 6.35, 12.3, 0.50, size=13, color=MUTED)
    footer(s, 10)

    # SLIDE 11
    s = new_slide(prs)
    kicker(s, "10  /  Roadmap")
    title(s, "In 1 year: convert usage.\nIn 5 years: become the Bloomberg for SMEs.", h=0.92, size=28)
    rect(s, 0.50, 1.62, 6.15, 5.30, CARD, LINE, radius=0.06)
    rect(s, 0.50, 1.62, 6.15, 0.58, "1A2A18")
    add_text(s, "12-MONTH HORIZON", 0.72, 1.74, 5.7, 0.36, size=16, color=LIME, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    y1 = [
        "Harden the pricing engine and committee exports",
        "Secure market-data licenses and history",
        "Industrialize guided trials and desk onboarding",
        "Launch the first SME risk-advisory mandates",
        "Sign the first SaaS / data subscriptions",
        "Structure bank-desk partnerships and the intermediation framework",
    ]
    for i, item in enumerate(y1):
        y = 2.40 + i * 0.68
        rect(s, 0.78, y, 0.18, 0.18, LIME, radius=0.5)
        add_text(s, item, 1.12, y - 0.08, 5.25, 0.50, size=14, color=SOFT)
    rect(s, 6.85, 1.62, 6.00, 5.30, CARD, LINE, radius=0.06)
    rect(s, 6.85, 1.62, 6.00, 0.58, "1A2A18")
    add_text(s, "5-YEAR HORIZON", 7.07, 1.74, 5.55, 0.36, size=16, color=LIME, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    y5 = [
        "Become the SME reference for commodity & FX data and risk in Europe",
        "Execution network of partner banks and trading desks",
        "Industrialized advisory offer, retainers and client academy",
        "MENA and Africa presence through partners",
        "ERP / TMS integrations and market-data connectors",
        "Scale-up organization: sales, advisory, quant, compliance",
    ]
    for i, item in enumerate(y5):
        y = 2.40 + i * 0.68
        rect(s, 7.12, y, 0.18, 0.18, LIME, radius=0.5)
        add_text(s, item, 7.46, y - 0.08, 5.15, 0.50, size=14, color=SOFT)
    footer(s, 11)

    # SLIDE 12
    s = new_slide(prs)
    kicker(s, "11  /  Funding")
    title(s, "€200,000 to €500,000 to move\nfrom a live product to commercial traction", h=0.92, size=26)
    rect(s, 0.50, 1.62, 4.15, 3.55, CARD, LINE, radius=0.06)
    add_text(s, "TARGET RAISE", 0.72, 1.80, 3.75, 0.26, size=12, color=LIME, bold=True)
    add_text(s, "€200 – 500k", 0.72, 2.14, 3.75, 0.55, size=28, color=WHITE, bold=True)
    add_text(s, "18–24 month horizon\nPre-seed / seed\nProduct already built", 0.72, 2.80, 3.75, 1.05, size=14, color=SOFT)
    add_text(s, "Purpose: fund data, product,\nfirst hires and go-to-market.", 0.72, 4.05, 3.75, 0.85, size=13, color=MUTED)
    uses = [
        ("35%", "Product & SME data", "Terminal, UX, market licenses, history, usage rights."),
        ("25%", "Data & compliance", "Data, security, regulatory framework for advisory / intermediation."),
        ("25%", "Sales & advisory", "Pilot mandates, bank/desk partnerships, SME acquisition."),
        ("15%", "Team & infrastructure", "Cloud, monitoring, first sales / advisory hires."),
    ]
    for i, (p, t, d) in enumerate(uses):
        y = 1.62 + i * 0.90
        rect(s, 4.85, y, 8.00, 0.82, CARD2, LINE, radius=0.05)
        add_text(s, p, 5.05, y + 0.18, 1.15, 0.46, size=20, color=LIME, bold=True, anchor=MSO_ANCHOR.MIDDLE)
        add_text(s, t, 6.30, y + 0.10, 6.30, 0.28, size=14, color=WHITE, bold=True)
        add_text(s, d, 6.30, y + 0.42, 6.30, 0.30, size=12, color=SOFT)
    rect(s, 0.50, 5.35, 12.35, 1.65, CARD, LINE, radius=0.05)
    add_text(s, "WHAT WE ARE LOOKING FOR", 0.72, 5.50, 11.9, 0.28, size=12, color=LIME, bold=True)
    add_text(
        s,
        "Capital and partners to structure the hybrid model: SaaS + advisory + intermediation. Useful conversations with investors, banks, trading desks and corporate clients exposed to commodities and FX. Live product: www.commohedge.com   ·   contact@commohedge.com",
        0.72, 5.86, 11.95, 0.95, size=14, color=SOFT,
    )
    footer(s, 12)

    for path in (OUT_DOWNLOADS, OUT_DESKTOP, OUT_PROJECT):
        try:
            prs.save(path)
            print("Saved", path)
        except PermissionError:
            print("Skipped locked copy", path)


if __name__ == "__main__":
    build()
