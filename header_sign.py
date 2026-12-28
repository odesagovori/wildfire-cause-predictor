"""Run from the main project folder: python header_sign.py"""
import re
from pathlib import Path

APP = Path("client/src/App.jsx")
CSS = Path("client/src/index.css")
app = APP.read_text(encoding="utf-8")
css = CSS.read_text(encoding="utf-8")


def swap(text, pattern, new, label):
    text, count = re.subn(pattern, lambda m: new, text, count=1, flags=re.S)
    if count != 1:
        raise SystemExit(f"Stopped, nothing was changed. Couldn't find: {label}")
    return text


HERO = """<div className="hero">
          <div className="trail-sign">
            <h1>Wildfire Cause Predictor</h1>
            <p>Spot the smoke. Find out what likely started it.</p>
          </div>
          <a href="#desk-station" className="trail-arrow">
            Climb to the lookout
          </a>
        </div>"""

STYLES = """/* Header: carved park sign and trail arrow */
.hero {
  position: relative;
  z-index: 1;
  height: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: clamp(2.5rem, 8vh, 5rem) 1.5rem 2.5rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
}

.trail-sign {
  max-width: 34rem;
  padding: 1.4rem 1.8rem 1.6rem;
  border: 6px solid #3a2417;
  border-radius: 14px;
  background: repeating-linear-gradient(178deg, #6b4327 0 9px, #62391f 9px 13px, #704a2d 13px 22px);
  box-shadow: inset 0 0 0 2px #d9b77e, 0 18px 40px rgb(0 0 0 / 0.5);
  color: #f6e7c4;
  text-shadow: 0 2px 0 #2a160b;
}

.trail-sign h1 {
  margin: 0;
  font: 800 clamp(2.6rem, 6vw, 4.6rem) / 0.95 var(--font-display);
}

.trail-sign p {
  margin: 0.7rem 0 0;
  font-size: 1.05rem;
}

.trail-arrow {
  align-self: center;
  padding: 0.7rem 1.5rem 1.6rem;
  clip-path: polygon(0 0, 100% 0, 100% 65%, 50% 100%, 0 65%);
  background: #e8d3a4;
  color: #3a2417;
  font: 800 1.35rem var(--font-display);
  text-decoration: none;
  transition: transform 0.2s;
}

.trail-arrow:hover { transform: translateY(5px); }
.trail-arrow:focus-visible { clip-path: none; outline: 3px solid #f2a93b; }

"""

app = swap(app, r'<div className="sky-title">.*?(?=\s*</header>)', HERO, "header block")
FONT = '@import url("https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800&display=swap");\n'
if ".trail-sign" not in css:
    # The font import goes first; the new styles go last
    styles = STYLES.replace("var(--font-display)", '"Big Shoulders Display", Impact, sans-serif')
    css = FONT + css + "\n" + styles
app = app.replace("56.8% on 2014", "54.8% on 2014")  # match the README

APP.write_text(app, encoding="utf-8")
CSS.write_text(css, encoding="utf-8")
print("Header updated")