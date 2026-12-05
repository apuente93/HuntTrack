"""Replace the measured text areas of the configured original résumé template."""
import json
import re
import sys

import pymupdf


def get_font(doc, xref):
    cmap = doc.xref_stream(int(doc.xref_get_key(xref, "ToUnicode")[1].split()[0])).decode()
    glyphs = {}
    for section in re.findall(r"beginbfrange(.*?)endbfrange", cmap, re.S):
        for first, last, value in re.findall(r"<(\w+)>\s*<(\w+)>\s*<(\w+)>", section):
            start, end, unicode = (int(n, 16) for n in (first, last, value))
            glyphs.update((chr(unicode + i - start), i) for i in range(start, end + 1))
    for section in re.findall(r"beginbfchar(.*?)endbfchar", cmap, re.S):
        for code, value in re.findall(r"<(\w+)>\s*<(\w+)>", section):
            glyphs[chr(int(value, 16))] = int(code, 16)

    descendant = int(re.search(r"\d+", doc.xref_get_key(xref, "DescendantFonts")[1])[0])
    kind, raw = doc.xref_get_key(descendant, "W")
    if kind == "xref":
        raw = doc.xref_object(int(raw.split()[0]))
    entries = iter(json.loads(re.sub(r"\s+", ",", raw.strip()).replace("[,", "[").replace(",]", "]")))
    widths = {}
    for start in entries:
        value = next(entries)
        if isinstance(value, list):
            widths.update((start + i, width) for i, width in enumerate(value))
        else:
            width = next(entries)
            widths.update((i, width) for i in range(start, value + 1))
    return glyphs, widths


def rewrite(source, target, content_xref, copy):
    with pymupdf.open(source) as doc:
        if len(doc) != 1 or tuple(doc[0].rect) != (0, 0, 612, 792):
            raise ValueError("Expected the configured one-page Letter template.")
        fonts = {font[4]: get_font(doc, font[0]) for font in doc[0].get_fonts()}
        content = doc.xref_stream(content_xref).decode("latin-1")
        block = re.compile(r"\bq\s+0\.75\s+0\s+0\s+-0\.75\s+([\d.]+)\s+([\d.]+)\s+cm\s+BT\b.*?\bET\s+Q", re.S)
        matrix = re.compile(r"([\d.]+)\s+([\d.]+)\s+Tm")

        def glyphs(text, font):
            for char in text:
                for name in dict.fromkeys([font, "G4", "G5", "G1", "G2", "G3"]):
                    codes, widths = fonts[name]
                    if char in codes:
                        code = codes[char]
                        yield name, code, widths.get(code, 1000)
                        break
                else:
                    raise ValueError("The template font cannot represent a character in the tailored text.")

        def wrap(text, font, size, width, limit):
            lines = []
            current = ""
            for word in text.split():
                trial = (current + " " + word).strip()
                if sum(entry[2] for entry in glyphs(trial, font)) * size / 1000 <= width:
                    current = trial
                    continue
                if not current or sum(entry[2] for entry in glyphs(word, font)) * size / 1000 > width:
                    raise ValueError("A word in the tailored text does not fit.")
                lines.append(current)
                current = word
            if current:
                lines.append(current)
            if len(lines) > limit:
                raise ValueError("The tailored text exceeds the original layout bounds.")
            return lines

        def draw_line(x, y, text, font, size):
            segments = []
            for name, code, width in glyphs(text, font):
                if not segments or segments[-1][0] != name:
                    segments.append((name, x, []))
                segments[-1][2].append(f"{code:04x}")
                x += width * size / 1000
            return "\n".join(
                f"q BT /{name} {size} Tf 1 0 0 1 {left:.4f} {792-y:.4f} Tm <{''.join(codes)}> Tj ET Q"
                for name, left, codes in segments
            )

        # Keep the source's six experience bullets and original section baselines.
        # A rewrite must fill the same measured summary area or the template text stays.
        replacements = {}
        for summary in copy.get("summaries", []):
            try:
                lines = wrap(summary, "G4", 10, 326, 6)
                last_width = sum(entry[2] for entry in glyphs(lines[-1], "G4")) * 10 / 1000
                if len(lines) == 6 and last_width >= 100:
                    replacements["summary"] = "\n".join(
                        draw_line(257.3, 45.02 + i * 13.8, line, "G4", 10) for i, line in enumerate(lines)
                    )
                    break
            except ValueError:
                continue
        for key, x, y, font in [("headline", 32.07, 69.69, "G1"), ("specialization", 32.07, 84.11, "G5")]:
            if copy.get(key):
                try:
                    line = wrap(copy[key], font, 9, 191, 1)[0]
                    replacements[key] = draw_line(x, y, line, font, 9)
                except ValueError:
                    continue

        counts = {key: 0 for key in replacements}

        def replace(match):
            coordinates = matrix.search(match[0])
            if not coordinates:
                return match[0]
            x = float(match[1]) + 0.75 * float(coordinates[1])
            y = 792 - float(match[2]) + 0.75 * float(coordinates[2])
            key = (
                "headline" if 31 < x < 33 and 69 < y < 70 else
                "specialization" if 31 < x < 33 and 84 < y < 85 else
                "summary" if 256 < x < 258 and 44 < y < 115 else None
            )
            if key not in replacements:
                return match[0]
            counts[key] += 1
            return replacements[key] if counts[key] == 1 else ""

        updated = block.sub(replace, content)
        expected = {"headline": 1, "specialization": 1, "summary": 6}
        if any(count != expected[key] for key, count in counts.items()):
            raise ValueError("The editable text areas did not match the measured template.")
        source_body = body_snapshot(doc[0])
        doc.update_stream(content_xref, updated.encode("latin-1"))
        doc.save(target, garbage=3, deflate=True)

    with pymupdf.open(target) as check:
        page = check[0]
        if len(check) != 1 or body_snapshot(page) != source_body:
            raise ValueError("Experience content, section placement or lower-page coverage changed.")
        lines = summary_snapshot(page)
        if len(lines) != 6:
            raise ValueError("The full six-line summary did not survive rendering.")
        print(json.dumps({"summaryRewritten": "summary" in replacements}))


def body_snapshot(page):
    return [(round(block[0], 1), round(block[1], 1), round(block[3], 1), block[4])
            for block in page.get_text("blocks") if block[1] >= 150 and block[6] == 0]


def summary_snapshot(page):
    return [line for block in page.get_text("blocks") if block[0] >= 250 and block[1] < 120 and block[6] == 0
            for line in block[4].splitlines() if line.strip()]


if __name__ == "__main__":
    try:
        rewrite(sys.argv[1], sys.argv[2], int(sys.argv[3]), json.load(sys.stdin))
    except (ValueError, KeyError, IndexError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
