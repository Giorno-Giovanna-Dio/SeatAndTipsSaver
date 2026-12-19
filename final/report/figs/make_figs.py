#!/usr/bin/env python3
"""Regenerates fig-tuning.svg, fig-robust.svg, fig-room.jpg and fig-ui.jpg.

Run:   python final/report/figs/make_figs.py      (needs matplotlib and Pillow)
All chart numbers are read from tests/sim_sweep.json and tests/sim_ablation.json.
"""
import json
import re
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Patch, Rectangle
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[2]
OCCUPIED, ESPRESSO, COPPER = "#B5532F", "#2B1D14", "#B0673A"
INK2, RULE, GREY = "#5A5048", "#BDB6AF", "#DEDBD7"
CONFIG = (REPO / "device/seatsaver_cam/config.h").read_text()
CHOSEN_CONFIRM_S = int(re.search(r"OCCUPY_CONFIRM_MS\s+(\d+)", CONFIG)[1]) // 1000
BOARD_FPS = 5.2               # the board's measured frame rate

plt.rcParams.update({
    "font.family": ["Arial", "Helvetica", "DejaVu Sans"], "font.size": 7,
    "text.color": ESPRESSO, "axes.labelcolor": ESPRESSO, "axes.edgecolor": RULE,
    "axes.linewidth": 0.6, "xtick.color": ESPRESSO, "ytick.color": ESPRESSO,
    "xtick.major.width": 0.6, "ytick.major.width": 0.6,
    "xtick.major.size": 2.5, "ytick.major.size": 2.5,
    "svg.fonttype": "path", "svg.hashsalt": "seatsaver", "hatch.linewidth": 0.5,
})


def load(name):
    return json.loads((REPO / "tests" / name).read_text())


def num(v):
    return f"{v:g}"


def pct(v):
    return f"{v:.1f}"


def save(fig, name):
    fig.savefig(OUT / name, facecolor="white", metadata={"Date": None})
    plt.close(fig)


def fig_tuning():
    sweep = load("sim_sweep.json")["occupy_confirm"]
    policies = load("sim_ablation.json")[f"policies_at_{BOARD_FPS}fps"]
    fig = plt.figure(figsize=(3.5, 3.4))

    # (a) confirmation time
    ax = fig.add_axes([0.165, 0.645, 0.805, 0.30])
    x = [r["occupy_confirm_s"] for r in sweep]
    y = [r["walk_past_shown_occupied_pct"] for r in sweep]
    ax.axvline(CHOSEN_CONFIRM_S, color=INK2, lw=0.8, dashes=(5, 3), zorder=1)
    ax.plot(x, y, color=OCCUPIED, lw=1.5, zorder=2, clip_on=False)
    for xi, yi in zip(x, y):
        chosen = xi == CHOSEN_CONFIRM_S
        ax.plot(xi, yi, "o", ms=6.5 if chosen else 5, zorder=3, clip_on=False,
                mfc=ESPRESSO if chosen else OCCUPIED, mec="white", mew=0.8)
        ax.annotate(pct(yi), (xi, yi), xytext=(5, 3), textcoords="offset points",
                    weight="bold" if chosen else "normal")
    ax.text(CHOSEN_CONFIRM_S + 0.12, 88, f"chosen: {CHOSEN_CONFIRM_S} s", va="center")
    ax.set(xlim=(0.5, 8.5), ylim=(0, 108), xticks=x, yticks=[0, 50, 100])
    ax.set_xlabel("Confirmation time (s)", labelpad=2)
    ax.set_ylabel("Walk-pasts shown\nas occupied (%)", labelpad=3)
    ax.spines[["top", "right"]].set_visible(False)
    fig.text(0.005, 0.965, "(a)", weight="bold", size=8)

    # (b) release policies
    names = {"no_away_state": "30 s only\n(no away state)",
             "one_timer_5min_no_bags": "5 min,\nbags ignored",
             "one_timer_10min": "10 min for all",
             "seatsaver": "SeatSaver\n(5/10 min)"}
    bx = fig.add_axes([0.235, 0.095, 0.525, 0.335])
    h = 0.33
    for i, p in enumerate(policies):
        for key, off, colour in (("wrong_bag_pct", -0.19, ESPRESSO),
                                 ("wrong_nobag_pct", 0.19, COPPER)):
            bx.barh(i + off, p[key], h, color=colour)
            bx.text(p[key] + 1.5, i + off, pct(p[key]), va="center_baseline")
        bx.text(1.275, i, f"{p['blocked_min']:.2f}", transform=bx.get_yaxis_transform(),
                ha="center", va="center_baseline")
    bx.text(1.255, 1.03, "Empty table\nblocked (min)", transform=bx.transAxes,
            ha="center", va="bottom", linespacing=1.1)
    bx.axvline(0, color=INK2, lw=0.8)
    bx.set(xlim=(0, 100), ylim=(len(policies) - 0.45, -0.55), xticks=[0, 50, 100],
           yticks=range(len(policies)))
    labels = bx.set_yticklabels([names[p["policy"]] for p in policies])
    labels[-1].set_weight("bold")
    bx.tick_params(axis="y", length=0)
    bx.set_xlabel("Trips that wrongly lost the table (%)", labelpad=2)
    bx.spines[["top", "right", "left"]].set_visible(False)
    fig.legend(handles=[Patch(color=ESPRESSO, label="bag left behind"),
                        Patch(color=COPPER, label="nothing left")],
               loc="lower left", bbox_to_anchor=(0.215, 0.437), ncols=1, frameon=False,
               handlelength=1, handleheight=0.8, borderpad=0, labelspacing=0.25,
               borderaxespad=0)
    fig.text(0.005, 0.50, "(b)", weight="bold", size=8)
    save(fig, "fig-tuning.svg")


def fig_robust():
    data = load("sim_ablation.json")
    cells = data["seated_30min_false_away_pct"]
    fps = sorted({c["fps"] for c in cells}, reverse=True)
    miss = sorted({c["miss"] for c in cells})
    cmap = LinearSegmentedColormap.from_list("away", ["#FFFFFF", "#E3A98F", OCCUPIED, "#7E3216"])
    fig = plt.figure(figsize=(3.5, 2.1))
    ax = fig.add_axes([0.20, 0.205, 0.785, 0.645])
    for c in cells:
        col, row, v = miss.index(c["miss"]), fps.index(c["fps"]), c["false_away_pct"]
        never = c["never_occupied"]
        box = (col + 0.015, row + 0.03)
        if never:
            ax.add_patch(Rectangle(box, 0.97, 0.94, fc=GREY, ec="#A39C95", hatch="/////", lw=0))
            ax.text(col + 0.5, row + 0.5, f"{pct(v)}*\n{never} never", ha="center", va="center",
                    size=6.6, linespacing=1.0, bbox=dict(fc="white", ec="none", pad=0.8))
        else:
            ax.add_patch(Rectangle(box, 0.97, 0.94, fc=cmap(v / 100), ec=RULE, lw=0.4))
            ax.text(col + 0.5, row + 0.5, pct(v), ha="center", va="center_baseline",
                    color="white" if v > 60 else ESPRESSO)
    ax.add_patch(Rectangle((0, fps.index(BOARD_FPS)), len(miss), 1, fill=False,
                           ec=ESPRESSO, lw=1.5, clip_on=False, zorder=5))
    ax.set(xlim=(0, len(miss)), ylim=(len(fps), 0),
           xticks=[i + 0.5 for i in range(len(miss))], yticks=[i + 0.5 for i in range(len(fps))])
    overall = {c["miss"]: c["overall_miss"] for c in cells}
    ax.set_xticklabels([f"{int(overall[m] * 100 + 0.5)}%" for m in miss])
    for t, f in zip(ax.set_yticklabels([num(f) + (" (board)" if f == BOARD_FPS else "")
                                        for f in fps]), fps):
        t.set_weight("bold" if f == BOARD_FPS else "normal")
    ax.xaxis.tick_top()
    ax.xaxis.set_label_position("top")
    ax.set_xlabel("Missed detections overall (bursts included)", labelpad=3)
    ax.set_ylabel("Frames per second", labelpad=3)
    ax.tick_params(length=0, pad=2)
    ax.spines[:].set_visible(False)
    fig.text(0.015, 0.02,
             "Cell value: seated customers wrongly shown Away in 30 min (%).\n"
             "* Not a good result: \"N never\" = runs out of "
             f"{data['runs']} never shown Occupied.",
             size=6.6, linespacing=1.2, va="bottom")
    save(fig, "fig-robust.svg")


def font(pt, dpi, bold=False):
    path = font_manager.findfont(font_manager.FontProperties(
        family=["Arial", "Helvetica", "DejaVu Sans"], weight="bold" if bold else "normal"))
    return ImageFont.truetype(path, round(pt * dpi / 72))


def blur_heads(im, heads):
    """Pixelate then blur each head ellipse; keep the drawn boxes and teal ID text."""
    hidden = im.resize((im.width // 12, im.height // 12), Image.BOX)
    hidden = hidden.resize(im.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    mask = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(mask)
    for box in heads:
        d.ellipse(box, fill=255)
    r, g, b = im.split()
    teal = ImageChops.subtract(ImageChops.darker(g, b), r).point(lambda v: 0 if v > 55 else 255)
    return Image.composite(hidden, im, ImageChops.darker(mask, teal))


def fig_room():
    dpi, width, gap = 300, 2148, 24
    crop = (24, 0, 616, 360)                      # drops the black side bars
    # file, head ellipses in source pixels, caption (time and state are burned into the frame)
    frames = [("room-2-occupied-135555.png",
               [(254, 54, 304, 112), (370, 66, 418, 112), (14, 26, 48, 54)], "13:55:55, Occupied"),
              ("room-3-left-still-occupied.png", [(14, 20, 64, 74)], "13:57:02, still Occupied"),
              ("room-4-away-135731.png", [(14, 24, 48, 54)], "13:57:31, Away")]
    pw = (width - 2 * gap) // 3
    s = pw / (crop[2] - crop[0])
    ph = round((crop[3] - crop[1]) * s)
    sheet = Image.new("RGB", (width, ph + 56), "white")
    d = ImageDraw.Draw(sheet)
    for i, (name, heads, label) in enumerate(frames):
        im = Image.open(REPO / "final/proof/frames" / name).convert("RGB")
        x = i * (pw + gap)
        sheet.paste(blur_heads(im, heads).crop(crop).resize((pw, ph), Image.LANCZOS), (x, 0))
        tag, f, fb = f"({'abc'[i]}) ", font(8, dpi), font(8, dpi, True)
        tx = x + (pw - fb.getlength(tag) - f.getlength(label)) / 2
        d.text((tx, ph + 48), tag, font=fb, fill=ESPRESSO, anchor="ls")
        d.text((tx + fb.getlength(tag), ph + 48), label, font=f, fill=ESPRESSO, anchor="ls")
        if i == 1:
            def at(px, py):
                return x + (px - crop[0]) * s, (py - crop[1]) * s
            d.ellipse([*at(219, 206), *at(271, 298)], outline="white", width=7)
            d.ellipse([*at(220, 207), *at(270, 297)], outline=ESPRESSO, width=3)
            f7 = font(7, dpi)
            lx, ly = at(32, 278)
            box = d.multiline_textbbox((lx, ly), "backpack,\noutside the zone", font=f7, spacing=4)
            box = [box[0] - 8, box[1] - 6, box[2] + 8, box[3] + 6]
            ex, ey = at(222, 268)
            for colour, w in (("white", 8), (ESPRESSO, 3)):
                d.line([(box[2] - 20, box[1]), (ex, ey)], fill=colour, width=w)
            d.rectangle(box, fill="white", outline=ESPRESSO, width=2)
            d.multiline_text((lx, ly), "backpack,\noutside the zone", font=f7, fill=ESPRESSO, spacing=4)
    sheet.save(OUT / "fig-room.jpg", quality=93, subsampling=0, dpi=(dpi, dpi))


def fig_ui():
    dpi, width, gap = 400, 1400, 34
    shots = ["02-seats-changed.png", "05-my-table.png", "09-checkout.png"]
    pw = (width - 2 * gap) // 3
    ims = [Image.open(REPO / "final/app-screenshots" / n).convert("RGB") for n in shots]
    ph = round(ims[0].height * pw / ims[0].width)
    sheet = Image.new("RGB", (width, ph + 62), "white")
    d = ImageDraw.Draw(sheet)
    for i, im in enumerate(ims):
        x = i * (pw + gap)
        sheet.paste(im.resize((pw, ph), Image.LANCZOS), (x, 0))
        d.rectangle([x, 0, x + pw - 1, ph - 1], outline="#A9A39D", width=2)
        d.text((x + pw / 2, ph + 50), f"({'abc'[i]})", font=font(8, dpi, True), fill=ESPRESSO, anchor="ms")
    sheet.save(OUT / "fig-ui.jpg", quality=93, subsampling=0, dpi=(dpi, dpi))


if __name__ == "__main__":
    fig_tuning()
    fig_robust()
    fig_room()
    fig_ui()
    print("wrote 4 figures to", OUT)
