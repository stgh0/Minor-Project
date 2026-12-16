# SalesVision website

The React/TypeScript website connects user-uploaded CSV and Excel files to FastAPI and the shared Python forecasting services. The navy palette, Inter typography, floating text navigation, atmospheric public pages, and reduced-motion-aware transitions retain the established design.

## Run locally

Use Python 3.12. Install `requirements-web.txt`, then run `npm --prefix web ci`, `npm --prefix web run build`, and `python serve_website.py`. The website opens at http://127.0.0.1:8000.

## Upload-to-report workflow

The workspace presents four numbered steps:

1. **Upload file** (`/workspace`): choose or drop a CSV, XLSX, or XLS file, then continue to data setup.
2. **Choose data** (`/workspace/data`): match the date and target columns, choose currency or units and daily/weekly/monthly grouping, and optionally filter the available product, store, or other scope. Quantity × price can supply the target. Select **Check data**, resolve missing dates explicitly, then continue from **Your data is ready**. Preview, cleaning, date parsing, holidays, external inputs, and processing details use disclosures; **Edit settings** restores saved choices.
3. **Forecast** (`/workspace/forecast`): choose a model or the recommended automatic comparison, set a horizon of 1–366 calendar periods, and select **Generate forecast**. The end date and a warning for horizons longer than the past test remain visible. The optional model range level is 80%, 90%, or 95%; this setting is separate from measured accuracy.
4. **Results** (`/workspace/results`): read totals, dates, a large forecast chart, and measured past-test evidence. **Detailed stats**, **Past test**, **Inventory**, and **Downloads** expose the remaining results. Charts support a date slider for exact values and a choice of recent or full history. The Inventory view starts with a sales-direction recommendation; add matching stock details for a quantity plan. Downloads provide forecast CSV, illustrated PDF, and detailed Excel. PDF/Excel and saved execution snapshots include the available test evidence, inventory recommendation, and assumptions.

Advanced model settings, rolling tests, analysis, AI explanations, reports, and saved history remain reachable from the guided flow.

## Forecast evidence and limits

The guided flow requires a model-ready calendar of at least 16 periods and at least two genuine observations in the recent test window. The default test and suggested forecast length are the smaller of roughly one fifth of the calendar, the history left after retaining 14 training periods, and 30 days, 12 weeks, or 6 months (with a two-period minimum). Model availability also depends on training length and the seasonal period. Automatic selection ranks successfully fitted available ARIMA, SARIMA, and Prophet candidates by the smallest holdout MAE, then refits the winner on all history. A manually chosen candidate is tested before its full-history fit. Advanced configuration is available separately.

The chronological test hides the latest calendar periods from training. Error metrics score only finite predictions paired with genuine observed targets; values filled for model fitting are not treated as observations. MAE is the mean absolute prediction error, RMSE is the square root of mean squared error, and bias is mean prediction minus actual. All three retain the target's units. Coverage is the count of observed actuals between their period bounds divided by the number of scored observations with bounds. The display includes both counts and the resulting percentage, separately from the nominal model range level. A single test window, especially fewer than ten observations, provides limited evidence; choosing its winner does not establish future accuracy. Longer requested horizons are explicitly marked as beyond the tested distance. Model ranges depend on their assumptions and do not guarantee future coverage; period endpoints are never summed into a range for the forecast total.

Detailed statistics use observed values, excluding unknown periods: median, 10th and 90th percentiles, population standard deviation, zero/negative counts, extrema, monthly groups, and daily weekday averages. Recent change compares two equally sized calendar windows only when both are fully observed and the earlier average is positive. With average aggregation, summing predicted periods is labelled a sum of predicted averages rather than a sales quantity total. Inventory quantity planning requires total aggregation and compatible units.

## Inventory calculation

Average forecast sales are compared with the recent observed average over the same number of calendar periods. A 10% change provides a directional planning signal. Insufficient observations, negative forecasts, unavailable evaluation evidence, or holdout RMSE above 50% of recent average sales trigger review.

A quantity plan requires total sales per period, stock on hand, inbound units due in the window, safety stock, lead periods, and review periods. Revenue targets require a positive average selling price; units targets require confirmation that the sales column measures units. The forecast must cover lead time plus review window. Expected demand for that window plus user-supplied safety stock gives the target; on-hand plus inbound units gives the stock position. Their positive difference is the suggested order. A stock position more than 20% above target leads to a sell-through recommendation. These thresholds are explicit heuristics, not profit optimization or service-level guarantees. Period interval endpoints are never summed into a joint confidence interval.

## Website boundaries

The website no longer exposes bundled datasets, archived experiment outputs, or their resource/download API routes. Public pages explain the workflow without populated example sales or metrics. Historical test fixtures, notebooks, and the original Streamlit entry point remain in the repository for reproducibility; they are not bundled into the hosted website container.

## Storage and hosting

Temporary workspaces use HTTP-only browser cookies. Saved reports are scoped to the browser that created them. Render free-tier storage is ephemeral, so download reports you need to keep. The frontend runs on Vercel and proxies API requests to Render. Gemini credentials stay in Render environment variables and never in frontend code. See deployment.md for hosting details.

## Business goals and chart inspection

Data setup begins with Sales, Inventory & stock, Business growth, or Another metric. Matching uses numeric recorded columns; generated prediction/range/component columns and stock-balance snapshots are excluded from demand targets. A forecast-only export prompts upload of the original observations. Inventory forecasts require total units sold per period; an ambiguously named column needs confirmation that it counts sold units, and currency is cleared. Current stock and incoming units are supplied in the Inventory result view for quantity planning.

Growth compares the mean of the first N future periods with the mean of the latest N historical periods, where N is the smaller of the horizon and available calendar history. Missing observed values or a nonpositive historical average prevent a growth percentage. A shorter comparison is labelled explicitly. Sales growth does not establish profit growth. The comparison is saved in report snapshots and included in PDF and Excel.

Charts show a floating date/value/range tooltip at the pointer, selected point markers, and full values with up to two decimal places. The date slider remains available for keyboard inspection. Tooltip labels preserve missing observations and do not replace them with zero.

Forecast-input recovery also covers partial exports that contain only predictions or model components. Invalid saved target mappings are replaced with recorded columns; derived quantity/price inputs use the same allowed columns. If preparation rejects a generated input, the client refreshes workspace state and shows the upload recovery panel instead of leaving an obsolete selection in place.

## One workspace interface

The four-step workspace is the canonical interface. Model tuning and forecasts using tested configurations live under the collapsed Advanced settings section of Forecast. Detailed statistics include optional deeper analysis; AI insights, inventory advice, and all downloads share the Results views. Reports is a shortcut to Results / Downloads, and History retains the same shell and progress steps.

Both host redirects and client routing send legacy `/workspace/models`, `/workspace/analysis`, `/workspace/insights`, `/workspace/reports`, and `/workspace/forecast/advanced` addresses redirect to the corresponding guided step or view. Public navigation uses the same destinations. There is no separate overview or report landing page.

A build emits `version.json` matching its embedded release identifier. Open workspace tabs check it on focus/visibility and periodically, then offer Refresh website when a newer build is available. Running model work disables that button. Existing tabs loaded before this mechanism need one manual refresh. Vercel revalidates workspace documents and never caches the release manifest.
