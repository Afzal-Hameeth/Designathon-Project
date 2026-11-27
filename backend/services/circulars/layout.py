"""Reads a PDF into numbered lines and classifies each line as body, footnote or page furniture.

Classification is purely statistical, so it works for any document layout:
- the body font size is the size carrying the most characters;
- footnotes are noticeably smaller than the body and sit in the lower part of the page;
- page furniture (running headers and footers, page numbers) is text that repeats, ignoring digits,
  in the same top or bottom band on several pages.
"""

from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

import pymupdf

LineRole = Literal["body", "footnote", "furniture"]

FOOTNOTE_SIZE_RATIO = 0.75
FOOTNOTE_MIN_PAGE_FRACTION = 0.5
FURNITURE_BAND_FRACTION = 0.1
FURNITURE_MIN_PAGES = 2
FURNITURE_MIN_PAGE_SHARE = 0.4
BOLD_FLAG = 16


@dataclass
class LayoutLine:
    id: int
    page: int
    text: str
    size: float
    bold: bool
    y0: float
    y1: float
    page_height: float
    role: LineRole = "body"


@dataclass
class DocumentLayout:
    lines: list[LayoutLine]
    page_count: int
    body_size: float

    @property
    def body_lines(self) -> list[LayoutLine]:
        return [line for line in self.lines if line.role == "body"]

    @property
    def content_lines(self) -> list[LayoutLine]:
        return [line for line in self.lines if line.role != "furniture"]


def _read_lines(document: pymupdf.Document) -> list[LayoutLine]:
    lines: list[LayoutLine] = []
    for page_number, page in enumerate(document, start=1):
        for block in page.get_text("dict")["blocks"]:
            if block.get("type") != 0:
                continue
            for raw_line in block["lines"]:
                spans = [span for span in raw_line["spans"] if span["text"].strip()]
                if not spans:
                    continue
                chars_by_size: Counter = Counter()
                bold_chars = 0
                for span in spans:
                    length = len(span["text"].strip())
                    chars_by_size[round(span["size"], 1)] += length
                    if span["flags"] & BOLD_FLAG or "bold" in span["font"].lower():
                        bold_chars += length
                text = " ".join("".join(span["text"] for span in raw_line["spans"]).split())
                lines.append(LayoutLine(
                    id=len(lines),
                    page=page_number,
                    text=text,
                    size=chars_by_size.most_common(1)[0][0],
                    bold=bold_chars * 2 > sum(chars_by_size.values()),
                    y0=raw_line["bbox"][1],
                    y1=raw_line["bbox"][3],
                    page_height=page.rect.height,
                ))
    return lines


def _body_size(lines: list[LayoutLine]) -> float:
    chars_by_size: Counter = Counter()
    for line in lines:
        chars_by_size[line.size] += len(line.text)
    return chars_by_size.most_common(1)[0][0]


def _band(line: LayoutLine) -> str | None:
    if line.y1 <= line.page_height * FURNITURE_BAND_FRACTION:
        return "top"
    if line.y0 >= line.page_height * (1 - FURNITURE_BAND_FRACTION):
        return "bottom"
    return None


def _digit_insensitive(text: str) -> str:
    """Lower-cases text and collapses every run of digits to '#', so 'Page 3 of 11' == 'Page 10 of 11'."""
    out: list[str] = []
    for char in text.lower():
        if char.isdigit():
            if not out or out[-1] != "#":
                out.append("#")
        else:
            out.append(char)
    return "".join(out)


def _mark_furniture(lines: list[LayoutLine], page_count: int) -> None:
    pages_by_key: dict[tuple[str, str], set[int]] = defaultdict(set)
    for line in lines:
        band = _band(line)
        if band:
            pages_by_key[(band, _digit_insensitive(line.text))].add(line.page)

    min_pages = max(FURNITURE_MIN_PAGES, round(page_count * FURNITURE_MIN_PAGE_SHARE))
    repeated = {key for key, pages in pages_by_key.items() if len(pages) >= min_pages}
    for line in lines:
        band = _band(line)
        if band and (band, _digit_insensitive(line.text)) in repeated:
            line.role = "furniture"


def _mark_footnotes(lines: list[LayoutLine], body_size: float) -> None:
    for line in lines:
        if (
            line.role == "body"
            and line.size <= body_size * FOOTNOTE_SIZE_RATIO
            and line.y0 >= line.page_height * FOOTNOTE_MIN_PAGE_FRACTION
        ):
            line.role = "footnote"


def read_layout(pdf_path: Path) -> DocumentLayout:
    with pymupdf.open(pdf_path) as document:
        lines = _read_lines(document)
        page_count = document.page_count
    if not lines:
        raise ValueError("The PDF has no extractable text")

    _mark_furniture(lines, page_count)
    body_size = _body_size([line for line in lines if line.role == "body"])
    _mark_footnotes(lines, body_size)
    return DocumentLayout(lines=lines, page_count=page_count, body_size=body_size)
