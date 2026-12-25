"""Step 2: train the low-haemoglobin model and write src/model.js.

    python3 training/train.py

Every score below comes from patients the model did not see during training.
"""
import csv, json
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
LOW = 120  # g/L. WHO's anaemia cut-off for women; for men it is 130, but sex is not in the data.
SPECIFICITY = 0.8


def features(row):
    """Tint of nail and finger, with the light's own colour divided out using the white paper."""
    c = row / 255
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    nail, finger, paper = lin[:, :3], lin[:, 3:6], lin[:, 6:]
    n, f = np.log(nail / paper), np.log(finger / paper)
    return np.c_[n[:, 0] - n[:, 1], n[:, 1] - n[:, 2], f[:, 0] - f[:, 1], f[:, 1] - f[:, 2]]


def fit(X, y):
    """Logistic regression with a small ridge penalty, solved by Newton's method."""
    mean, sd = X.mean(0), X.std(0)
    A = np.c_[np.ones(len(X)), (X - mean) / sd]
    w, ridge = np.zeros(A.shape[1]), np.diag([0.0] + [1.0] * X.shape[1])
    for _ in range(25):
        p = 1 / (1 + np.exp(-A @ w))
        w -= np.linalg.solve(A.T @ (A * (p * (1 - p))[:, None]) + ridge, A.T @ (p - y) + ridge @ w)
    return mean, sd, w


def predict(model, X):
    mean, sd, w = model
    return 1 / (1 + np.exp(-(w[0] + (X - mean) / sd @ w[1:])))


def auc(p, y):
    """Chance that a random low patient scores above a random normal one."""
    diff = p[y == 1][:, None] - p[y == 0][None]
    return float((diff > 0).mean() + (diff == 0).mean() / 2)


def cut(p, y):
    return float(np.quantile(p[y == 0], SPECIFICITY))


def folds(y, k, rng):
    f = np.zeros(len(y), int)
    for c in (0, 1):
        i = np.flatnonzero(y == c)
        rng.shuffle(i)
        f[i] = np.arange(len(i)) % k
    return f


def unseen(X, y, fold):
    p = np.zeros(len(y))
    for k in np.unique(fold):
        p[fold == k] = predict(fit(X[fold != k], y[fold != k]), X[fold == k])
    return p


def main():
    data = np.array([[float(v) for v in r.values()] for r in csv.DictReader(open(HERE / "measurements.csv"))])
    day, hb, X = data[:, 1], data[:, 2], features(data[:, 3:])
    y = (hb < LOW).astype(float)

    aucs, hits, clears, mean_p = [], [], [], np.zeros(len(y))
    for seed in range(20):
        rng = np.random.default_rng(seed)
        fold = folds(y, 5, rng)
        flagged = np.zeros(len(y), bool)
        p = unseen(X, y, fold)
        for k in range(5):  # the cut-off is also chosen without seeing the test patients
            tr = fold != k
            limit = cut(unseen(X[tr], y[tr], folds(y[tr], 5, rng)), y[tr])
            flagged[~tr] = p[~tr] > limit
        aucs.append(auc(p, y)); hits.append(flagged[y == 1].mean()); clears.append(1 - flagged[y == 0].mean()); mean_p += p / 20
    rng = np.random.default_rng(0)
    boot = [auc(mean_p[i], y[i]) for i in (rng.integers(0, len(y), len(y)) for _ in range(1000))]

    model = fit(X, y)
    stats = {"patients": len(y), "low": int(y.sum()), "auc": round(float(np.mean(aucs)), 2),
             "aucRange": [round(float(v), 2) for v in np.percentile(boot, [2.5, 97.5])],
             "newDayAuc": round(auc(unseen(X, y, day), y), 2),
             "caught": round(float(np.mean(hits)), 2), "cleared": round(float(np.mean(clears)), 2)}
    colours = data[:, 3:]
    out = {"mean": model[0], "sd": model[1], "weights": model[2][1:], "bias": model[2][0], "limit": cut(mean_p, y)}
    out = {k: np.round(v, 5).tolist() for k, v in out.items()}
    (HERE.parent / "src" / "model.js").write_text(
        "// Written by training/train.py. Do not edit by hand.\n"
        f"export const MODEL = {json.dumps(out)};\n"
        "// Scores on patients the model had not seen.\n"
        f"export const TESTED = {json.dumps(stats)};\n")
    pick = np.argsort(mean_p)[[0, 60, 125, 190, 249]]
    p = predict(tuple(np.array(v) for v in (model[0], model[1], model[2])), X)
    rows = [{"nail": colours[i, :3].tolist(), "finger": colours[i, 3:6].tolist(), "paper": colours[i, 6:].tolist(), "score": round(float(p[i]), 4)} for i in pick]
    (HERE.parent / "tests" / "fixtures" / "patients.js").write_text(
        "// Colours from five dataset patients, with the score Python gave them.\n"
        f"export const PATIENTS = {json.dumps(rows)};\n")
    print(json.dumps(stats, indent=1))


if __name__ == "__main__":
    main()
