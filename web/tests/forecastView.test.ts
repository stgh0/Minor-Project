import test from 'node:test';
import assert from 'node:assert/strict';
import { forecastEnd, validHorizon } from '../src/lib/forecastView.ts';
test('forecast end respects daily, weekly, and monthly calendars',()=>{
  assert.equal(forecastEnd('2024-02-28','D',2),'2024-03-01');
  assert.equal(forecastEnd('2026-12-13','W-SUN',3),'2027-01-03');
  assert.equal(forecastEnd('2026-12-01','MS',2),'2027-02-01');
});
test('horizon accepts only whole periods within supported limits',()=>{
  assert.equal(validHorizon('366'),366);
  for(const value of ['','0','367','2.4','1e2','-1'])assert.equal(validHorizon(value),null);
});
