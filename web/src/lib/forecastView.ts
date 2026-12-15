import { calendarTime } from './format.ts';
export function forecastEnd(last:string,frequency:string,horizon:number):string{
  const result=new Date(calendarTime(last));
  if(frequency==='MS'){result.setUTCDate(1);result.setUTCMonth(result.getUTCMonth()+horizon);}
  else result.setUTCDate(result.getUTCDate()+horizon*(frequency.startsWith('W')?7:1));
  return result.toISOString().slice(0,10);
}
export function validHorizon(value:string,maximum=366):number|null{
  if(!/^\d+$/.test(value))return null;const n=Number(value);return n>=1&&n<=maximum?n:null;
}
