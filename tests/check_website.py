"""Check the homepage JavaScript syntax and mandatory static data files."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import json
import zipfile
from io import BytesIO
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1] / "docs"

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside = False
        self.parts = []
    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.inside = True
    def handle_endtag(self, tag):
        if tag == "script":
            self.inside = False
    def handle_data(self, data):
        if self.inside:
            self.parts.append(data)

for filename in ("index.html", "design-preview.html"):
    p = Scripts()
    p.feed((root / filename).read_text(encoding="utf-8"))
    if not p.parts:
        raise SystemExit(f"{filename} has no JavaScript")
    with tempfile.TemporaryDirectory() as tmp:
        script = Path(tmp) / "homepage.js"
        script.write_text("\n".join(p.parts), encoding="utf-8")
        subprocess.run(["node", "--check", str(script)], check=True)
for path in ("data.json", "review.json"):
    data = json.loads((root / path).read_text(encoding="utf-8"))
    assert isinstance(data.get("records"), list), path
assert (root / "ipo_master.csv").is_file()
master = json.loads((root / "data.json").read_text(encoding="utf-8"))
assert len(master["records"]) == 278, "208 original records + 70 new KOSDAQ 2023 IPOs"
codes = [r["stock_code"] for r in master["records"]]
assert len(codes) == len(set(codes)), "IPO stock codes must be unique"
kosdaq_2023 = [r for r in master["records"] if r["market"] == "코스닥" and r["listing_date"].startswith("2023")]
assert len(kosdaq_2023) == 70
assert all(r.get("base_fee_pct") is not None and r.get("industry") for r in kosdaq_2023)
assert {r["stock_code"] for r in kosdaq_2023}.issubset(set(codes))
assert (root / "ipo_2023_workbook_source.tsv").is_file()
import csv
with (root / "ipo_master.csv").open("r", encoding="utf-8-sig", newline="") as source:
    csv_rows = list(csv.DictReader(source))
assert len(csv_rows) == 278
assert len({r["stock_code"] for r in csv_rows}) == 278
assert {r["stock_code"] for r in csv_rows} == set(codes)
print("PASS: 2023 IPO imported, 278 unique securities, CSV / JSON agreement")
subprocess.run(["node", str(root.parent / "tests" / "test_selection_ui.js")], check=True)
subprocess.run(["node", str(root.parent / "tests" / "test_benchmark_simulator.js")], check=True)
subprocess.run(["node", "--check", str(root / "ppt-export.js")], check=True)
subprocess.run(["node", "--check", str(root / "ppt-native-chart.js")], check=True)
with tempfile.TemporaryDirectory() as tmp:
    ppt = Path(tmp) / "export.pptx"
    subprocess.run(["node", str(root.parent / "tests" / "test_ppt_export.js"), str(ppt)], check=True)
    with zipfile.ZipFile(ppt) as z:
        assert z.testzip() is None
        assert "ppt/presentation.xml" in z.namelist()
        for filename in z.namelist():
            if filename.endswith((".xml", ".rels")):
                ET.fromstring(z.read(filename))
        chart_files = [name for name in z.namelist() if name.startswith("ppt/charts/chart") and name.endswith(".xml")]
        embedded = [name for name in z.namelist() if name.startswith("ppt/embeddings/") and name.endswith(".xlsx")]
        assert chart_files and len(chart_files) == len(embedded), (chart_files, embedded)
        for name in embedded:
            with zipfile.ZipFile(BytesIO(z.read(name))) as workbook:
                assert workbook.testzip() is None
                assert {"xl/workbook.xml", "xl/worksheets/sheet1.xml"} <= set(workbook.namelist())
                for x in workbook.namelist():
                    if x.endswith((".xml", ".rels")):
                        ET.fromstring(workbook.read(x))
                sheet = ET.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
                ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
                assert len(sheet.findall("x:sheetData/x:row", ns)) > 1
print("PASS: homepage JavaScript, selection behaviour, dataset files and PowerPoint export")
