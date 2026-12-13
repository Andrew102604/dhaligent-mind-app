// Offline story videos.
// The service worker (sw.js) serves these files from Cache Storage when there is no internet.
// The PAGE downloads them (one at a time, after login) so a slow phone connection can never
// break the service-worker install. Progress is kept: videos already saved are skipped.
import {useEffect,useRef,useState} from "react";

export const VIDEO_CACHE="dm-story-videos-v1";   // must match sw.js
export const VIDEO_COUNT=10;
const BASE=import.meta.env.BASE_URL;
export const videoUrls=()=>Array.from({length:VIDEO_COUNT},(_,i)=>new URL(`${BASE}videos/story-lesson-${i+1}.mp4`,location.origin).href);
export const offlineSupported=()=>typeof caches!=="undefined"&&"serviceWorker" in navigator;

export async function countSaved(){
  if(!offlineSupported())return 0;
  try{const c=await caches.open(VIDEO_CACHE);let n=0;for(const u of videoUrls()){if(await c.match(u))n++}return n}catch{return 0}
}

let running=null;
export function downloadVideos(onProgress){
  if(running)return running;
  running=(async()=>{
    if(!offlineSupported())return {saved:0,failed:VIDEO_COUNT};
    const c=await caches.open(VIDEO_CACHE);let failed=0;
    try{navigator.storage?.persist?.()}catch{}   // ask the browser not to evict the saved videos
    for(const u of videoUrls()){
      if(await c.match(u)){onProgress?.(await countSaved());continue}
      try{
        const r=await fetch(u,{cache:"no-store"});
        if(!r.ok||!/video|octet-stream/i.test(r.headers.get("content-type")||""))throw new Error("bad response");
        await c.put(u,r);                          // rejects if the connection drops midway, so no half-saved files
      }catch{failed++;if(!navigator.onLine)break}
      onProgress?.(await countSaved());
    }
    return {saved:await countSaved(),failed};
  })().finally(()=>{running=null});
  return running;
}

// Automatic download is skipped on mobile data / Data Saver (about 75 MB); the student can still tap Download.
const autoAllowed=()=>{const c=navigator.connection;return !(c&&(c.saveData||c.type==="cellular"))};

export function useOfflineVideos(enabled){
  const [saved,setSaved]=useState(0),[busy,setBusy]=useState(false),[failed,setFailed]=useState(0);
  const alive=useRef(true);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
  const start=()=>{
    if(!navigator.onLine)return Promise.resolve();
    setBusy(true);
    return downloadVideos(n=>alive.current&&setSaved(n)).then(r=>{if(alive.current){setSaved(r.saved);setFailed(r.failed)}}).finally(()=>alive.current&&setBusy(false));
  };
  useEffect(()=>{if(!enabled)return;countSaved().then(n=>alive.current&&setSaved(n))},[enabled]);
  useEffect(()=>{
    if(!enabled)return;
    const go=()=>{if(navigator.onLine&&autoAllowed())countSaved().then(n=>{if(n<VIDEO_COUNT)start()})};
    const t=setTimeout(go,6000);            // let the app finish loading first
    addEventListener("online",go);
    return()=>{clearTimeout(t);removeEventListener("online",go)};
  },[enabled]);
  return {saved,busy,failed,total:VIDEO_COUNT,start};
}
