# The Evolution of LLM Value

An interactive data story: language models that match 2024's best now cost far less, and near-top scores can cost a fraction of the top price. Built for the CS171 final project by **Shu Chen** and **Kuanhao Xia**.

- **Live site:** https://shuc802.github.io/cs1710-project/
- **Question:** for my task, how good does a model need to be, which cheaper models are good enough, and what will each cost me per month?
- **Data:** one public Kaggle dataset, "LLM Price-Performance Tracker (March 2026)": 453 models, collected 2026-03-31. Scores are Artificial Analysis indexes; prices are API prices per million tokens. We downloaded it; we did not scrape anything. Check the dataset's Kaggle page for its licence.

## Run it
No server, build step or internet connection is needed to view the story:

1. Open `docs/index.html` in a browser (Chrome, Edge, Firefox, Safari). It is one self-contained file: D3, data and code are inlined.
2. `#a`, `#b` and `#c` at the end of the URL open Explore, Design A, B or C (for example `docs/index.html#c`).

GitHub Pages serves the `docs/` folder of the `main` branch.

## Rebuild from the raw data
```
pip install pandas numpy          # tested with pandas 3.0, numpy 2.5, Python 3.13
python3 dashboards/prep_data.py   # raw CSV -> models.json, story_stats.json, cleaning_log.txt
python3 dashboards/build.py       # inlines everything into docs/index.html
python3 dashboards/make_drafts.py # optional: redraws the early draft images (needs matplotlib)
```
Run the commands from the repository root. `prep_data.py` is deterministic: running it again leaves the three outputs unchanged.

## Libraries
- D3 v7.9.0 (`dashboards/vendor/d3.min.js`, inlined into the page). No other front-end library.
- Python: pandas, numpy (pipeline); matplotlib (draft images only).

## Files
| Path | What it is |
|---|---|
| `docs/index.html` | The built story page (what GitHub Pages serves). |
| `dashboards/data/llm_price_performance_tracker_2026-03-31.csv` | Raw Kaggle file, unchanged. |
| `dashboards/data/models.json` | Cleaned data, one record per model; missing values stay `null`. |
| `dashboards/data/story_stats.json` | Every number the story text quotes, computed by the pipeline. |
| `dashboards/data/cleaning_log.txt` | What was kept, dropped, missing, and the checks run. |
| `DATA_FIELDS.md` | What each field means (raw CSV and `models.json`). |
| `dashboards/prep_data.py` | Data pipeline: checks, cleaning, stats. |
| `dashboards/build.py` | Inlines D3, data, stats and code into `docs/index.html`. |
| `dashboards/src/index.html` | Page structure and styles: hero, 1 Hook, 2 Rising insights, 3 Main message, 4 Explore, Takeaways, About. |
| `dashboards/src/common.js`, `common.css` | Shared definitions, tooltip, motion and keyboard helpers, shared styles. |
| `dashboards/src/story.js` | Hero poster, Hook (two linked charts), Main message, Takeaways, page motion. |
| `dashboards/src/insights.js` | Rising insights A (cost by release year), B (price by score band), C (monthly bill). |
| `dashboards/src/a.js`, `a.part.html` | Explore Design A: brush and link. |
| `dashboards/src/b.js`, `b.part.html` | Explore Design B: budget funnel. |
| `dashboards/src/c.js`, `c.part.html` | Explore Design C: find a cheaper match for one model. |
| `CHANGELOG.md` | Every change made after user testing, with the reason. |
| `CLAUDE.md` | Rules we gave the AI coding assistant (shared definitions, one writer per value). |

## Shared definitions
- **Good enough** = score at least X% of the best score in that task (slider, default 80%).
- **Monthly bill** = tokens per month x API price, at 75% input / 25% output. Light, medium and heavy = 10M, 100M and 1B tokens.
- **Flagship** = best paid model of a release year (2024 to 2026). A **match** is a later model that is cheaper and scores at least X% of the flagship's score.
- Free models (price $0) are shown separately and never used in "x cheaper" ratios.
- **Filter** = a control removes models and recomputes. **Link** = hover or click highlights only. Each view says which one it does.

## Limits
One snapshot (2026-03-31) with a release year but no date. 138 of 453 models have no price and 161 have no year; each view says what it leaves out and nothing is imputed. Reasoning models often use more tokens, so real bills can be higher.

## AI assistance
We used Claude as a coding assistant. We set the rules (`CLAUDE.md`), checked every quoted number against `story_stats.json`, and tested the page in a browser and with a think-aloud study (see `CHANGELOG.md`).
