import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { WorkspaceState } from '../types';

class ApiError extends Error{code?:string;constructor(message:string,code?:string){super(message);this.code=code;}}

export async function api<T>(path:string, options:RequestInit={}):Promise<T> {
  const response=await fetch(`/api${path}`,{credentials:'same-origin',...options,headers:options.body instanceof FormData?options.headers:{'Content-Type':'application/json',...options.headers}});
  if(!response.ok){
    let message=`Request failed (${response.status}).`;let code:string|undefined;
    try {const body=await response.json();message=typeof body.detail==='string'?body.detail:'Check the selected settings and try again.';code=typeof body.code==='string'?body.code:undefined;} catch {message='The forecasting service could not be reached. Please try again.';}
    throw new ApiError(message,code);
  }
  return response.json() as Promise<T>;
}
type Context = {state:WorkspaceState|null;loading:boolean;pending:string|null;error:string|null;notice:string|null;dismiss:()=>void;refresh:()=>Promise<void>;run:(path:string,body?:unknown,label?:string,notice?:string)=>Promise<boolean>;upload:(file:File,kind?:string)=>Promise<boolean>};
const WorkspaceContext=createContext<Context|null>(null);
export function WorkspaceProvider({children}:{children:ReactNode}){
  const busy=useRef(false);
  const [state,setState]=useState<WorkspaceState|null>(null);
  const [loading,setLoading]=useState(true);
  const [pending,setPending]=useState<string|null>(null);
  const [error,setError]=useState<string|null>(null);
  const [notice,setNotice]=useState<string|null>(null);
  const refresh=useCallback(async()=>{
    try{setState(await api<WorkspaceState>('/state'));setError(null);}catch(e){setError((e as Error).message);}finally{setLoading(false);}
  },[]);
  useEffect(()=>{void refresh();},[refresh]);
  const run=async(path:string,body:unknown={},label='Working on your request',success='Changes applied.')=>{
    if(busy.current)return false;busy.current=true;
    setPending(label);setError(null);setNotice(null);
    try{setState(await api<WorkspaceState>(path,{method:'POST',body:JSON.stringify(body)}));setNotice(success);return true;}
    catch(e){
      setError((e as Error).message);
      if(e instanceof ApiError&&e.code==='original_data_required'){
        try{const fresh=await api<WorkspaceState>('/state');setState(fresh);if(fresh.source?.forecast_export)setError(null);}catch{/* Preserve the actionable error if refresh cannot connect. */}
      }
      return false;
    }finally{busy.current=false;setPending(null);}
  };
  const upload=async(file:File,kind?:string)=>{
    if(busy.current)return false;busy.current=true;
    setPending(kind?'Reading future inputs':'Reading your sales data');setError(null);setNotice(null);
    const body=new FormData();body.append('file',file);
    try{setState(await api<WorkspaceState>(kind?`/future-inputs/${kind}`:'/upload',{method:'POST',body}));setNotice(`${file.name} is ready to review.`);return true;}
    catch(e){setError((e as Error).message);return false;}finally{busy.current=false;setPending(null);}
  };
  return <WorkspaceContext.Provider value={{state,loading,pending,error,notice,dismiss:()=>{setError(null);setNotice(null);},refresh,run,upload}}>{children}</WorkspaceContext.Provider>;
}
export function useWorkspace(){const context=useContext(WorkspaceContext);if(!context)throw new Error('Workspace provider is missing.');return context;}
