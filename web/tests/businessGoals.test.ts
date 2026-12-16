import test from 'node:test';
import assert from 'node:assert/strict';
import { businessTitle, chooseTarget, goalColumns, savedGoal, requiresOriginalData, validRecordedColumn } from '../src/lib/businessGoals.ts';
import { chartValue } from '../src/lib/chartValues.ts';
import type { Source } from '../src/types.ts';
const source={target_columns:[{name:'Revenue',label:'Revenue',kind:'revenue'},{name:'UnitsSold',label:'Units sold',kind:'units'},{name:'prediction',label:'Prediction',kind:'metric'}]} as Source;
test('business goals choose compatible recorded values, not generated outputs',()=>{
  assert.equal(chooseTarget(source,'sales'),'Revenue');
  assert.equal(chooseTarget(source,'inventory','Revenue'),'UnitsSold');
  assert.equal(chooseTarget(source,'growth'),'Revenue');
  assert.ok(!goalColumns(source,'other').some(column=>column.name==='prediction'));
  assert.equal(chooseTarget({target_columns:[source.target_columns![0]]} as Source,'inventory'),'');
  assert.equal(savedGoal({business_goal:'inventory'}),'inventory');
  assert.equal(savedGoal({business_goal:'invalid'}),'sales');
  assert.equal(businessTitle({business_goal:'inventory'}),'Stock demand');
});
test('hover values keep useful precision and full readable amounts',()=>{
  assert.equal(chartValue(659904.23),'659,904.23');
  assert.equal(chartValue(0),'0');
  assert.equal(chartValue(-24.5,'USD'),'-US$24.5');
});

test('stale generated selections and partial reports lead to upload recovery',()=>{
  assert.equal(validRecordedColumn(source,'prediction'),false);
  assert.equal(validRecordedColumn(source,'Revenue'),true);
  assert.equal(requiresOriginalData({columns:['date','component_trend'],target_columns:[]} as Source),true);
  assert.equal(requiresOriginalData({...source,columns:['Date','Revenue','prediction']} as Source),false);
});
