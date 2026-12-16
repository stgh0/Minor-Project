import type { Metadata, Source } from '../types';
export type BusinessGoal='sales'|'inventory'|'growth'|'other';
export const businessGoals=[
  {value:'sales',label:'Sales',detail:'How much will I sell?'},
  {value:'inventory',label:'Inventory & stock',detail:'How many items will I need?'},
  {value:'growth',label:'Business growth',detail:'Are my sales likely to grow?'},
  {value:'other',label:'Another metric',detail:'Predict another number in my file.'},
] as const;
export function savedGoal(metadata?:Metadata):BusinessGoal{return businessGoals.some(item=>item.value===metadata?.business_goal)?metadata!.business_goal as BusinessGoal:'sales';}
export function technicalColumn(name:string):boolean{return /^(prediction|business_prediction|predicted|forecast|lower|upper|yhat(_lower|_upper)?|error|absolute_error|percentage_error|is_observed|model_input)$/i.test(name)||/^component_/i.test(name);}
export function goalColumns(source:Source,goal:BusinessGoal){
  const columns=(source.target_columns||[]).filter(column=>!technicalColumn(column.name));
  const preferred=goal==='inventory'?'units':goal==='other'?'metric':'revenue';
  return [...columns].sort((a,b)=>Number(b.kind===preferred)-Number(a.kind===preferred));
}
export function chooseTarget(source:Source,goal:BusinessGoal,current=''){
  const columns=goalColumns(source,goal);const preferred=goal==='inventory'?'units':goal==='other'?'metric':'revenue';
  const existing=columns.find(column=>column.name===current);
  if(existing&&(goal==='other'||existing.kind===preferred))return existing.name;
  return columns.find(column=>column.kind===preferred)?.name||(goal==='inventory'?'':existing?.name||columns[0]?.name||'');
}
export function businessTitle(metadata:Metadata):string{
  const goal=savedGoal(metadata);
  return goal==='inventory'?'Stock demand':goal==='growth'?'Sales growth outlook':goal==='other'?'Business metric forecast':'Sales forecast';
}

export function requiresOriginalData(source:Source):boolean{
  return Boolean(source.forecast_export||(Array.isArray(source.target_columns)&&!goalColumns(source,'other').length&&source.columns.some(technicalColumn)));
}
export function validRecordedColumn(source:Source,name:string):boolean{
  return goalColumns(source,'other').some(column=>column.name===name);
}
