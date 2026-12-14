import { BarChart3, Database, Layers, LineChart, MoreHorizontal, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import demoData from '../data/demo.json';
import type { Demo } from '../types';
import { money } from '../lib/format';
import { ModelBars, SalesChart } from './Charts';

export const demo=demoData as Demo;
const sparkValues=demo.forecast.map(point=>point.prediction);
const sparkMin=Math.min(...sparkValues),sparkRange=Math.max(...sparkValues)-sparkMin||1;
const sparkPath=sparkValues.map((value,index)=>`${index?'L':'M'}${(150*index/(sparkValues.length-1)).toFixed(2)} ${(37-(value-sparkMin)/sparkRange*32).toFixed(2)}`).join(' ');
export type PreviewMode='forecast'|'analysis'|'comparison'|'quality';
export function ProductPreview({mode='forecast',floating=false}:{mode?:PreviewMode;floating?:boolean}){
  const reduce=useReducedMotion();
  return <div className={`product-stage ${floating?'floating':''}`}>
    <motion.div className="product-panel" initial={reduce?false:{opacity:0,y:24,rotateX:4}} animate={{opacity:1,y:0,rotateX:0}} transition={{duration:1,delay:.15,ease:[.16,1,.3,1]}}>
      <div className="preview-top"><span><i className="preview-mark"/>SalesVision</span><span>Retail workspace <MoreHorizontal size={13}/></span></div>
      <div className="preview-body"><div className="preview-rail" aria-hidden="true"><BarChart3/><Database/><Layers/><LineChart/></div>
        <div className="preview-main"><div className="preview-title"><h3>{mode==='comparison'?'Model comparison':mode==='quality'?'Dataset quality':'Sales overview'}</h3><span>UCI Online Retail</span></div>
          <div className="preview-metrics"><div><span>Recorded revenue</span><strong>{money(demo.statistics.total,'GBP',true)}</strong></div><div><span>30-day forecast</span><strong>{money(demo.forecast_total,'GBP',true)}</strong></div><div><span>Selected model</span><strong>SARIMA</strong></div></div>
          {mode==='comparison'?<div className="preview-comparison"><p>Holdout RMSE · lower is better</p><ModelBars rows={demo.comparison} selected="SARIMA"/></div>:mode==='quality'?<div className="preview-quality"><div><div><strong>{demo.observed}</strong><span>Observed dates</span></div><div><strong>{demo.periods-demo.observed}</strong><span>Unknown dates</span></div><div><strong>{demo.periods}</strong><span>Calendar days</span></div></div><p>Unknown observations stay separate from model inputs.</p><div className="quality-calendar" aria-label="Observed and unknown dates in the included daily sample">{Array.from({length:70},(_,i)=><i key={i} className={i%7===0||i%13===0?'unknown':''}/>)}</div><small>Illustrative calendar key · complete dates in the workspace</small></div>:<SalesChart history={demo.history} forecast={mode==='forecast'?demo.forecast:[]} compact height={218}/>}
          <div className="preview-footer"><span><i/>Recorded UCI experiment</span><span>GBP net revenue</span></div>
        </div>
        <div className="preview-insight"><span><Sparkles size={14}/>Sales insights</span><h4>What does the evidence say?</h4><p>SARIMA has the lowest RMSE among the three fitted models.</p><div className="insight-rule"/><p>The seasonal-naive baseline performs better on this sample.</p><a href="/resources/real-data-results">Explore the results</a></div>
      </div>
    </motion.div>
    {floating&&<>
      <motion.div className="floating-question" animate={reduce?{}:{y:[0,-6,0]}} transition={{duration:7,repeat:Infinity,ease:'easeInOut'}}><span className="question-dot"><Sparkles size={15}/></span><span>What could next month look like?</span></motion.div>
      <motion.div className="floating-forecast" animate={reduce?{}:{y:[0,6,0]}} transition={{duration:8,repeat:Infinity,ease:'easeInOut'}}><span>Future sales · 30 days</span><strong>{money(demo.forecast_total,'GBP',true)}</strong><svg viewBox="0 0 150 42" aria-hidden="true"><path d={`${sparkPath} L150 42 L0 42 Z`} fill="rgba(255,255,255,.22)"/><path d={sparkPath} fill="none" stroke="white" strokeWidth="1.4"/></svg><small>Recorded example</small></motion.div>
      <span className="orbit-star star-orange" aria-hidden="true"><Sparkles/></span><span className="orbit-star star-purple" aria-hidden="true"><Sparkles/></span>
    </>}
  </div>;
}
