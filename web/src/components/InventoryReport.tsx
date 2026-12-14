import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../lib/api';
import { date, number, sales } from '../lib/format';

export function InventoryReport(){
  const {state,pending,run}=useWorkspace();
  const plan=state!.inventory!;const forecast=state!.forecast!;const dataset=state!.dataset!;
  const period=forecast.frequency.startsWith('W')?'weeks':forecast.frequency==='MS'?'months':'days';
  const initial=plan.inputs;const lead=Math.min(7,forecast.horizon-1);
  const [basis,setBasis]=useState<'revenue'|'units'>(initial?.basis||'revenue');
  const [onHand,setOnHand]=useState(initial?String(initial.on_hand):'');
  const [incoming,setIncoming]=useState(String(initial?.incoming??0));
  const [safety,setSafety]=useState(String(initial?.safety_stock??0));
  const [leadTime,setLeadTime]=useState(String(initial?.lead_periods??lead));
  const [review,setReview]=useState(String(initial?.review_periods??Math.min(7,forecast.horizon-lead)));
  const [price,setPrice]=useState(initial?.unit_price?String(initial.unit_price):'');
  const [confirmed,setConfirmed]=useState(initial?.scope_confirmed??false);
  const [formOpen,setFormOpen]=useState(false);
  const submit=async(event:FormEvent)=>{event.preventDefault();const ok=await run('/inventory-plan',{
    basis,on_hand:Number(onHand),incoming:Number(incoming),safety_stock:Number(safety),lead_periods:Number(leadTime),review_periods:Number(review),unit_price:basis==='revenue'?Number(price):null,scope_confirmed:confirmed,
  },'Calculating your inventory plan','Inventory plan updated in your report and any saved execution.');if(ok)setFormOpen(false);};
  const quantities=plan.quantities;const change=plan.evidence.change_pct;
  return <section className="workspace-panel inventory-report" aria-labelledby="inventory-report-title">
    <div className="inventory-report-heading"><div><h2 id="inventory-report-title">Your inventory recommendation</h2><p>Based on this forecast and the stock details you provide.</p></div><Link to="/resources/inventory-guide">How this is calculated</Link></div>
    <div className={`inventory-decision inventory-${plan.action}`}><span className="inventory-decision-state">{plan.mode==='stock'?'Stock plan':'Sales direction · add stock details for quantities'}</span><h3>{plan.title}</h3><p>{plan.summary}</p></div>
    <dl className="inventory-evidence"><div><dt>Recent sales / period</dt><dd>{sales(plan.evidence.recent_average,dataset.metadata.currency,true)}</dd></div><div><dt>Forecast sales / period</dt><dd>{sales(plan.evidence.forecast_average,dataset.metadata.currency,true)}</dd></div><div><dt>Expected change</dt><dd>{change===null?'Unavailable':`${change>0?'+':''}${number(change,1)}%`}</dd></div></dl>
    <p className="inventory-comparison-note">Compared with the last {plan.evidence.compared_periods} calendar periods, using {plan.evidence.observed_periods} observed values. This is a forecast signal, not measured future demand.</p>
    {quantities&&<><dl className="inventory-quantities">{[['Stock position',quantities.stock_position],['Planning target',quantities.target_stock],['Suggested order',quantities.suggested_order],['Above target',quantities.excess_units]].map(([label,value])=><div key={String(label)}><dt>{label}</dt><dd>{number(Number(value))}<small> units</small></dd></div>)}</dl><p className="inventory-comparison-note">Expected demand: {number(quantities.expected_demand,1)} units over {quantities.planning_periods} {period}, through {date(quantities.planning_end)}. The target includes your safety stock.</p></>}
    {plan.warnings.length>0&&<div className="inventory-review"><h3>Review before acting</h3><ul>{plan.warnings.map(warning=><li key={warning}>{warning}</li>)}</ul></div>}
    <div className="inventory-next"><h3>Your next actions</h3><ol>{plan.steps.map(step=><li key={step}>{step}</li>)}</ol></div>
    <button className="button button-primary" aria-expanded={formOpen} aria-controls="inventory-stock-form" onClick={()=>setFormOpen(value=>!value)}>{formOpen?'Close stock details':initial?'Update stock details':'Add stock details for an order estimate'}</button>
    {formOpen&&<form id="inventory-stock-form" className="inventory-stock-form" onSubmit={event=>void submit(event)}><h3>Connect demand with the stock you have.</h3><p>Use the same product or common unit as this forecast. Inbound units must be due within your planning window.</p><fieldset disabled={Boolean(pending)}><div className="form-grid">
      <label className="field"><span>What does your forecast measure?</span><select value={basis} onChange={event=>setBasis(event.target.value as 'revenue'|'units')}><option value="revenue">Revenue · convert with an average selling price</option><option value="units">Units · my sales column already measures units</option></select></label>
      {basis==='revenue'&&<label className="field"><span>Average selling price per unit</span><input type="number" min="0.000001" max="1000000000" step="any" value={price} onChange={event=>setPrice(event.target.value)} required/><small>Use the same currency as your forecast. Assumes stable prices and product mix.</small></label>}
      <label className="field"><span>Stock on hand (units)</span><input type="number" min="0" max="1000000000" step="1" value={onHand} onChange={event=>setOnHand(event.target.value)} required/></label>
      <label className="field"><span>Incoming stock in this window (units)</span><input type="number" min="0" max="1000000000" step="1" value={incoming} onChange={event=>setIncoming(event.target.value)} required/></label>
      <label className="field"><span>Safety stock (units)</span><input type="number" min="0" max="1000000000" step="1" value={safety} onChange={event=>setSafety(event.target.value)} required/><small>Your chosen extra buffer for uncertainty and delays.</small></label>
      <label className="field"><span>Supplier lead time ({period})</span><input type="number" min="0" max={forecast.horizon-1} step="1" value={leadTime} onChange={event=>setLeadTime(event.target.value)} required/></label>
      <label className="field"><span>Review window after lead time ({period})</span><input type="number" min="1" max={forecast.horizon} step="1" value={review} onChange={event=>setReview(event.target.value)} required/><small>Lead time + review window must fit within {forecast.horizon} forecast {period}.</small></label>
    </div><label className="checkbox"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)} required/><span>I confirm that this forecast, stock on hand, and incoming stock cover the same product or a common unit.</span></label><button className="button button-primary" type="submit" disabled={!confirmed||Number(leadTime)+Number(review)>forecast.horizon}>Calculate inventory plan</button></fieldset></form>}
    <details className="advanced inventory-assumptions"><summary>Assumptions behind this recommendation</summary><ul>{plan.assumptions.map(item=><li key={item}>{item}</li>)}</ul></details>
  </section>;
}
