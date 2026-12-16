# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The existing repository is a college minor project. The website serves people exploring that project and users preparing sales data, comparing forecasting models, and exporting results. No commercial customers or enterprise deployment are claimed.

## Product Purpose

SalesVision turns CSV and Excel sales history into audited processing, observed-data analysis, chronological model evaluation, full-history forecasts, optional aggregate explanations, and downloadable reports.

## Operating Context

The user requested a multipage website copying the visual design and animations of https://www.anaplan.com/. The running reference was inspected on 14 December 2026. The website must also provide a usable workspace backed by the existing Python services.

## Capabilities and Constraints

Retain ARIMA, SARIMA, Prophet, explicit missing-period policies, daily/weekly/monthly calendars, report exports, and SQLite history. The website accepts user uploads; bundled input loaders, archived example outputs, and their download routes are removed at the user's request. Reports automatically include a sales-direction recommendation after forecasting. Matching stock and unit assumptions enable a replenishment, hold, or sell-through plan. Gemini remains optional and never generates numerical forecasts. Keep the existing Streamlit entry point available.

## Brand Commitments

The name is SalesVision. Anaplan supplies the requested visual reference: large navy typography, orange and purple atmospheric gradients, pill-shaped actions, full-width menus, product visuals, scroll reveals, tabs, carousels, and a navy footer. Use SalesVision's own wording and evidence; do not imply affiliation with Anaplan or borrow its customer claims.

## Evidence on Hand

`data/sample/uci_online_retail_daily.csv`, its provenance metadata, the executed artifacts in `outputs/experiments/uci_daily/`, existing documentation and tests, and the original Python services. No customer testimonials, commercial pricing, or company news are supplied.

## Product Principles

- Numerical claims come from the Python services or labelled archived experiment.
- Users explicitly choose cleaning and imputation policies.
- Navigation, motion, and responsive behavior support the working product.
- Use real routes, useful interactions, and accessible controls.

The Data page uses an upload-to-setup flow with four basic choices: date, sales, currency, and grouping. Preview, cleaning, date parsing, holidays, external inputs, and processing details use disclosure. Unknown dates require an explicit choice before a model-ready result; settings persist on edit.

## Confirmed navigation and typography

On 14 December 2026 the user requested the personal portfolio’s floating top navbar instead of the workspace sidebar, matching the SalesVision home page theme. Inter Variable is restored for website headings and branding at the user’s latest request. Body copy and dense data retain Inter for legibility. Decorative sparkle glyphs and navigation/feature icon strips are removed; navigation uses text labels.

The latest font request restores Inter Variable; the floating text navbar and decorative-icon cleanup remain.

The guided forecasting workspace follows four steps: upload a file; choose the date, target, calendar, units, and available scope; choose a model and horizon; then read results. Automatic selection uses the lowest MAE on a recent chronological holdout among available candidates, followed by a full-history fit. Large charts include exact-value inspection, and results separate summary, detailed observed-data statistics, past-test errors and interval coverage, inventory, and downloads. Filled targets are excluded from scoring and descriptive statistics. A nominal model range level is distinct from measured coverage; one past test does not guarantee future accuracy, and horizons beyond the tested distance are labelled. Period ranges do not define a range for the forecast total. Average aggregation is labelled explicitly, and stock quantities require total aggregation with compatible units.

The user-facing goal choices are Sales, Inventory & stock, Business growth, and Another metric. File columns are matched underneath these goals; generated forecast components are not treated as recorded business data. Growth is a labelled, equal-window sales comparison. Direct graph tooltips show the selected date, recorded amount, prediction, and period range.

The user confirmed the four-step workspace shown in their second screenshot as the single interface. Advanced tools are embedded in that flow, legacy addresses redirect to it, and loaded tabs offer a refresh when the deployed release changes.
