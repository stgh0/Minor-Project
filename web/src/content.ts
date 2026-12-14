export const resources=[
  {slug:'getting-started',title:'Your first forecast, from start to finish',category:'Guides',description:'Upload your sales history, choose your policies, compare models, and export a forecast.',time:'6 min read'},
  {slug:'methodology',title:'Understand what goes into every forecast',category:'Research',description:'Chronological holdouts, missing observations, uncertainty intervals, and the metrics that matter.',time:'8 min read'},
  {slug:'inventory-guide',title:'Turn a forecast into your next stock decision',category:'Guides',description:'Know when to replenish, hold steady, or sell through excess stock, with your assumptions in view.',time:'5 min read'},
  {slug:'data-guide',title:'Bring your sales data into focus',category:'Guides',description:'Supported files, column mapping, returns, duplicates, aggregation, and missing-period policies.',time:'5 min read'},
  {slug:'model-guide',title:'Choose the model that fits the question',category:'Guides',description:'A practical introduction to ARIMA, SARIMA, and Prophet, with their strengths and limitations.',time:'7 min read'},
  {slug:'reporting-guide',title:'Keep the forecast and the decision together',category:'Guides',description:'Download your results, inventory recommendation, and assumptions as PDF and Excel reports.',time:'4 min read'},
];
export const solutions={
  forecasting:{title:'Make your next sales plan a better-informed one.',description:'Turn a chronological sales history into a measured forecast, with transparent assumptions and room for uncertainty.',heading:'From what happened to what could happen next.',body:'SalesVision connects preparation, evaluation, and full-history retraining. Compare approaches before choosing a model, then keep its raw predictions and uncertainty intervals together.',mode:'forecast' as const,points:['Daily, anchored weekly, and monthly horizons','Explicit handling of returns and unknown dates','CSV, Excel, and illustrated PDF reports']},
  retail:{title:'See the patterns behind your retail sales.',description:'Bring recorded revenue, returns, and seasonal patterns into one connected view of your business.',heading:'A useful view starts with honest data.',body:'Inspect the source before you model it. Keep refunds and unknown dates visible, choose your aggregation, and explore the repeating patterns supported by your history.',mode:'analysis' as const,points:['Direct sales or revenue derived from quantity × unit price','Store, department, and category analysis when supplied','Robust STL decomposition with sufficient history']},
  'model-comparison':{title:'Let the evidence choose your forecasting model.',description:'Evaluate genuine ARIMA, SARIMA, and Prophet models against the same chronological holdout.',heading:'A fair comparison, with the details in view.',body:'Select an error metric, inspect genuine observed targets, and review rolling-origin folds within the training history. Compare against simple baselines before making a decision.',mode:'comparison' as const,points:['MAE, RMSE, MAPE, and sMAPE','Imputed targets excluded from scoring','Actual-versus-predicted results and fitted configurations']},
};
export const searchPages=[
  {title:'Resource library',description:'Browse all guides, research, and downloads',to:'/resources'},
  {title:'Platform overview',description:'One connected forecasting workflow',to:'/platform'},
  {title:'Sales forecasting',description:'Forecast future sales with uncertainty',to:'/solutions/forecasting'},
  {title:'Retail analysis',description:'Explore recorded revenue and seasonality',to:'/solutions/retail'},
  {title:'Model comparison',description:'ARIMA, SARIMA, Prophet, and error metrics',to:'/solutions/model-comparison'},
  ...resources.map(item=>({title:item.title,description:item.description,to:`/resources/${item.slug}`})),
  {title:'About SalesVision',description:'An academic project grounded in real evidence',to:'/about'},
  {title:'Data and privacy',description:'Processing, temporary sessions, saved history, and optional Gemini',to:'/privacy'},
  {title:'Workspace overview',description:'Your active dataset, observed sales, and forecast evidence',to:'/workspace'},
  {title:'Datasets workspace',description:'Upload CSV or Excel and prepare data',to:'/workspace/data'},
  {title:'Analysis workspace',description:'Historical trends, seasonal decomposition, and supplied segments',to:'/workspace/analysis'},
  {title:'Compare forecasting models',description:'Evaluate ARIMA, SARIMA, Prophet, holdout errors, and baselines',to:'/workspace/models'},
  {title:'Forecast workspace',description:'Run a full-history forecast',to:'/workspace/forecast'},
  {title:'AI insights',description:'Computed explanations with optional Gemini or local analytics',to:'/workspace/insights'},
  {title:'Reports and exports',description:'Download processed CSV, forecast CSV, Excel, and illustrated PDF',to:'/workspace/reports'},
  {title:'Forecast history',description:'Review your saved executions',to:'/workspace/history'},
];
