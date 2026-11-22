# Data fields

Source: Kaggle, "LLM Price-Performance Tracker (March 2026)". One row per model endpoint, 453 rows, 34 columns, all collected 2026-03-31. The tracker takes its scores and prices from the Artificial Analysis API. Prices are API prices in US dollars per 1 million tokens. The raw file is `dashboards/data/llm_price_performance_tracker_2026-03-31.csv` and is never edited.

## A. Fields of `dashboards/data/models.json` (what the story uses)
Each record is one model. A missing value is `null`; nothing is filled in. "Missing" counts are out of 453.

| Field | Type | From raw column | Meaning | Missing |
|---|---|---|---|---|
| `id` | text | `model_slug` | Unique short name of the model. | 0 |
| `name` | text | `model_name` | Display name, including the variant, for example "GPT-5.4 (xhigh)". | 0 |
| `provider` | text | `provider` | Company offering the model. | 0 |
| `open` | true/false | `is_open_source` | True if the weights are open ("open weights"), false if proprietary. | 0 |
| `year` | whole number | `release_year` | Release year (2023 to 2026). The data has no exact date. | 161 |
| `general` | number, 0 to 100 | `aa_intelligence_index` | Artificial Analysis Intelligence Index v4.0, a composite of 10 evaluations. Higher is better. Best in snapshot: 57.2. | 7 |
| `coding` | number, 0 to 100 | `aa_coding_index` | Artificial Analysis Coding Index. Best: 57.3. | 97 |
| `math` | number, 0 to 100 | `aa_math_index` | Artificial Analysis Math Index. Best: 99. | 185 |
| `price` | USD per 1M tokens | `blended_cost_usd_per_1m` | The dataset's blended API price, a 3:1 mix of input and output tokens. | 138 |
| `pin` | USD per 1M tokens | `input_cost_usd_per_1m` | API price for input tokens. | 138 |
| `pout` | USD per 1M tokens | `output_cost_usd_per_1m` | API price for output tokens. | 138 |
| `free` | true/false | derived | True when `price` is 0 (16 models, all open weights). Free models are kept apart from price ratios. | 0 |
| `speed` | tokens per second | `output_tokens_per_second` | Output speed. | 174 |

Scores of different tasks are on different scales, so "good enough" is always a share of the best score within one task. The file also holds `n_models` and `best` (the highest score per task) for the page.

`story_stats.json` holds every number quoted in the text (the 273x pair, shares of the top bill, counts), computed by `prep_data.py`.

## B. Raw columns that are not used
These 22 columns are left out of `models.json` (the full list is in `cleaning_log.txt`). They are described here from their names and the values in the file; for the exact definitions see the Kaggle dataset page.

| Column | What it appears to be |
|---|---|
| `provider_slug`, `aa_id` | Identifiers (provider short name; Artificial Analysis id). |
| `composite_benchmark` | An aggregate of the benchmark columns below. |
| `mmlu_pro`, `gpqa_diamond`, `humanitys_last_exam`, `livecodebench`, `scicode`, `math_500`, `aime_2025` | Individual benchmark results, as fractions between 0 and 1. |
| `pricing_tier` | A price category (for example Budget, Premium, Unknown). |
| `time_to_first_token_s`, `time_to_first_answer_s` | Latency in seconds. |
| `chatbot_arena_elo`, `arena_elo_ci95`, `arena_votes` | Chatbot Arena rating, its uncertainty and vote count; present for only 46 models. |
| `parameter_count` | Model size (likely in billions of parameters). |
| `intelligence_per_dollar`, `price_performance_ratio`, `elo_benchmark_blend`, `speed_per_dollar` | Ratios computed by the dataset's author. We did not use them: our views compute their own, documented ratios from `price` and the scores. |
| `scrape_date` | Collection date, 2026-03-31 for every row. |

## C. Checks we ran (see `cleaning_log.txt`)
No duplicate `model_slug`, `model_name` or `aa_id`. The blended price equals input + 0.25 x (output - input) to two decimals in 270 of the 315 rows that have different input and output prices; we use the dataset's blended price as given. The story population (price above 0 and a score) is 297 models for General, 262 for Coding and 198 for Math.
