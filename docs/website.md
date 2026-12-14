# Multipage website

SalesVision now has a React/TypeScript website and a FastAPI adapter around the existing forecasting services. Its visual reference is [Anaplan](https://www.anaplan.com/), as requested: Inter typography, orange and purple gradient fields, full-width menus, pill actions, product demonstrations, and motion. SalesVision uses its own wording, branding, and measured evidence.

## Run the packaged website

Use Python 3.12 from the project root:

```powershell
py -3.12 -m venv .venv
& .venv\Scripts\python.exe -m pip install -r requirements-web.txt
& .venv\Scripts\python.exe serve_website.py
```

Open http://127.0.0.1:8000. The downloadable project includes the built frontend. For a Git checkout, build the frontend first with Node.js 24:

```powershell
npm.cmd --prefix web ci
npm.cmd --prefix web run build
```

For frontend development, run the Python service on port 8000, then `npm.cmd --prefix web run dev`. Vite proxies `/api` to the Python service. Production serves the frontend and API on the same origin.

## Pages and behavior

| Area | Pages |
|---|---|
| Website | Home, platform, sales forecasting, retail analysis, model comparison, resource library, about, privacy |
| Guides | Getting started, methodology, real-data results, data guide, model guide, downloads |
| Workspace | Overview, datasets, analysis, model comparison, sales forecast, AI insights, reports, forecast history |

The site includes desktop mega menus, searchable page navigation, a mobile menu, a four-step guided walkthrough, workflow tabs, resource search and filters, chart animations, hover feedback, and scroll reveals. Animations respect the system's reduced-motion preference. Charts and forecasts use actual archived example data or live Python results.

## Try the complete workflow

1. Choose **Try the real sample**. The daily UCI source loads without applying cleaning policies.
2. In **Prepare**, retain daily total aggregation, choose **Forward-fill · past values only**, and prepare the dataset. Review the audit. There are 305 observed dates and 69 unknown dates across 374 calendar periods.
3. Open **Model comparison**. Train ARIMA, SARIMA, and Prophet on a 30-period holdout using RMSE. Only genuinely observed targets are scored; simple baselines appear alongside the fitted candidates.
4. Open **Sales forecast**, select SARIMA, and generate 30 future periods. The future dates are relative to the archived source, 10 December 2011 through 8 January 2012.
5. Review **Analysis**, run STL if useful, and generate an optional explanation in **AI insights**. Without a Gemini key, explanations are clearly labelled local analytics.
6. Export processed data, the forecast, an Excel workbook, or an illustrated PDF in **Reports**. Saved executions appear in **Forecast history**, where their stored predictions and reports remain available.

## Local storage and configuration

The launcher listens only on `127.0.0.1`. Active source and analysis state lives in server memory, identified by an HTTP-only session cookie, and expires after an hour of inactivity or a server restart. Saved executions use the existing SQLite history in `outputs/salesvision.sqlite3`. History belongs to this local installation; this version has no account or authorization system. The upload limit defaults to 100 MB. Stop the launcher with Ctrl+C.

`GEMINI_API_KEY`, `GEMINI_MODEL`, `SALESVISION_MAX_UPLOAD_MB`, and `SALESVISION_DATABASE_PATH` use the existing configuration. Gemini receives aggregate computed evidence when configured. Avoid using the local launcher as a public hosted service without adding authentication, isolated persistent storage, resource controls, and deployment configuration.

The original Streamlit application remains available with `python -m streamlit run app.py`.

## Validation

```powershell
npm.cmd --prefix web test
npm.cmd --prefix web run build
& .venv\Scripts\python.exe -m pytest tests -q
& .venv\Scripts\python.exe -m ruff check .
```

The web integration tests exercise independent sessions, upload validation, real preprocessing and model evaluation, forecast generation, stored history, local explanations, and CSV/Excel/PDF exports. The frontend regression test verifies calendar dates in several viewer time zones.

## Navigation and typography

The workspace uses a floating capsule navbar based on the personal portfolio, with an outlined active text link and a two-column mobile Menu disclosure. Source and dataset context remain visible below it. The original Inter Variable font is restored throughout the website, including headings and branding. Decorative sparkle symbols and icon strips are removed.

The latest font request restores Inter Variable; the floating text navbar and decorative-icon cleanup remain.
