export const forecastSteps=[{to:'/workspace',name:'Upload file'},{to:'/workspace/data',name:'Choose data'},{to:'/workspace/forecast',name:'Forecast'},{to:'/workspace/results',name:'Results'}];
export const legacyWorkspaceRoutes=[
  {path:'models',to:'/workspace/forecast'},
  {path:'analysis',to:'/workspace/results?view=details'},
  {path:'insights',to:'/workspace/results?view=insights'},
  {path:'reports',to:'/workspace/results?view=downloads'},
  {path:'forecast/advanced',to:'/workspace/forecast?settings=final'},
];
export const resultViews=[{label:'Summary',value:'summary'},{label:'Detailed stats',value:'details'},{label:'Past test',value:'test'},{label:'Inventory',value:'inventory'},{label:'AI insights',value:'insights'},{label:'Downloads',value:'downloads'}] as const;
export function resultView(value:string|null):string{return resultViews.find(view=>view.value===value)?.label||'Summary';}
export function workspaceSection(pathname:string,search:string):string{
  if(pathname==='/workspace/history')return 'history';
  if(pathname==='/workspace/results')return new URLSearchParams(search).get('view')==='downloads'?'reports':'results';
  return 'new';
}
export function forecastStep(pathname:string):number{
  if(pathname==='/workspace/data')return 1;
  if(pathname.startsWith('/workspace/forecast'))return 2;
  if(pathname==='/workspace/results'||pathname==='/workspace/history')return 3;
  return 0;
}
