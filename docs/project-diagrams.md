# SalesVision project diagrams

These diagrams describe the current React website, FastAPI adapter, and shared Python forecasting services. They were created through Mermaid Chart. The original Streamlit dashboard, experiment CLI, and notebook remain supported.

The use case diagram uses Mermaid flowchart notation: solid associations connect actors to user goals; include links identify required sub-behaviors, and extend links identify optional behavior. The optional Gemini service explains aggregate computed evidence and does not generate numerical forecasts.

## Project Workflow

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Inter, Arial, sans-serif","primaryColor":"#f4f7f7","primaryTextColor":"#0a2f46","primaryBorderColor":"#0a2f46","lineColor":"#4e6878","secondaryColor":"#fff3e8","tertiaryColor":"#efe9f8"},"flowchart":{"curve":"linear"}}}%%
flowchart TD
    Start([Open SalesVision]) --> Load["Upload CSV / Excel<br/>or select an included sample"]
    Load --> Policies["Inspect source and map columns<br/>Choose cleaning, aggregation and missing-period policies"]
    Policies --> Prepare["Prepare data and review audit<br/>Preserve observed values and unknown-target mask"]
    Prepare --> Ready{"Model-input calendar complete?"}
    Ready -- No --> Policies
    Ready -- Yes --> Compare["Evaluate ARIMA, SARIMA and Prophet<br/>Shared chronological holdout; score observed targets only"]
    Prepare -. Optional .-> Analysis["Explore observed sales<br/>and run robust STL seasonality"]
    Compare -. Optional .-> Backtest["Rolling-origin backtesting<br/>within the training partition"]
    Compare --> Review["Review error metrics and naive baselines<br/>Select a successful fitted candidate"]
    Review --> Valid{"A model evaluated successfully?"}
    Valid -- No --> Adjust["Adjust model settings or prepared data"]
    Adjust --> Compare
    Valid -- Yes --> Inputs["Choose horizon and future calendar<br/>Supply known future drivers when required"]
    Inputs --> Refit["Retrain selected model on full history"]
    Refit --> Forecast["Generate future predictions<br/>and individual-period uncertainty intervals"]
    Forecast --> Results["Inspect results and download<br/>CSV, Excel or illustrated PDF"]
    Forecast -. Save enabled .-> History[("SQLite execution history<br/>Forecast points and report snapshot")]
    Forecast -. Explanation requested .-> AI{"Gemini configured and available?"}
    AI -- Yes --> Gemini["Explain aggregate computed evidence<br/>using Gemini"]
    AI -- No --> Local["Labelled local analytics explanation"]
    Gemini --> Results
    Local --> Results
    History --> Revisit["Inspect or compare saved executions<br/>Download stored reports"]
    classDef core fill:#f4f7f7,stroke:#0a2f46,color:#0a2f46;
    classDef choice fill:#fff3e8,stroke:#c06a2d,color:#0a2f46;
    classDef optional fill:#efe9f8,stroke:#8067b8,color:#0a2f46;
    class Load,Policies,Prepare,Compare,Review,Inputs,Refit,Forecast,Results,Revisit core;
    class Ready,Valid,AI choice;
    class Analysis,Backtest,Gemini,Local,History optional;
```

## Use Case Diagram

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Inter, Arial, sans-serif","primaryColor":"#f4f7f7","primaryTextColor":"#0a2f46","primaryBorderColor":"#0a2f46","lineColor":"#4e6878","secondaryColor":"#fff3e8","tertiaryColor":"#efe9f8"},"flowchart":{"curve":"linear"}}}%%
flowchart LR
    Visitor["Website visitor<br/>(primary actor)"]
    Analyst["Analyst / user<br/>(primary actor)"]
    Provider["Gemini service<br/>(optional secondary actor)"]
    subgraph System["SalesVision system"]
        direction TB
        Browse(["Explore platform, guides<br/>and recorded sample results"])
        Load(["Upload sales data<br/>or choose a sample"])
        Prepare(["Map columns, choose policies<br/>and audit preparation"])
        Analyse(["Analyse observed sales<br/>and seasonal patterns"])
        Compare(["Evaluate and compare models"])
        Holdout(["Score one chronological holdout<br/>and inspect naive baselines"])
        Backtest(["Run rolling-origin backtests"])
        Forecast(["Generate a future sales forecast"])
        Refit(["Retrain selected evaluated model<br/>on full history"])
        Explain(["Review a computed<br/>business explanation"])
        AI(["Generate a Gemini explanation"])
        Reports(["Export CSV, Excel<br/>or illustrated PDF reports"])
        History(["Inspect and compare<br/>saved forecast executions"])
    end
    Visitor --- Browse
    Analyst --- Load
    Analyst --- Prepare
    Analyst --- Analyse
    Analyst --- Compare
    Analyst --- Forecast
    Analyst --- Explain
    Analyst --- Reports
    Analyst --- History
    Compare -. "include" .-> Holdout
    Forecast -. "include" .-> Refit
    Backtest -. "extend: folds enabled" .-> Compare
    AI -. "extend: provider available" .-> Explain
    Provider --- AI
    classDef actor fill:#0a2f46,stroke:#0a2f46,color:#ffffff;
    classDef usecase fill:#f4f7f7,stroke:#4e6878,color:#0a2f46;
    classDef optional fill:#efe9f8,stroke:#8067b8,color:#0a2f46;
    class Visitor,Analyst,Provider actor;
    class Browse,Load,Prepare,Analyse,Compare,Holdout,Forecast,Refit,Explain,Reports,History usecase;
    class Backtest,AI optional;
```

## System Architecture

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

Sources: `web/src/App.tsx`, `src/web/app.py`, `src/data`, `src/features/time_features.py`, `src/evaluation`, `src/forecasting`, `src/ai`, `src/reports`, and `src/database/db_manager.py`.
