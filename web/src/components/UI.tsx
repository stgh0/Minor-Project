import { useEffect, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export function Brand({light=false}:{light?:boolean}){return <Link to="/" className={`brand ${light?'brand-light':''}`} aria-label="SalesVision home"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="m2 23 9-18h7L9 23z" fill="currentColor"/><path d="m16 23 9-18h3l-9 18z" fill="var(--orange)"/></svg><span>SalesVision</span></Link>;}
export function Action({to,children,variant='primary',external=false,className=''}:{to:string;children:ReactNode;variant?:'primary'|'outline'|'light'|'text';external?:boolean;className?:string}){
  const inside=<>{children}{external?<ArrowUpRight size={17}/>:<ArrowRight size={18}/>}</>;
  return external?<a className={`button button-${variant} ${className}`} href={to} target="_blank" rel="noreferrer">{inside}</a>:<Link className={`button button-${variant} ${className}`} to={to}>{inside}</Link>;
}
export function Reveal({children,className='',delay=0}:{children:ReactNode;className?:string;delay?:number}){
  const reduce=useReducedMotion();
  return <motion.div className={className} initial={reduce?false:{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.65,delay,ease:[.16,1,.3,1]}}>{children}</motion.div>;
}
export function Dialog({title,children,onClose,className=''}:{title:string;children:ReactNode;onClose:()=>void;className?:string}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;const previous=document.activeElement as HTMLElement|null;dialog?.showModal();return()=>{dialog?.close();previous?.focus();};},[]);
  return <dialog ref={ref} className={`dialog ${className}`} onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}><div className="dialog-inner"><div className="dialog-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X/></button></div>{children}</div></dialog>;
}
export function SectionTitle({title,children,center=false}:{title:ReactNode;children?:ReactNode;center?:boolean}){return <div className={`section-title ${center?'center':''}`}><h2>{title}</h2>{children&&<p>{children}</p>}</div>;}
export function tabKeyboard(event:KeyboardEvent<HTMLButtonElement>,index:number,count:number,select:(index:number)=>void){
  const next=event.key==='Home'?0:event.key==='End'?count-1:['ArrowRight','ArrowDown'].includes(event.key)?(index+1)%count:['ArrowLeft','ArrowUp'].includes(event.key)?(index-1+count)%count:null;
  if(next===null)return;
  event.preventDefault();select(next);
  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
}
export function EmptyState({title,description,to='/workspace/data',action='Choose a dataset'}:{title:string;description:string;to?:string;action?:string}){return <div className="empty-state"><svg viewBox="0 0 80 64" aria-hidden="true"><path d="M8 52h64M16 44V28m16 16V16m16 28V8m16 36V24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="m16 16 15-8 16 0 17 10" fill="none" stroke="#ed8540" strokeWidth="2"/></svg><h2>{title}</h2><p>{description}</p><Action to={to}>{action}</Action></div>;}
