export function chartValue(value:number,currency?:string):string{
  return new Intl.NumberFormat('en-GB',{maximumFractionDigits:2,minimumFractionDigits:0,...(currency&&/^[A-Z]{3}$/.test(currency)?{style:'currency' as const,currency}:{})}).format(value);
}
