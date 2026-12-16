import { useEffect, useState } from 'react';
import { newerRelease } from './releaseVersion';

export function useReleaseUpdate():boolean{
  const [available,setAvailable]=useState(false);
  useEffect(()=>{
    if(import.meta.env.DEV)return;
    let stopped=false;
    const check=async()=>{
      if(document.visibilityState==='hidden'||!navigator.onLine)return;
      try{const response=await fetch('/version.json',{cache:'no-store'});if(!response.ok)return;const body=await response.json();if(!stopped&&newerRelease(import.meta.env.VITE_APP_RELEASE,body))setAvailable(true);}catch{/* Offline tabs can keep using the loaded workspace. */}
    };
    void check();const timer=window.setInterval(()=>void check(),60000);
    document.addEventListener('visibilitychange',check);window.addEventListener('focus',check);window.addEventListener('pageshow',check);window.addEventListener('online',check);
    return()=>{stopped=true;window.clearInterval(timer);document.removeEventListener('visibilitychange',check);window.removeEventListener('focus',check);window.removeEventListener('pageshow',check);window.removeEventListener('online',check);};
  },[]);
  return available;
}
