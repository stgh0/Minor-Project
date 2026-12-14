# Architecture and diagrams

## System overview

SalesVision combines a React/TypeScript/Vite multipage website with a local FastAPI adapter. The existing Streamlit dashboard, real-data experiment CLI, and notebook use the same Python data, analysis, model, evaluation, report, and explanation services. The website keeps active state in a cookie-bound in-memory session and saves optional execution history in SQLite.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Inter, Arial, sans-serif","primaryColor":"#f4f7f7","primaryTextColor":"#0a2f46","primaryBorderColor":"#0a2f46","lineColor":"#4e6878","secondaryColor":"#fff3e8","tertiaryColor":"#efe9f8"},"flowchart":{"curve":"linear"}}}%%
flowchart TB
    User["Visitor / analyst"]
    subgraph Presentation["Presentation and entry points"]
        Web["React + TypeScript + Vite<br/>Public pages and eight workspace routes"]
        Legacy["Existing Streamlit dashboard<br/>app.py and src/ui"]
        Experiments["Experiment CLI and notebook"]
    end
    User --> Web
    User --> Legacy
    Web <-->|"Same-origin HTTP / JSON<br/>Files and downloads"| API
    subgraph Server["Local application server"]
        API["FastAPI adapter — src/web/app.py<br/>Serves web/dist and /api endpoints"]
        Session["HTTP-only cookie-bound session<br/>Active source, preparation and results in memory"]
        API <--> Session
    end
    subgraph Core["Shared Python services"]
        Data["Data ingestion and preparation<br/>src/data: load, map, validate, clean, aggregate"]
        Analytics["Observed statistics and robust STL<br/>src/features/time_features.py"]
        Evaluation["Chronological evaluation and rolling backtests<br/>src/evaluation"]
        Forecast["Full-history forecasting<br/>src/forecasting/forecast_service.py"]
        Engines["Genuine model engines<br/>statsmodels ARIMA / SARIMAX; Prophet"]
        Insights["Aggregate explanations and local fallback<br/>src/ai"]
        Reports["CSV, Excel and illustrated PDF<br/>src/reports"]
        Repository["Execution and report-snapshot repository<br/>src/database/db_manager.py"]
        Data --> Analytics
        Data --> Evaluation
        Data --> Forecast
        Evaluation --> Engines
        Forecast --> Engines
        Analytics --> Insights
        Evaluation --> Insights
        Forecast --> Insights
        Analytics --> Reports
        Evaluation --> Reports
        Forecast --> Reports
    end
    API --> Core
    Legacy --> Core
    Experiments --> Core
    Sources[("Uploaded CSV / Excel<br/>Included samples and archived experiment files")] --> Data
    Repository <--> SQLite[("SQLite local history<br/>Executions, forecast points and report snapshots")]
    Insights -. "Optional: aggregate computed evidence" .-> Gemini["Google Gemini API"]
    Gemini -. Narrative .-> Insights
    Reports --> Downloads["Downloadable CSV / XLSX / PDF files"]
    API --> Repository
    classDef entry fill:#fff3e8,stroke:#c06a2d,color:#0a2f46;
    classDef service fill:#f4f7f7,stroke:#0a2f46,color:#0a2f46;
    classDef external fill:#efe9f8,stroke:#8067b8,color:#0a2f46;
    class User,Web,Legacy,Experiments entry;
    class API,Session,Data,Analytics,Evaluation,Forecast,Engines,Insights,Reports,Repository service;
    class Sources,SQLite,Gemini,Downloads external;

```

The workflow, use cases, and current architecture are collected in [project diagrams](project-diagrams.md), with editable `.mmd` sources in `docs/diagrams/`.

## Module responsibilities

| Location | Responsibility |
|---|---|
| `web/src/` | Public routes, workspace pages, top navigation, charts, and API client |
| `src/web/app.py` | Same-origin API, temporary sessions, static serving, and shared-service adapter |
| `app.py` | Settings, session navigation, theme, database initialization, user-facing errors |
| `config/settings.py` | Environment/secret configuration and writable application directories |
| `src/data/` | Ingestion, mapping, validation, audited cleaning/filtering, calendar aggregation |
| `src/features/time_features.py` | Observed summaries, rollups, segment/holiday analysis, robust STL |
| `src/forecasting/` | Model configuration, valid calendars/regressors, actual fitting and inference |
| `src/evaluation/` | Date-aligned metrics, chronological holdout, rolling-origin validation, selection |
| `src/visualization/charts.py` | Responsive interactive charts and report images |
| `src/ai/` | Aggregate prompts, official SDK, bounded requests, validated narrative, fallback |
| `src/reports/report_generator.py` | Report snapshots and spreadsheet-safe CSV/Excel/PDF outputs |
| `src/database/db_manager.py` | Transactional executions, points, snapshots, comparison and deletion |
| `src/ui/` | Twelve connected workspaces, controls, cache and active-result checks |
| `src/experiments/retail_experiment.py` | Prespecified UCI experiment, baselines, findings, artifact manifest |
| `src/utils/` | Application errors, JSON/dataframe serialization, secret stripping, logging |

## Level-0 data flow

```mermaid
flowchart TD
    Analyst[Analyst] -->|Files, mappings, explicit policies| System[SalesVision]
    System -->|Observed analysis and measured forecasts| Analyst
    System -->|CSV, Excel and PDF| Exports[Report files]
    System -->|Execution metadata, aggregate snapshots, points| History[(SQLite)]
    History -->|Saved forecasts and report snapshots| System
    System -->|Aggregate computed evidence and optional question| AI[Gemini]
    AI -->|Narrative explanation| System
```

Automatically assembled Gemini evidence contains aggregate analytics. User-entered questions are included in the request; they should describe the available analytics without adding sensitive row-level details.

## Level-1 numerical pipeline

```mermaid
flowchart TD
    Source[Historical source] --> Load[Read, hash and inspect]
    Load --> Validate[Map columns and validate dates/sales]
    Validate --> Clean[Explicit policies and rejection audit]
    Clean --> Filter[Business filters and optional date window]
    Filter --> Calendar[Native or coarser period calendar]
    Calendar --> Observed[Original observations and observed mask]
    Calendar --> Inputs[Explicit modelling series]
    Observed --> EDA[Observed EDA]
    Inputs --> STL[Robust STL diagnostics]
    Inputs --> Split[Chronological split]
    Split --> Train[Training partition]
    Split --> Holdout[Common held-out calendar]
    Train --> Fits[ARIMA / SARIMAX / Prophet fits]
    Train --> Backtest[Earlier rolling-origin folds]
    Fits --> Predictions[Holdout predictions]
    Observed --> Truth[Observed holdout targets]
    Holdout --> Truth
    Predictions --> Metrics[Date-aligned actual errors]
    Truth --> Metrics
    Metrics --> Select[Lowest valid selected metric]
    Select --> Refit[Refit on full historical inputs]
    Inputs --> Refit
    Refit --> Future[Future dates, points and model intervals]
    EDA --> Report[Report context]
    STL --> Report
    Metrics --> Report
    Future --> Report
```

The backtest uses only the earlier training partition. The final holdout determines candidate selection. Final forecasting is a separate full-history fit.

## Main contracts

- **`LoadedDataset`**: original dataframe, filename, byte size, and content SHA-256.
- **`ColumnMapping`, `CleaningOptions`, `AggregationOptions`**: explicit, immutable processing choices.
- **`ProcessedDataset`**: model-input series, original observed series, observed mask, cleaned records, regressors/holidays, quality/audit, rejected records, metadata and fingerprint.
- **`ModelConfig`**: model/order/seasonality/interval/regressor settings and seed.
- **`EvaluationResult`**: shared split boundaries, actual comparison, holdout predictions, configurations, fitting summaries/warnings, optional backtest.
- **`ForecastRun`**: full-history forecast table, execution identity/time, configuration, evaluation references, fitting details, components and warnings.
- **`ReportContext`**: serializable aggregate history and report snapshot. Evaluation, forecast and seasonal calendars must match the dataset context.
- **`InsightResult`**: explanation source/status/time/model and aggregate-context hash; stale explanations are excluded.

Required forecast columns are `date`, `prediction`, `lower`, and `upper`. The model service validates shape, dates, finite values, and interval ordering before use.

## Forecast execution sequence

```mermaid
sequenceDiagram
    participant A as Analyst
    participant U as Streamlit UI
    participant C as Cache
    participant F as Forecast service
    participant R as Report builder
    participant D as SQLite
    A->>U: Select evaluated model and horizon
    A->>U: Generate future forecast
    U->>C: Dataset fingerprint, configuration, horizon, future inputs
    alt Computation not cached
        C->>F: Fit full history and forecast
        F-->>C: Valid numerical ForecastRun
    end
    C-->>U: Numerical computation
    U->>U: New run_id and UTC execution timestamp
    U->>R: Build matching aggregate report snapshot
    opt History saving enabled
        U->>D: Save execution, points and report in one transaction
        D-->>U: Saved identifier
    end
    U-->>A: Forecast, interval chart, downloads and displayed-input caption
```

## State, caching and provenance

Activating a source invalidates processed data and every downstream result. Applying preprocessing invalidates model/forecast/seasonal/explanation/report state. New model evaluation invalidates forecasts, explanations, and reports; new decomposition invalidates explanation/report state. Generating a new forecast also invalidates the current explanation/report.

Active evaluation and forecast checks compare the current dataset fingerprint. Forecast selectors have stable dataset-specific keys and restore their last generated model/horizon after page navigation. A displayed-forecast caption distinguishes an existing result from inputs awaiting regeneration.

Persistent widget helpers deep-copy values into `session_state["control_values"]` before Streamlit removes widgets from an inactive page. Outside forms, change callbacks retain values; form submissions retain their submitted settings. The model-selection multiselect is outside the deferred training form so availability and parameter panels update immediately.

Fingerprint inputs include processing choices and provenance. The original workbook's `source_sha256` is preserved; the loaded derived CSV has a separate `dataset_file_sha256`. UI ingestion records additional source metadata such as upload size, so UI and CLI provenance fingerprints may differ even when numerical inputs and measured metrics agree.

Ancillary uploads retain their original byte hashes. `joined_dataset_sha256` identifies the join separately from original history bytes and includes driver-file identities, including small numeric changes. Snapshot serialization preserves small floats and nanosecond dates; restored metadata, configuration, shape and calendar contracts are validated.

## SQLite ER diagram

```mermaid
erDiagram
    forecasts ||--|{ forecast_points : contains
    forecasts {
        TEXT run_id PK
        TEXT created_at
        TEXT dataset_fingerprint
        TEXT metadata_json
        TEXT model
        TEXT frequency
        INTEGER horizon
        TEXT metrics_json
        TEXT result_reference
        TEXT run_json
        TEXT report_json
    }
    forecast_points {
        TEXT run_id PK,FK
        TEXT forecast_date PK
        REAL prediction
        REAL lower_value
        REAL upper_value
        TEXT point_json
    }
```

- Short-lived connections use foreign keys, a 10-second busy timeout, WAL, transactions, and guaranteed closure.
- Indexes support execution-time and dataset-fingerprint lookups.
- Re-saving an identical execution updates its report snapshot; a conflicting run with the same ID is rejected.
- Refreshing or deleting a saved snapshot invalidates its generated-PDF UI cache.
- Saved comparison requires matching dataset/preprocessing/frequency and intersects the actual future dates.
- Confirmed deletion cascades to points. Current analysis changes do not remove saved history.
- JSON snapshots preserve reproducible aggregate results; secret-named fields are stripped by serialization.

Database initialization errors are typed. The entry point continues with history disabled if persistence is unavailable; it preserves existing database bytes. File-logging failures fall back to server stderr. PDF and Excel share aggregation-aware target definitions and statistic/monthly labels.

## External and persisted boundaries

Raw uploaded files are persisted only when the user selects source saving. SQLite/report snapshots store aggregate historical periods, forecast points, configurations, measured errors and explanations. The original customer-level UCI workbook, API credentials, runtime history, and caches remain outside the portable project archive.

Numerical services work without a Gemini connection. Provider results undergo structured-response and cited-section validation, while deterministic local explanations remain available for classified failure states. This validation is not a formal proof of every generated sentence; explanations should be checked against their displayed evidence.
