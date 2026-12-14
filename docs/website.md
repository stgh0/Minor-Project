# SalesVision website

The React/TypeScript website connects user-uploaded CSV and Excel files to FastAPI and the shared Python forecasting services. The navy palette, Inter typography, floating text navigation, atmospheric public pages, and reduced-motion-aware transitions retain the established design.

## Run locally

Use Python 3.12. Install `requirements-web.txt`, then run `npm --prefix web ci`, `npm --prefix web run build`, and `python serve_website.py`. The website opens at http://127.0.0.1:8000.

## Upload-to-report workflow

1. Open Data and upload your CSV, XLSX, or XLS file. Confirm the date and sales columns, currency, and grouping, then select **Prepare data**. Less common choices are in **More options**.
2. Continue from **Your data is ready** to model comparison. If dates are missing, choose how to handle them. File previews and processing details are optional disclosures, and **Edit settings** restores the saved choices.
3. Compare ARIMA, SARIMA, and Prophet on a common chronological holdout, including simple baselines.
4. Forecast future periods with an evaluated model.
5. Open Reports. A sales-direction recommendation is available immediately. Add stock details to calculate quantities for the same product or common unit.
6. Download forecast CSV, illustrated PDF, or Excel. Inventory recommendations and assumptions appear in PDF/Excel and saved execution snapshots.

## Inventory calculation

Average forecast sales are compared with the recent observed average over the same number of calendar periods. A 10% change provides a directional planning signal. Insufficient observations, negative forecasts, unavailable evaluation evidence, or holdout RMSE above 50% of recent average sales trigger review.

A quantity plan requires total sales per period, stock on hand, inbound units due in the window, safety stock, lead periods, and review periods. Revenue targets require a positive average selling price; units targets require confirmation that the sales column measures units. The forecast must cover lead time plus review window. Expected demand for that window plus user-supplied safety stock gives the target; on-hand plus inbound units gives the stock position. Their positive difference is the suggested order. A stock position more than 20% above target leads to a sell-through recommendation. These thresholds are explicit heuristics, not profit optimization or service-level guarantees. Period interval endpoints are never summed into a joint confidence interval.

## Website boundaries

The website no longer exposes bundled datasets, archived experiment outputs, or their resource/download API routes. Public pages explain the workflow without populated example sales or metrics. Historical test fixtures, notebooks, and the original Streamlit entry point remain in the repository for reproducibility; they are not bundled into the hosted website container.

## Storage and hosting

Temporary workspaces use HTTP-only browser cookies. Saved reports are scoped to the browser that created them. Render free-tier storage is ephemeral, so download reports you need to keep. The frontend runs on Vercel and proxies API requests to Render. Gemini credentials stay in Render environment variables and never in frontend code. See deployment.md for hosting details.
