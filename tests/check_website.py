"""Check the homepage JavaScript syntax and mandatory static data files."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import json
import zipfile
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
subprocess.run(["node", str(root.parent / "tests" / "test_selection_ui.js")], check=True)
subprocess.run(["node", "--check", str(root / "ppt-export.js")], check=True)
with tempfile.TemporaryDirectory() as tmp:
    ppt = Path(tmp) / "export.pptx"
    subprocess.run(["node", str(root.parent / "tests" / "test_ppt_export.js"), str(ppt)], check=True)
    with zipfile.ZipFile(ppt) as z:
        assert z.testzip() is None
        assert "ppt/presentation.xml" in z.namelist()
        for filename in z.namelist():
            if filename.endswith((".xml", ".rels")):
                ET.fromstring(z.read(filename))
print("PASS: homepage JavaScript, selection behaviour, dataset files and PowerPoint export")
