import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';

export type PreviewMode='forecast'|'analysis'|'comparison'|'quality';
const views={
  forecast:{title:'From sales to your next move.',description:'Connect the forecast to what your business needs next.',items:[['Forecast demand','Fit your selected model to your sales history.'],['Review stock','Add current stock, incoming units, and supplier lead time.'],['Choose your next move','Replenish, hold, or sell through excess stock.']]},
  analysis:{title:'Understand your sales history.',description:'Keep your observations and preparation decisions connected.',items:[['Sales trends','Review your totals and changes over time.'],['Seasonal patterns','Explore repeating patterns supported by your history.'],['Store and category views','Use the dimensions supplied in your own file.']]},
  comparison:{title:'Let the evidence guide the choice.',description:'Three forecasting approaches. The same chronological test.',items:[['ARIMA','Capture non-seasonal relationships.'],['SARIMA','Model repeating seasonal structure.'],['Prophet','Combine trend and supported seasonal components.']]},
  quality:{title:'Your data. Your starting point.',description:'Upload your history and choose how it should be prepared.',items:[['Map your columns','Choose the date, sales target, and currency.'],['Prepare the calendar','Choose daily, weekly, or monthly periods.'],['Keep an audit','Review missing dates, returns, and exclusions.']]},
};
export function ProductPreview({mode='forecast',floating=false}:{mode?:PreviewMode;floating?:boolean}){
  const reduce=useReducedMotion();const view=views[mode];
  return <div className={`product-stage workflow-stage ${floating?'floating':''}`}><motion.div className="product-panel" initial={reduce?false:{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.7,ease:[.16,1,.3,1]}}><div className="preview-top"><span><i className="preview-mark"/>SalesVision</span><span>Your forecasting workspace</span></div><div className="workflow-preview-body"><h3>{view.title}</h3><p>{view.description}</p><div className="workflow-preview-steps">{view.items.map(([title,description],index)=><div key={title}><span>{index+1}</span><div><strong>{title}</strong><p>{description}</p></div></div>)}</div><Link className="button button-primary" to="/workspace/data">Upload your sales history</Link><p className="preview-footnote">Your results appear after you upload and run a forecast.</p></div></motion.div></div>;
}
