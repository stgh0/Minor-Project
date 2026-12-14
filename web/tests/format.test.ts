import assert from 'node:assert/strict';
import test from 'node:test';
import {calendarTime,date} from '../src/lib/format.ts';

test('archived sales periods retain their calendar day in every viewer time zone',()=>{
  const original=process.env.TZ;
  try{
    for(const zone of ['Asia/Kolkata','America/Los_Angeles','Pacific/Auckland','UTC']){
      process.env.TZ=zone;
      for(const value of ['2011-12-10','2011-12-10T00:00:00','2011-12-10T00:00:00Z']){
        assert.equal(date(value,true),'10 Dec 2011');
        assert.equal(calendarTime(value),Date.UTC(2011,11,10));
      }
      assert.equal(date('2012-01-08T00:00:00',true),'8 Jan 2012');
    }
  }finally{process.env.TZ=original;}
});
