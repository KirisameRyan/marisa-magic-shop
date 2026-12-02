"""Export UTF-8 interview transcripts as a sequence of portrait PNGs."""

import argparse
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


WIDTH, HEIGHT = 1080, 1440
TOP, BOTTOM = 68, 1380
PAPER, INK, MUTED = "#f9f5ec", "#242820", "#626459"
LEFT_BUBBLE, RIGHT_BUBBLE = "#ffffff", "#bde8a7"
EDGE = 62
FONT_DIR = Path("C:/Windows/Fonts")
BODY = ImageFont.truetype(str(FONT_DIR / "msyh.ttc"), 44)
LABEL = ImageFont.truetype(str(FONT_DIR / "msyhbd.ttc"), 23)
SMALL = ImageFont.truetype(str(FONT_DIR / "msyh.ttc"), 22)
TITLE = ImageFont.truetype(str(FONT_DIR / "msyhbd.ttc"), 48)
LINE = 60
MAX_CARD_LINES = 10
TITLE_HEIGHT = 137


def wrap(text, font, width):
    lines = []
    for original in text.split("\n"):
        line = ""
        for character in original:
            candidate = line + character
            if line and font.getlength(candidate) > width:
                if character in "，。？！、：；）》」』”":
                    lines.append(candidate)
                    line = ""
                    continue
                lines.append(line)
                line = character
            else:
                line = candidate
        if line or not original:
            lines.append(line)
    return lines


def parse(text, guest, host, aliases):
    title, _, body = text.strip().partition("\n")
    by_name = {name: guest for name in aliases}
    by_name.update({guest: guest, host: host})
    sections = []
    speaker = "intro"
    paragraphs = []

    def flush():
        if paragraphs:
            sections.append((speaker, "\n\n".join(paragraphs)))
            paragraphs.clear()

    for paragraph in re.split(r"\n\s*\n", body.strip()):
        if paragraph in by_name:
            flush()
            speaker = by_name[paragraph]
        elif paragraph.startswith("————"):
            flush()
            speaker = "note"
            note = paragraph.removeprefix("————").removesuffix("————").strip()
            if note == "编者按" or note.startswith("编者按\n"):
                note = note.removeprefix("编者按").lstrip("\n")
            if note:
                paragraphs.append(note)
        elif paragraph.startswith("受访者选曲｜"):
            flush()
            speaker = "track"
            paragraphs.append(paragraph)
        else:
            paragraphs.append(paragraph)
    flush()
    return title, sections


def cards_for(sections, guest, host):
    for speaker, text in sections:
        is_chat = speaker in (guest, host)
        lines = wrap(text, BODY, 755 if is_chat else 830)
        offset = 0
        while offset < len(lines):
            end = min(offset + MAX_CARD_LINES, len(lines))
            if len(lines) - end <= 2:
                end = len(lines)
            else:
                # Prefer a paragraph break near the end of the card.
                breaks = [i for i in range(offset + MAX_CARD_LINES - 3, end) if not lines[i]]
                if breaks:
                    end = breaks[-1]
            chunk = lines[offset:end]
            while chunk and not chunk[-1]:
                chunk.pop()
            if chunk:
                yield speaker, chunk, offset > 0, len(chunk) * LINE + 86
            offset = end
            while offset < len(lines) and not lines[offset]:
                offset += 1


def paginate(cards, host):
    # Keep short questions with the start of their answers when possible.
    pages = [[]]
    used = TITLE_HEIGHT
    for index, card in enumerate(cards):
        needed = card[3]
        if card[0] == host and index + 1 < len(cards):
            needed += cards[index + 1][3]
        if pages[-1] and used + needed > BOTTOM - TOP:
            pages.append([])
            used = 0
        pages[-1].append(card)
        used += card[3]
    return pages


def label(draw, xy, text, *, fill=MUTED, font=LABEL, anchor="lt"):
    draw.text(xy, text, fill=fill, font=font, anchor=anchor)


def render_page(page, *, first, series, guest, host, title):
    image = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
    draw = ImageDraw.Draw(image)
    y = TOP
    if first:
        label(draw, (EDGE, y), series, font=SMALL)
        label(draw, (EDGE, y + 39), title, font=TITLE, fill=INK)
        y += TITLE_HEIGHT

    for speaker, lines, continued, height in page:
        if speaker in (guest, host):
            left = speaker == guest
            tint = LEFT_BUBBLE if left else RIGHT_BUBBLE
            edge = EDGE if left else WIDTH - EDGE
            anchor = "lt" if left else "rt"
            label(draw, (edge, y), speaker, font=SMALL, anchor=anchor)
            width = max(142, math.ceil(max(BODY.getlength(line) for line in lines)) + 64)
            x = edge if left else edge - width
            draw.rounded_rectangle((x, y + 33, x + width, y + height - 15), radius=13, fill=tint)
            outside = edge - 10 if left else edge + 10
            draw.polygon([(edge, y + 47), (outside, y + 49), (edge, y + 60)], fill=tint)
            for row, line in enumerate(lines):
                label(draw, (x + 29, y + 43 + row * LINE), line, fill=INK, font=BODY)
        else:
            heading = "编者按" if speaker == "note" else ""
            if heading:
                label(draw, (EDGE, y), heading + (" · 续" if continued else ""))
            for row, line in enumerate(lines):
                label(draw, (EDGE, y + (41 if heading else 7) + row * LINE), line, fill=MUTED, font=BODY)
        y += height
    return image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("transcript", type=Path)
    parser.add_argument("--guest", required=True)
    parser.add_argument("--host", required=True)
    parser.add_argument("--alias", action="append", default=[])
    parser.add_argument("--series", default="丙午东海道")
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()

    title, sections = parse(
        args.transcript.read_text(encoding="utf-8-sig"), args.guest, args.host, args.alias
    )
    cards = list(cards_for(sections, args.guest, args.host))
    pages = paginate(cards, args.host)
    args.output.mkdir(parents=True, exist_ok=True)
    for index, page in enumerate(pages, 1):
        image = render_page(page, first=index == 1, series=args.series, guest=args.guest, host=args.host, title=title)
        image.save(args.output / f"{index:02d}.png")
    print(f"{len(pages)} PNGs exported to {args.output}")


if __name__ == "__main__":
    main()
