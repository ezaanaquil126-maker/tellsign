"""Step 1: read nail, finger and white-plate colour from each patient photo.

Download data.zip from https://doi.org/10.6084/m9.figshare.25867432 and unzip it, then:
    python3 training/measure.py path/to/unzipped
Uses macOS "sips" to decode the JPEGs, so numpy is the only package needed.
"""
import csv, json, struct, subprocess, sys, tempfile
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent


def read_bmp(path):
    b = path.read_bytes()
    start, (w, h), n = struct.unpack("<I", b[10:14])[0], struct.unpack("<ii", b[18:26]), struct.unpack("<H", b[28:30])[0] // 8
    stride = (w * n + 3) // 4 * 4
    a = np.frombuffer(b, np.uint8, offset=start, count=stride * abs(h)).reshape(abs(h), stride)[:, :w * n].reshape(abs(h), w, n)[:, :, 2::-1]
    return a[::-1] if h > 0 else a


def patch(im, box):
    """Median colour of a circle in the middle of a box, the way src/color.js does it."""
    y0, x0, y1, x1 = box  # stored row first
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, 0.3 * min(x1 - x0, y1 - y0)
    y, x = np.ogrid[:im.shape[0], :im.shape[1]]
    return np.median(im[(x - cx) ** 2 + (y - cy) ** 2 <= r * r].astype(float), 0)


def main(data):
    rows = list(csv.DictReader(open(data / "metadata.csv")))
    days = {d: i for i, d in enumerate(dict.fromkeys(r["MEASUREMENT_DATE"] for r in rows))}
    with tempfile.TemporaryDirectory() as tmp, open(HERE / "measurements.csv", "w", newline="") as f:
        out = csv.writer(f)
        out.writerow("patient day hb nail_r nail_g nail_b finger_r finger_g finger_b paper_r paper_g paper_b".split())
        photos = [str(data / "photo" / f"{r['PATIENT_ID']}.jpg") for r in rows]
        subprocess.run(["sips", "-s", "format", "bmp", *photos, "--out", tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for r in rows:
            im = read_bmp(Path(tmp) / f"{r['PATIENT_ID']}.bmp")
            colour = lambda key: np.mean([patch(im, b) for b in json.loads(r[key])], 0)
            paper = np.median(im[100:350, 60:300].reshape(-1, 3).astype(float), 0)
            values = [*colour("NAIL_BOUNDING_BOXES"), *colour("SKIN_BOUNDING_BOXES"), *paper]
            out.writerow([r["PATIENT_ID"], days[r["MEASUREMENT_DATE"]], r["HB_LEVEL_GperL"], *(round(v, 1) for v in values)])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
