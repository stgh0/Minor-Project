import type { Dataset, Source } from '../types';
import { savedGoal } from './businessGoals.ts';

export const currencies=['INR','USD','GBP','EUR'];
export function record(value:unknown):Record<string,unknown>{return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};}

export function suggestedCurrency(source:Source):string{
  if(currencies.includes(String(source.metadata.currency)))return String(source.metadata.currency);
  const column=source.columns.find(name=>name.trim().toLowerCase()==='currency');
  if(!column)return '';
  const values=new Set(source.preview.map(row=>String(row[column]??'').trim().toUpperCase()));
  const value=[...values][0];
  return values.size===1&&currencies.includes(value)?value:'';
}

export function dataSettings(source:Source,dataset:Dataset|null){
  const mapping=record(dataset?.metadata.mapping);
  const cleaning=record(dataset?.metadata.cleaning);
  const options=record(dataset?.metadata.aggregation_options);
  const frequency=dataset?.frequency||String(source.quality?.suggested_frequency||'D');
  const window=dataset?.metadata.date_range;
  return {
    business_goal:savedGoal(dataset?.metadata),target_is_units:Boolean(dataset?.metadata.target_is_units),
    date:String(mapping.date??source.mapping.date??''), sales:String(mapping.sales??source.mapping.sales??''),
    quantity:String(mapping.quantity??source.mapping.quantity??''),unit_price:String(mapping.unit_price??source.mapping.unit_price??''),
    derived:dataset?Boolean(!mapping.sales&&mapping.quantity&&mapping.unit_price):Boolean(!source.mapping.sales&&source.mapping.quantity&&source.mapping.unit_price),
    currency:dataset?String(dataset.metadata.currency??''):suggestedCurrency(source),
    group:frequency.startsWith('W')?'week':frequency==='MS'?'month':'day',week_end:frequency.startsWith('W')?frequency:'W-SUN',
    method:String(options.method??'sum'),missing_periods:String(options.missing_periods??'keep'),
    invalid_rows:String(cleaning.invalid_rows??'reject'),duplicates:String(cleaning.duplicates??'keep'),
    missing_sales:String(cleaning.missing_sales??'reject'),negative_sales:String(cleaning.negative_sales??'keep'),
    date_format:String(cleaning.date_format??''),day_first:Boolean(cleaning.day_first),holiday:String(mapping.holiday??''),
    start:Array.isArray(window)?String(window[0]??'').slice(0,10):'',end:Array.isArray(window)?String(window[1]??'').slice(0,10):'',
    drivers:Array.isArray(options.regressors)?options.regressors.filter((value):value is string=>typeof value==='string'):[],
  };
}
