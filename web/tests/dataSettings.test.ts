import assert from 'node:assert/strict';
import test from 'node:test';
import { dataSettings, suggestedCurrency } from '../src/lib/dataSettings.ts';
import type { Dataset, Source } from '../src/types.ts';

const source={filename:'sales.csv',rows:40,columns:['Date','Sales','Currency'],preview:[{Date:'2026-01-01',Sales:100,Currency:'INR'},{Date:'2026-01-02',Sales:120,Currency:'INR'}],mapping:{date:'Date',sales:'Sales'},metadata:{},quality:{suggested_frequency:'D'}} as unknown as Source;

test('consistent uploaded currency is suggested, mixed or unsupported currencies require a choice',()=>{
  assert.equal(suggestedCurrency(source),'INR');
  assert.equal(suggestedCurrency({...source,preview:[...source.preview,{Currency:'USD'}]}),'');
  assert.equal(suggestedCurrency({...source,preview:[{Currency:'ZZZ'}]}),'');
});

test('editing data retains saved policies, units, calendar, driver columns, and date window',()=>{
  const saved={frequency:'W-FRI',metadata:{currency:'',mapping:{date:'Date',sales:'Sales'},cleaning:{duplicates:'drop',date_format:'%d/%m/%Y',day_first:true},aggregation_options:{method:'sum',missing_periods:'ffill',regressors:['Promotion']},date_range:['2025-01-01','2025-12-31']}} as unknown as Dataset;
  const form=dataSettings(source,saved);
  assert.equal(form.currency,'');
  assert.equal(form.group,'week');
  assert.equal(form.week_end,'W-FRI');
  assert.equal(form.duplicates,'drop');
  assert.equal(form.missing_periods,'ffill');
  assert.deepEqual(form.drivers,['Promotion']);
  assert.equal(form.start,'2025-01-01');
  assert.equal(form.end,'2025-12-31');
  assert.equal(form.day_first,true);
});

test('a new source does not assume the first column is a date or silently fill missing sales',()=>{
  const form=dataSettings({...source,mapping:{},columns:['ID','Amount']},null);
  assert.equal(form.date,'');
  assert.equal(form.sales,'');
  assert.equal(form.missing_periods,'keep');
  assert.equal(form.invalid_rows,'reject');
  assert.equal(form.missing_sales,'reject');
  assert.equal(form.duplicates,'keep');
  assert.equal(form.negative_sales,'keep');
});
