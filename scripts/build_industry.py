"""Rebuild the bundled NIC labels from the pinned MoSPI files. See docs/industry.md."""
import hashlib
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree
from zipfile import ZipFile

import pymupdf

SOURCES = {
    '2004.pdf': 'fb68d9511d257402d2d65db0ef1581ba85f0fce47ed5f4bf43bc11217b8505ca',
    '2008.xlsx': '7dad3bc665da03df3da73e54b25eb0d08b58ea781204537afe9278a3407c9dba',
    '2008.pdf': 'bedd891d8ab05305e1fde4cf125fbbc2c42e58395070622a67d6329c56bd6d37',
}
SHADOWS = {'28998', '29198', '29248', '29268', '29298', '31908', '32308'}


def historical(path):
    # Only the subclass column starts between 140 and 165 pt. Descriptions can
    # continue onto another page, or share a PDF text run with the code (31506).
    items, classes = [], {}
    current = None
    with pymupdf.open(path) as pdf:
        for page in pdf:
            for block in page.get_text('dict')['blocks']:
                for line in block.get('lines', []):
                    x, y = line['bbox'][:2]
                    text = ' '.join(''.join(s['text'] for s in line['spans']).split())
                    if not text or y < 92 or y > 760:
                        continue
                    if 105 < x < 138 and re.fullmatch('[0-9]{4}', text):
                        current = []
                        classes[text] = current
                    elif 140 < x < 165 and re.match(r'^[0-9]{5}\b', text):
                        current = [text[5:].strip()]
                        items.append((text[:5], current))
                    elif text.startswith(('SECTION', 'DIVISION')) or (
                        x < 180 and re.fullmatch('[0-9]{3,4}', text)
                    ):
                        current = None
                    elif x >= 180 and current is not None:
                        current.append(text)

    codes, variants = {}, {}
    for code, lines in items:
        # Keep the activity title and omit bracketed explanatory notes.
        label = ' '.join(lines).strip().split('[')[0].strip()
        if code in codes:
            if code in variants or not label.startswith('Repair and maintenance'):
                raise ValueError(code)
            variants[code] = label
        else:
            codes[code] = label
    if len(codes) != 1184 or variants.keys() != SHADOWS:
        raise ValueError('Unexpected NIC-2004 subclass list')
    if len(classes) != 310:
        raise ValueError('Unexpected NIC-2004 class count')
    return codes, variants, {k: ' '.join(v).split('[')[0].strip() for k, v in classes.items()}


def modern(path):
    # Read shared strings directly to retain the workbook's leading zeroes.
    with ZipFile(path) as workbook:
        strings = ElementTree.fromstring(workbook.read('xl/sharedStrings.xml'))
        labels = [''.join(item.itertext()) for item in strings]
        sheet = ElementTree.fromstring(workbook.read('xl/worksheets/sheet1.xml'))
    codes, classes = {}, {}
    for row in sheet.findall('.//{*}row'):
        cells = {}
        for cell in row.findall('{*}c'):
            value = cell.findtext('{*}v')
            if value:
                cells[cell.get('r')[0]] = labels[int(value)] if cell.get('t') == 's' else value
        if re.fullmatch('[0-9]{4}', cells.get('A', '')):
            classes[cells['A']] = ' '.join(cells['B'].split())
        elif re.fullmatch('[0-9]{5}', cells.get('A', '')):
            if cells['A'] in codes:
                raise ValueError(cells['A'])
            codes[cells['A']] = ' '.join(cells['B'].split())
    if len(codes) != 1304:
        raise ValueError('Unexpected NIC-2008 subclass list')
    return codes, classes


def complete_titles(path, codes):
    # Some workbook cells stop mid-word at 200 characters. Restore the complete
    # description only where the same printed subclass and opening text agree.
    lines = {}
    current = None
    with pymupdf.open(path) as pdf:
        for page in pdf.pages(35, 137):
            for block in page.get_text('dict')['blocks']:
                for line in block.get('lines', []):
                    x, y = line['bbox'][:2]
                    text = ' '.join(''.join(s['text'] for s in line['spans']).split())
                    if not text or y < 76 or y > 755:
                        continue
                    if x < 190 and re.fullmatch('[0-9]{5}', text):
                        current = text
                        lines[current] = []
                    elif x < 190 or text.startswith(('SECTION', 'Division ', 'Section ', 'This class')):
                        current = None
                    elif current:
                        lines[current].append(text)
    restored = 0
    for code, title in codes.items():
        printed = ' '.join(lines.get(code, []))
        if len(title) > 190 and len(printed) > len(title) + 2:
            if printed[:24] != title[:24]:
                raise ValueError(code)
            codes[code] = printed
            restored += 1
    if restored != 32:
        raise ValueError('Unexpected NIC-2008 title count')


def build(folder):
    for filename, digest in SOURCES.items():
        if hashlib.sha256((folder / filename).read_bytes()).hexdigest() != digest:
            raise ValueError(f'Review the changed MoSPI source before importing {filename}')
    old, variants, old_classes = historical(folder / '2004.pdf')
    new, new_classes = modern(folder / '2008.xlsx')
    complete_titles(folder / '2008.pdf', new)
    data = {'2004': old, '2004A': variants, '2008': new}
    if len(old.keys() & new.keys()) != 145 or any(not v for values in data.values() for v in values.values()):
        raise ValueError('Check overlap and titles')
    # Class labels are separate context. Never manufacture five-digit NIC keys.
    exact = old.keys() | new.keys()
    classes = {
        edition: {code: label for code, label in labels.items() if code + '0' not in exact}
        for edition, labels in [('2004', old_classes), ('2008', new_classes)]
    }
    if [len(c) for c in classes.values()] != [188, 234] or not all(all(c.values()) for c in classes.values()):
        raise ValueError('Check four-digit class context')
    root = Path(__file__).resolve().parents[1] / 'src/reference'
    for name, records in [('industryCodes', data), ('industryClasses', classes)]:
        (root / (name + '.json')).write_text(
            json.dumps(records, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n'
        )


if __name__ == '__main__':
    build(Path(sys.argv[1]))
