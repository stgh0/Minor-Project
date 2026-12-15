import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DataTable } from './Charts';
import { useWorkspace } from '../lib/api';
import { currencies, dataSettings, record } from '../lib/dataSettings';
import { date, number } from '../lib/format';
import type { Dataset, Source } from '../types';

function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>;}
type Option=string|{value:string;label:string};
function Choice({label,value,options,onChange}:{label:string;value:string;options:Option[];onChange:(value:string)=>void}){
  return <Field label={label}><select value={value} onChange={event=>onChange(event.target.value)}>{options.map(option=><option key={typeof option==='string'?option:option.value} value={typeof option==='string'?option:option.value}>{typeof option==='string'?option:option.label}</option>)}</select></Field>;
}

export function DataPage({uploadOnly=false}:{uploadOnly?:boolean}){
  const navigate=useNavigate();
  const {state,pending,upload,dismiss}=useWorkspace();const source=state?.source;const dataset=state?.dataset;
  const [editing,setEditing]=useState(!dataset);const [dragging,setDragging]=useState(false);
  const resultHeading=useRef<HTMLHeadingElement>(null);const focusResult=useRef(false);
  useEffect(()=>{if(dataset&&!editing&&focusResult.current){resultHeading.current?.focus();focusResult.current=false;}},[dataset,editing]);
  const showResult=()=>{focusResult.current=true;setEditing(false);};
  const busy=Boolean(pending);
  const choose=async(file:File)=>{if(!busy&&await upload(file)){dismiss();setEditing(true);if(uploadOnly)navigate("/workspace/data");}};
  const fileChanged=(event:ChangeEvent<HTMLInputElement>)=>{const file=event.target.files?.[0];if(file)void choose(file);event.target.value='';};
  const picker=(label:string)=><label className={`button ${source?'button-outline':'button-primary'} data-file-button ${busy?'disabled':''}`}><input type="file" accept=".csv,.xlsx,.xls" className="file-input" onChange={fileChanged} disabled={busy} aria-label={label}/>{label}</label>;
  return <div className="simple-data-page">
    <div className="workspace-page-heading"><h1 tabIndex={-1}>{uploadOnly?"Upload your file":"Choose what to predict"}</h1></div>
    {!source?<section className={`data-drop-zone ${dragging?'dragging':''}`} onDragOver={event=>{event.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={event=>{event.preventDefault();setDragging(false);const file=event.dataTransfer.files[0];if(file)void choose(file);}}><h2>Upload your sales file</h2><span>CSV or Excel · date and sales columns</span>{picker('Choose file')}<small>or drop it here</small></section>:<>
      <div className="data-file-bar"><div><strong>{source.filename}</strong><span>{number(source.rows)} rows · {source.columns.length} columns{source.metadata.kind==='synthetic'?' · Synthetic data':''}</span></div>{picker('Change file')}</div>
      {uploadOnly?<div className="data-actions"><Link className="button button-primary" to="/workspace/data">Continue with this file</Link></div>:dataset&&!editing?<section className="workspace-panel data-ready" aria-labelledby="data-ready-title">
        <div className="data-ready-heading"><h2 id="data-ready-title" ref={resultHeading} tabIndex={-1}>{dataset.ready?'Your data is ready':'Choose how to handle missing dates'}</h2>{!dataset.ready&&<span>{number(dataset.statistics.missing_periods)} missing dates</span>}</div>
        {dataset.ready?<><dl className="data-result"><div><dt>Sales records</dt><dd>{number(dataset.statistics.observations)}</dd></div><div><dt>Date range</dt><dd>{date(dataset.statistics.start,true)} – {date(dataset.statistics.end,true)}</dd></div><div><dt>Grouped by</dt><dd>{dataset.frequency.startsWith('W')?'Week':dataset.frequency==='MS'?'Month':'Day'}</dd></div></dl><div className="data-actions"><Link className="button button-primary" to="/workspace/forecast">Choose model & forecast</Link><button className="button button-outline" onClick={()=>setEditing(true)}>Edit settings</button></div></>:<div className="data-actions"><button className="button button-primary" onClick={()=>setEditing(true)}>Fix missing dates</button></div>}
        <details className="data-details"><summary>Changes made to your data</summary><DataTable rows={dataset.operations} columns={['operation','affected_rows','detail']} limit={100}/>{dataset.rejected.length>0&&<><h3>Removed rows</h3><DataTable rows={dataset.rejected}/></>}<a className="text-link" href="/api/download/processed">Download prepared data</a></details>
      </section>:<DataSetup key={source.sha256} source={source} dataset={dataset||null} onPrepared={showResult} onCancel={dataset?showResult:undefined}/>}
      <details className="data-details data-preview"><summary>Preview file · first {Math.min(5,source.preview.length)} rows</summary><DataTable rows={source.preview.slice(0,5)}/></details>
    </>}
  </div>;
}

function DataSetup({source,dataset,onPrepared,onCancel}:{source:Source;dataset:Dataset|null;onPrepared:()=>void;onCancel?:()=>void}){
  const {pending,run,dismiss}=useWorkspace();const [form,setForm]=useState(()=>dataSettings(source,dataset));
  const [filters,setFilters]=useState<Record<string,string>>(()=>Object.fromEntries(Object.entries(record(dataset?.metadata.filters)).map(([key,value])=>[key,Array.isArray(value)?String(value[0]??''):''])));
  const [advanced,setAdvanced]=useState(false);const [error,setError]=useState('');
  const set=(key:keyof typeof form,value:string|boolean|string[])=>setForm(before=>({...before,[key]:value}));
  const optional=[{value:'',label:'Choose a column'},...source.columns];
  const missing=Boolean(dataset&&!dataset.ready);
  const quality=source.quality||{};
  const issues=Number(quality.invalid_dates||0)+Number(quality.missing_dates||0)+Number(quality.invalid_sales||0)+Number(quality.missing_sales||0);
  const driverColumns=source.columns.filter(column=>![form.date,form.derived?form.quantity:form.sales,form.derived?form.unit_price:'',form.holiday].includes(column));
  const missingChoices=[{value:'keep',label:'Leave empty for now'},{value:'ffill',label:'Use the last known sales amount'},{value:'zero',label:'Count missing dates as zero sales'},{value:'reject',label:'Stop if any dates are missing'}];
  const submit=async(event:FormEvent)=>{
    event.preventDefault();setError('');
    if(Boolean(form.start)!==Boolean(form.end)){setError('Choose both start and end dates, or leave both empty.');setAdvanced(true);return;}
    const body={date:form.date,sales:form.derived?null:form.sales,quantity:form.derived?form.quantity:null,unit_price:form.derived?form.unit_price:null,
      currency:form.currency,frequency:form.group==='week'?form.week_end:form.group==='month'?'MS':'D',method:form.method,
      missing_periods:form.missing_periods,invalid_rows:form.invalid_rows,duplicates:form.duplicates,missing_sales:form.missing_sales,negative_sales:form.negative_sales,
      holiday:form.holiday||null,date_format:form.date_format||null,day_first:form.day_first,regressors:form.drivers.filter(value=>driverColumns.includes(value)),filters:Object.fromEntries(Object.entries(filters).filter(([,value])=>value!=='').map(([key,value])=>[key,[(source.filter_options?.[key]||[]).find(item=>String(item)===value)??value]])),
      ...(form.start&&form.end?{date_range:[form.start,form.end]}:{}),
    };
    if(await run('/prepare',body,'Preparing data','Data prepared.')){dismiss();onPrepared();}
  };
  return <form className="workspace-panel data-setup" onSubmit={event=>void submit(event)}>
    <h2>Match your columns</h2>
    <fieldset disabled={Boolean(pending)}>
      <div className="data-column-fields">
        <Choice label="Date column" value={form.date} options={optional} onChange={value=>set('date',value)}/>
        <Choice label="What do you want to predict?" value={form.derived?'__calculate__':form.sales} options={[...optional,{value:'__calculate__',label:'Calculate from quantity × price'}]} onChange={value=>{if(value==='__calculate__')set('derived',true);else setForm(before=>({...before,sales:value,derived:false,...(/unit|quantity|count/i.test(value)?{currency:''}:{})}));}}/>
        <Choice label="Currency" value={form.currency} options={[{value:'',label:'No currency / units'},...currencies]} onChange={value=>set('currency',value)}/>
        <Choice label="Group sales by" value={form.group} options={[{value:'day',label:'Day'},{value:'week',label:'Week'},{value:'month',label:'Month'}]} onChange={value=>set('group',value)}/>
      </div>
      <div className="column-examples"><span>Date example: <strong>{String(source.preview.find(row=>row[form.date]!=null)?.[form.date]??'Choose a date column')}</strong></span><span>Target example: <strong>{form.derived?'Quantity × price':String(source.preview.find(row=>row[form.sales]!=null)?.[form.sales]??'Choose a value column')}</strong></span></div>
      {Object.keys(source.filter_options||{}).length>0&&<div className="scope-choices"><h3>Predict for</h3><div className="form-grid">{Object.entries(source.filter_options||{}).map(([column,values])=><Choice key={column} label={column} value={filters[column]||''} options={[{value:'',label:`All ${column.toLowerCase()}`},...values.map(value=>({value:String(value),label:String(value)}))]} onChange={value=>setFilters(before=>({...before,[column]:value}))}/>)}</div></div>}
      {form.derived&&<div className="form-grid"><Choice label="Quantity column" value={form.quantity} options={optional} onChange={value=>set('quantity',value)}/><Choice label="Price column" value={form.unit_price} options={optional} onChange={value=>set('unit_price',value)}/></div>}
      {missing&&<div className="data-missing-dates"><strong>{number(dataset!.statistics.missing_periods)} dates have no sales amount.</strong><Choice label="For missing dates" value={form.missing_periods} options={missingChoices} onChange={value=>set('missing_periods',value)}/>{form.missing_periods==='ffill'&&<small>Copies the most recent sales amount into each gap.</small>}{form.missing_periods==='zero'&&<small>Only choose zero if there were no sales on those dates.</small>}</div>}
      {issues>0&&<div className="data-file-issues"><span>{number(issues)} missing or invalid values found.</span><button type="button" onClick={()=>setAdvanced(true)}>Review options</button></div>}
      <details className="data-details" open={advanced} onToggle={event=>setAdvanced(event.currentTarget.open)}>
        <summary>More options</summary>
        <div className="form-grid">
          {!missing&&<Choice label="For missing dates" value={form.missing_periods} options={missingChoices} onChange={value=>set('missing_periods',value)}/>}
          <Choice label="Calculate sales as" value={form.method} options={[{value:'sum',label:'Total sales'},{value:'mean',label:'Average sales'}]} onChange={value=>set('method',value)}/>
          {form.group==='week'&&<Choice label="Week ends on" value={form.week_end} options={['MON','TUE','WED','THU','FRI','SAT','SUN'].map((day,index)=>({value:`W-${day}`,label:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][index]}))} onChange={value=>set('week_end',value)}/>}
          <Choice label="Invalid dates or amounts" value={form.invalid_rows} options={[{value:'reject',label:'Stop and show the problem'},{value:'drop',label:'Skip these rows'}]} onChange={value=>set('invalid_rows',value)}/>
          <Choice label="Rows with no sales amount" value={form.missing_sales} options={[{value:'reject',label:'Stop and show the problem'},{value:'drop',label:'Skip these rows'},{value:'keep',label:'Leave empty'}]} onChange={value=>set('missing_sales',value)}/>
          <Choice label="Duplicate rows" value={form.duplicates} options={[{value:'keep',label:'Keep all rows'},{value:'drop',label:'Remove exact duplicates'}]} onChange={value=>set('duplicates',value)}/>
          <Choice label="Negative amounts / returns" value={form.negative_sales} options={[{value:'keep',label:'Keep returns'},{value:'drop',label:'Skip negative amounts'},{value:'reject',label:'Stop and show the problem'}]} onChange={value=>set('negative_sales',value)}/>
          <Field label="Start date (optional)"><input type="date" value={form.start} onChange={event=>set('start',event.target.value)}/></Field>
          <Field label="End date (optional)"><input type="date" value={form.end} onChange={event=>set('end',event.target.value)}/></Field>
          <Field label="Custom date format (optional)"><input value={form.date_format} onChange={event=>set('date_format',event.target.value)} placeholder="Example: %d/%m/%Y"/></Field>
          <Choice label="Holiday column (optional)" value={form.holiday} options={[{value:'',label:'None'},...source.columns]} onChange={value=>set('holiday',value)}/>
        </div>
        <label className="checkbox"><input type="checkbox" checked={form.day_first} onChange={event=>set('day_first',event.target.checked)}/><span>Read ambiguous dates as day / month / year</span></label>
        {driverColumns.length>0&&<div className="data-drivers"><h3>Extra forecast inputs</h3><span>Only select columns whose future values you can supply.</span><div>{driverColumns.map(column=><label className="checkbox" key={column}><input type="checkbox" checked={form.drivers.includes(column)} onChange={event=>set('drivers',event.target.checked?[...form.drivers,column]:form.drivers.filter(value=>value!==column))}/><span>{column}</span></label>)}</div></div>}
      </details>
      {error&&<p className="data-form-error" role="alert">{error}</p>}
      <div className="data-actions"><button className="button button-primary" type="submit" disabled={!form.date||(!form.derived&&!form.sales)||(form.derived&&(!form.quantity||!form.unit_price))}>Check data</button>{onCancel&&<button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>}</div>
    </fieldset>
  </form>;
}
