export const money = (value:number, currency='GBP', compact=false) => new Intl.NumberFormat('en-GB',{style:'currency',currency:currency||'GBP',maximumFractionDigits:compact?2:0,...(compact?{notation:'compact' as const}:{})}).format(value);
export const number = (value:number, digits=0) => new Intl.NumberFormat('en-GB',{maximumFractionDigits:digits}).format(value);
// A sales period is a calendar date, independent of the viewer's time zone.
export const calendarTime = (value:string) => Date.parse(`${value.slice(0,10)}T00:00:00Z`);
export const date = (value:string, short=false) => new Intl.DateTimeFormat('en-GB',{day:'numeric',month:short?'short':'long',year:'numeric',timeZone:'UTC'}).format(calendarTime(value));
export const metric = (value:unknown, name='') => typeof value==='number' ? ['MAPE','sMAPE'].includes(name) ? `${value.toFixed(2)}%` : number(value,2) : value==null?'—':String(value);
export const totalForecast = (points:{prediction:number}[]) => points.reduce((sum,p)=>sum+p.prediction,0);
export const sales = (value:number,currency?:string,compact=false) => {
  if(currency&&/^[A-Z]{3}$/.test(currency)){try{return money(value,currency,compact);}catch{/* Unspecified source units fall through. */}}
  return new Intl.NumberFormat('en-GB',{maximumFractionDigits:compact?2:0,...(compact?{notation:'compact' as const}:{})}).format(value);
};
