import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ForecastPoint, HistoryPoint, Row } from '../types';
import { chartValue } from '../lib/chartValues';
import { calendarTime, date, metric, money, sales } from '../lib/format';

const COLOURS=['#0a657e','#f18c45','#7962b5'];
export function SalesChart({history,forecast=[],compact=false,label='Observed sales and future forecast',height=420,rangeLabel='Model prediction range',currency}:{history:HistoryPoint[];forecast?:ForecastPoint[];compact?:boolean;label?:string;height?:number;rangeLabel?:string;currency?:string}){
  const id=useId().replaceAll(':','');const reduce=useReducedMotion();const container=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(768);const [selected,setSelected]=useState<number|null>(null);const [hover,setHover]=useState<{x:number;y:number}|null>(null);
  useEffect(()=>{if(!container.current)return;const observer=new ResizeObserver(entries=>{setWidth(Math.max(240,entries[0].contentRect.width));});observer.observe(container.current);return()=>observer.disconnect();},[history.length>0||forecast.length>0]);
  const actualHeight=compact?height:Math.max(300,width<500?Math.min(height,370):height);
  const chart=useMemo(()=>{
    const valid=history.filter(p=>p.sales!==null&&Number.isFinite(p.sales));
    const times=[...history.map(p=>calendarTime(p.date)),...forecast.map(p=>calendarTime(p.date))];
    const values=[...valid.map(p=>p.sales as number),...forecast.flatMap(p=>[p.prediction,p.lower,p.upper])].filter(Number.isFinite);
    if(!times.length||!values.length)return null;
    const left=compact?8:64,right=width-16,top=24,bottom=actualHeight-42;
    const minT=Math.min(...times),maxT=Math.max(...times),minY=Math.min(0,...values),peak=Math.max(0,...values),maxY=peak+Math.max(peak-minY,1)*.08;
    const x=(d:string)=>left+(calendarTime(d)-minT)/(maxT-minT||1)*(right-left);
    const y=(v:number)=>bottom-(v-minY)/(maxY-minY||1)*(bottom-top);
    let active=false;let observed='';
    const intervals=history.slice(1).map((p,i)=>calendarTime(p.date)-calendarTime(history[i].date)).sort((a,b)=>a-b);
    const typical=intervals[Math.floor(intervals.length/2)]||86400000;
    history.forEach((p,i)=>{if(p.sales===null||!Number.isFinite(p.sales)){active=false;return;}if(i&&calendarTime(p.date)-calendarTime(history[i-1].date)>typical*1.8)active=false;observed+=`${active?'L':'M'}${x(p.date).toFixed(2)},${y(p.sales).toFixed(2)} `;active=true;});
    const predicted=forecast.map((p,i)=>`${i?'L':'M'}${x(p.date)},${y(p.prediction)}`).join(' ');
    const area=forecast.length?`${forecast.map((p,i)=>`${i?'L':'M'}${x(p.date)},${y(p.upper)}`).join(' ')} ${[...forecast].reverse().map(p=>`L${x(p.date)},${y(p.lower)}`).join(' ')} Z`:'';
    const ticks=Array.from({length:5},(_,i)=>minY+(maxY-minY)*i/4);
    const tickCount=width<500?3:5;const dates=Array.from({length:tickCount},(_,i)=>new Date(minT+(maxT-minT)*i/(tickCount-1)));
    const merged=new Map<string,{date:string;sales?:number|null;prediction?:number;lower?:number;upper?:number}>();
    history.forEach(p=>merged.set(p.date.slice(0,10),{date:p.date,sales:p.sales}));forecast.forEach(p=>merged.set(p.date.slice(0,10),{...merged.get(p.date.slice(0,10)),...p}));
    const points=[...merged.values()].sort((a,b)=>calendarTime(a.date)-calendarTime(b.date));
    return {left,right,top,bottom,x,y,observed,predicted,area,ticks,dates,points,shortDates:maxT-minT<15552000000};
  },[history,forecast,compact,width,actualHeight]);
  if(!chart)return <div className="chart-empty">Upload and prepare data to see the chart.</div>;
  const activeIndex=Math.min(selected??chart.points.length-1,chart.points.length-1);const point=chart.points[activeIndex];
  return <div ref={container} className={`sales-chart ${compact?'compact':'readable-chart'}`}>
    <div className="chart-plot"><svg viewBox={`0 0 ${width} ${actualHeight}`} role="img" aria-label={label} onPointerMove={event=>{if(compact)return;const rect=event.currentTarget.getBoundingClientRect();const px=(event.clientX-rect.left)/rect.width*width;let best=0;chart.points.forEach((p,index)=>{if(Math.abs(chart.x(p.date)-px)<Math.abs(chart.x(chart.points[best].date)-px))best=index;});setSelected(best);setHover({x:px,y:(event.clientY-rect.top)/rect.height*actualHeight});}} onPointerLeave={()=>setHover(null)}>
      <title>{label}</title><desc>Teal shows recorded values; orange shows predictions. Hover or touch the chart for date and values, or use the date slider.</desc>
      <defs><linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8d7ac9" stopOpacity=".32"/><stop offset="100%" stopColor="#8d7ac9" stopOpacity=".08"/></linearGradient></defs>
      {chart.ticks.map((tick,i)=><g key={i}><line x1={chart.left} x2={chart.right} y1={chart.y(tick)} y2={chart.y(tick)} stroke="#dce5e8" strokeWidth="1"/>{!compact&&<text x={chart.left-10} y={chart.y(tick)+5} textAnchor="end" fill="var(--muted)" fontSize="13">{new Intl.NumberFormat('en-GB',{notation:'compact',maximumFractionDigits:1}).format(tick)}</text>}</g>)}
      {chart.area&&<path d={chart.area} fill={`url(#fill-${id})`}/>}
      <motion.path d={chart.observed} fill="none" stroke="#0b6b85" strokeWidth={compact?2.2:2.6} strokeLinejoin="round" initial={reduce?false:{pathLength:0}} animate={{pathLength:1}} transition={{duration:.7,ease:'easeOut'}}/>
      {chart.predicted&&<path d={chart.predicted} fill="none" stroke="#d66a21" strokeWidth="2.8" strokeDasharray="7 4"/>}
      {forecast.length===1&&<g><line x1={chart.x(forecast[0].date)} x2={chart.x(forecast[0].date)} y1={chart.y(forecast[0].lower)} y2={chart.y(forecast[0].upper)} stroke="#8067b8" strokeWidth="4"/><line x1={chart.x(forecast[0].date)-7} x2={chart.x(forecast[0].date)+7} y1={chart.y(forecast[0].lower)} y2={chart.y(forecast[0].lower)} stroke="#8067b8" strokeWidth="2"/><line x1={chart.x(forecast[0].date)-7} x2={chart.x(forecast[0].date)+7} y1={chart.y(forecast[0].upper)} y2={chart.y(forecast[0].upper)} stroke="#8067b8" strokeWidth="2"/><circle cx={chart.x(forecast[0].date)} cy={chart.y(forecast[0].prediction)} r="5" fill="#d66a21" stroke="white" strokeWidth="2"/></g>}
      {!compact&&(hover||selected!==null)&&point&&<line x1={chart.x(point.date)} x2={chart.x(point.date)} y1={chart.top} y2={chart.bottom} stroke="#6a8090" strokeDasharray="3 4"/>}
      {!compact&&(hover||selected!==null)&&point?.sales!=null&&<circle cx={chart.x(point.date)} cy={chart.y(point.sales)} r="5" fill="#0b6b85" stroke="white" strokeWidth="2"/>}
      {!compact&&(hover||selected!==null)&&point?.prediction!=null&&<circle cx={chart.x(point.date)} cy={chart.y(point.prediction)} r="5" fill="#d66a21" stroke="white" strokeWidth="2"/>}
      {chart.dates.map((tick,i)=><text key={i} x={chart.left+(chart.right-chart.left)*i/(chart.dates.length-1)} y={actualHeight-12} textAnchor={i===0?'start':i===chart.dates.length-1?'end':'middle'} fill="var(--muted)" fontSize={compact?'10':'13'}>{tick.toLocaleDateString('en-GB',chart.shortDates?{day:'numeric',month:'short',timeZone:'UTC'}:{month:'short',year:'2-digit',timeZone:'UTC'})}</text>)}
    </svg>
    {!compact&&hover&&point&&<div className="chart-hover-tooltip" role="tooltip" aria-hidden="true" style={{left:Math.max(8,Math.min(hover.x+16,width-Math.min(260,width-16)-8)),top:Math.max(8,Math.min(hover.y+16,actualHeight-185))}}><strong>{date(point.date,true)}</strong>{point.sales!=null&&<div><span>Recorded</span><b>{chartValue(point.sales,currency)}</b></div>}{point.prediction!=null&&<div><span>Predicted</span><b>{chartValue(point.prediction,currency)}</b></div>}{point.lower!=null&&point.upper!=null&&<div className="tooltip-range"><span>{rangeLabel}</span><b>{chartValue(point.lower,currency)} – {chartValue(point.upper,currency)}</b></div>}{point.sales==null&&point.prediction==null&&<div>No recorded value</div>}</div>}
    </div>
    {!compact&&<><div className="chart-legend"><span><i style={{background:'#0b6b85'}}/>Actual</span>{forecast.length>0&&<><span><i style={{background:'#d66a21'}}/>Predicted</span><span><i style={{background:'#c6bae8'}}/>{rangeLabel}</span></>}</div><div className="chart-inspector"><label><span>Inspect date</span><input type="range" min="0" max={chart.points.length-1} value={activeIndex} onChange={event=>setSelected(Number(event.target.value))} aria-label={`Inspect ${label}`} aria-valuetext={point?`${date(point.date,true)}${point.sales!=null?`, actual ${sales(point.sales,currency)}`:''}${point.prediction!=null?`, predicted ${sales(point.prediction,currency)}, range ${sales(point.lower!,currency)} to ${sales(point.upper!,currency)}`:''}`:''}/></label>{point&&<div className="chart-values"><strong>{date(point.date,true)}</strong>{point.sales!=null&&<span>Actual: <b>{sales(point.sales,currency)}</b></span>}{point.prediction!=null&&<span>Predicted: <b>{sales(point.prediction,currency)}</b></span>}{point.lower!=null&&point.upper!=null&&<span>Range: {sales(point.lower,currency)} – {sales(point.upper,currency)}</span>}</div>}</div></>}
  </div>;
}
export function ModelBars({rows,metricName='RMSE',selected}:{rows:Row[];metricName?:string;selected?:string}){
  const successes=rows.filter(row=>typeof row[metricName]==='number');const max=Math.max(...successes.map(row=>Number(row[metricName])),1);
  return <div className="model-bars">{successes.map((row,index)=><div className={`model-bar-row ${selected===row.Model?'selected':''}`} key={String(row.Model)}><span>{String(row.Model||row.Baseline)}</span><div><motion.span initial={{scaleX:0}} whileInView={{scaleX:1}} viewport={{once:true}} transition={{duration:.8,delay:index*.1}} style={{width:`${Number(row[metricName])/max*100}%`,background:COLOURS[index%3]}}/></div><strong>{metric(row[metricName],metricName)}</strong></div>)}</div>;
}
export function DataTable({rows,columns,limit=30,caption}:{rows:Row[];columns?:string[];limit?:number;caption?:string}){
  if(!rows.length)return <p className="muted">No rows to display.</p>;
  const keys=columns||Object.keys(rows[0]);
  return <div className="table-scroll" tabIndex={0} aria-label={caption||'Data table'}><table>{caption&&<caption>{caption}</caption>}<thead><tr>{keys.map(key=><th key={key} scope="col">{key.replaceAll('_',' ')}</th>)}</tr></thead><tbody>{rows.slice(0,limit).map((row,i)=><tr key={i}>{keys.map(key=><td key={key}>{typeof row[key]==='number'?metric(row[key]):row[key]===null?'—':String(row[key])}</td>)}</tr>)}</tbody></table>{rows.length>limit&&<p className="table-note">Showing {limit} of {rows.length} rows. Downloads include the full result.</p>}</div>;
}
export function Metric({label,value,detail}:{label:string;value:string;detail?:string}){return <div className="metric"><span>{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>;}
export function ForecastTotal({points}:{points:ForecastPoint[]}){return <strong>{money(points.reduce((sum,p)=>sum+p.prediction,0),'GBP',true)}</strong>;}
