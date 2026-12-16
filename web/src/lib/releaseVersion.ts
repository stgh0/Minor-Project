export function newerRelease(current:string,payload:unknown):boolean{
  if(!current||!payload||typeof payload!=='object')return false;
  const version=(payload as {version?:unknown}).version;
  return typeof version==='string'&&version.trim().length>0&&version!==current;
}
