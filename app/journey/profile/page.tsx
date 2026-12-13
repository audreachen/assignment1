"use client";

import Link from "next/link";
import {paths,tracks,listen} from "../mix";
import {Rankings,shareLink} from "../Music";
import {Card} from "../Card";
import RunJournal from "../RunJournal";
import { albums } from "../catalog";
import { useEffect, useRef, useState } from "react";
import {client as supabase,useRuns} from "../cloud";

type Sticker = { id: string; label: string; sub: string; x: number; y: number; rotate: number; color: string; kind: "album" | "note" | "decoration" | "photo"; note?: string; photo?: string; page?: number };
const starter: Sticker[] = [
  { id:"jubilee",label:"Jubilee",sub:"Japanese Breakfast",x:8,y:13,rotate:-9,color:"#efb34c",kind:"album" },
  { id:"imaginal",label:"Imaginal Disk",sub:"Magdalena Bay",x:57,y:11,rotate:8,color:"#7d9ed8",kind:"album" },
  { id:"note-1",label:"Dear diary...",sub:"",x:35,y:43,rotate:-4,color:"#fff1a9",kind:"note",note:"Songs for the long way home ♡" },
  { id:"tape-1",label:"✿",sub:"",x:79,y:64,rotate:16,color:"#f3a8bd",kind:"decoration" },
  { id:"punisher",label:"Punisher",sub:"Phoebe Bridgers",x:10,y:65,rotate:7,color:"#9ba6b3",kind:"album" },
];
const albumCollection = albums;

const storageKey="album-journeys-junk-journal-v1";
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const fruitTypes = ["🍓","🍊","🍒","🍋","🍐","🍑","🍎","🫐","🍇","🥝","🍉","🍍"];
type WeeklyFruit = { week_start: string };
function fruitForWeek(week: string) {
  const number = Math.floor(Date.parse(week+"T00:00:00Z") / 604800000);
  return fruitTypes[((number % fruitTypes.length) + fruitTypes.length) % fruitTypes.length];
}
function utcWeekStart() {
  const now = new Date();
  const day = (now.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()-day)).toISOString().slice(0,10);
}


export default function StickerBook() {
  const [tab,switchTab]=useState("Rankings");
  const [errorSaving,warning]=useState("");
  useEffect(()=>{const q=new URLSearchParams(location.search);if(q.has("collect")||q.has("board"))switchTab("Sketchbook");if(q.has("journal"))switchTab("Run journal");},[]);
  const {runs,saveRuns,notice,guests}=useRuns();
  const [writing,lock]=useState(false)
  async function rateRun(id:string,rating:number){
    const r=runs.find(r=>r.id===id);if(!r||writing)return
    lock(true)
    try{await saveRuns([{...r,rating}]);warning("Rating saved.")}catch{warning("Rating could not be saved. Please retry.")}finally{lock(false)}
  }
  const [stickers,setStickers]=useState<Sticker[]>(starter);
  const [ready,setReady]=useState(false);
  const [account,setAccount]=useState<string|null>(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [displayName,setDisplayName]=useState("");
  const [authMode,setAuthMode]=useState<"login"|"signup">("login");
  const [authBusy,setAuthBusy]=useState(false);
  const [recoveryMode,setRecoveryMode]=useState(false);
  const [newPassword,setNewPassword]=useState("");
  const [cloudReady,setCloudReady]=useState(false);
  const [cloudOwner,setCloudOwner]=useState<string|null>(null);
  const [authChecked,setAuthChecked]=useState(false);
  const [weeklyFruits,setWeeklyFruits]=useState<WeeklyFruit[]>([]);
  const [fruitStatus,setFruitStatus]=useState("");
  const [fruitLoading,setFruitLoading]=useState(false);

  const [cloudMessage,setCloudMessage]=useState("");
  const [avatarUrl,setAvatarUrl]=useState("");
  const avatarInput=useRef<HTMLInputElement>(null);
  const [active,setActive]=useState<string|null>(null);
  const [page,setPage]=useState(1);
  const deletions=useRef(new Set<string>());
  const board=useRef<HTMLDivElement>(null);
  const photoInput=useRef<HTMLInputElement>(null);
  const [photoError,setPhotoError]=useState("");
  const drag=useRef<{id:string;offsetX:number;offsetY:number}|null>(null);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const title=params.get("collect");
    const artist=params.get("artist");
    if(!title||!artist)return;
    const key="album-journeys-pending-cover";
    sessionStorage.setItem(key,JSON.stringify({title,artist}));
    window.history.replaceState(null,"",window.location.pathname);
  },[]);
  useEffect(()=>{
    if(!ready||!authChecked||(account&&!cloudReady))return;
    const key="album-journeys-pending-cover";
    const pending=sessionStorage.getItem(key);
    if(!pending)return;
    try{
      const {title,artist}=JSON.parse(pending) as {title:string;artist:string};
      if(!title||!artist)return;
      setStickers(previous=>previous.some(item=>item.kind==="album"&&item.label.toLowerCase()===title.toLowerCase())?previous:[...previous,{id:"cover-"+Date.now(),label:title,sub:artist,x:28,y:28,rotate:-5,color:"#f1b8c5",kind:"album",page:1}]);
      setPage(1);
      sessionStorage.removeItem(key);
    }catch{sessionStorage.removeItem(key);}
  },[ready,authChecked,account,cloudReady]);
  useEffect(()=>{try {const raw=localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed.stickers)){const seen=new Set<string>();setStickers(parsed.stickers.filter((s:Sticker)=>{if(s.kind==="album"){const key=s.label.toLowerCase().trim();if(seen.has(key))return false;seen.add(key);}return true;}));}if(parsed.page===1||parsed.page===2)setPage(parsed.page);}}catch{}setReady(true);},[]);
  useEffect(()=>{if(ready&&authChecked&&!account){try{localStorage.setItem(storageKey,JSON.stringify({stickers,page}));}catch{setPhotoError("Browser storage is full. Remove a photo to save new changes.");}}},[stickers,page,ready,authChecked,account]);
  useEffect(()=>{
    if(!supabase)return;
    let active:string|null=null
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      const next=session?.user.id??null
      if(active!==next){
        deletions.current.clear();active=next;setAccount(next);setActive(null);setAvatarUrl("");setCloudOwner(null);setCloudReady(false);setDisplayName("");setCloudMessage("");setPassword("");setWeeklyFruits([])
        setStickers(next?[]:starter)
        if(!next){try{const old=JSON.parse(localStorage.getItem(storageKey)||"{}");if(Array.isArray(old.stickers))setStickers(old.stickers)}catch{}}
      }
      setAuthChecked(true);if(event==="PASSWORD_RECOVERY")setRecoveryMode(true)
    })
    return()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!supabase||!account){setWeeklyFruits([]);setFruitStatus("");setFruitLoading(false);return;}
    let cancelled=false;
    setWeeklyFruits([]);
    setFruitLoading(true);
    setFruitStatus("");
    const owner=account;
    async function collectFruit(){
      const client=supabase!;
      const {error:insertError}=await client.from("journal_weekly_fruits")
        .upsert({user_id:owner,week_start:utcWeekStart()},{onConflict:"user_id,week_start",ignoreDuplicates:true});
      if(cancelled)return;
      if(insertError){setFruitStatus("Your fruit could not be collected right now.");setFruitLoading(false);return;}
      const {data,error}=await client.from("journal_weekly_fruits")
        .select("week_start").eq("user_id",owner).order("week_start",{ascending:true});
      if(cancelled)return;
      if(error)setFruitStatus("Your fruit crate could not load right now.");
      else {setWeeklyFruits(data??[]);setFruitStatus("");}
      setFruitLoading(false);
    }
    void collectFruit();
    return()=>{cancelled=true;};
  },[account]);
  async function passwordAuth(){
    if(!supabase||authBusy)return;
    setAuthBusy(true);setCloudMessage("");
    try{
      if(authMode==="signup"){
        const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/journey/profile",data:{display_name:displayName.trim()}}});
        if(error){setCloudMessage(error.message);return;}
        if(data.session&&data.user){
          const {error:profileError}=await supabase.from("journal_profiles").upsert({user_id:data.user.id,display_name:displayName.trim()});
          setCloudMessage(profileError?"Account created; username could not be saved: "+profileError.message:"Welcome to your scrapbook! ✿");
        }else setCloudMessage("Account created! Check your email for a confirmation message if required, then sign in with your password.");
      }else{
        const {error}=await supabase.auth.signInWithPassword({email,password});
        setCloudMessage(error?error.message:"Welcome back! ✿");
      }
    }finally{setAuthBusy(false);}
  }
  async function resetPassword(){
    if(!supabase)return;
    if(!email.trim()){setCloudMessage("Enter your email address first, then select Forgot password.");return;}
    setAuthBusy(true);
    try{
      const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/journey/profile"});
      setCloudMessage(error?error.message:"If this email has an account, you'll receive a password-reset link. Check your inbox and spam folder.");
    }finally{setAuthBusy(false);}
  }
  async function updatePassword(newPassword:string){
    if(!supabase)return;
    setAuthBusy(true);
    try{
      const {error}=await supabase.auth.updateUser({password:newPassword});
      setCloudMessage(error?error.message:"Password updated! You're signed in.");
      if(!error)setRecoveryMode(false);
    }finally{setAuthBusy(false);}
  }
  async function saveDisplayName(){
    if(!supabase||!account||!displayName.trim())return;
    const {error}=await supabase.from("journal_profiles").upsert({user_id:account,display_name:displayName.trim()});
    setCloudMessage(error?error.message:"Username saved ✓");
  }
  async function uploadAvatar(file?:File){
    if(!file||!supabase||!account)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){setCloudMessage("Choose a JPG, PNG, or WebP image under 5 MB.");return;}
    const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
    const path=account+"/avatar-"+Date.now()+"."+ext;
    const {error}=await supabase.storage.from("profile-pictures").upload(path,file,{contentType:file.type});
    if(error){setCloudMessage(error.message);return;}
    const {error:profileError}=await supabase.from("journal_profiles").upsert({user_id:account,avatar_path:path});
    if(profileError){setCloudMessage(profileError.message);return;}
    const {data}=await supabase.storage.from("profile-pictures").createSignedUrl(path,3600);
    setAvatarUrl(data?.signedUrl??"");setCloudMessage("Profile picture saved ✓");
  }
  useEffect(()=>{
    if(!supabase||!account||!ready){setCloudReady(false);return;}
    let cancelled=false;
    async function loadCloud(){
      const [{data:items,error},{data:profile}]=await Promise.all([
        supabase!.from("journal_items").select("*").eq("user_id",account!),
        supabase!.from("journal_profiles").select("avatar_path,display_name").eq("user_id",account!).maybeSingle()
      ]);
      if(cancelled)return;
      if(error){setCloudMessage("Could not load your journal: "+error.message);return;}
      if(profile?.display_name&&!cancelled)setDisplayName(profile.display_name);
      if(profile?.avatar_path){const {data}=await supabase!.storage.from("profile-pictures").createSignedUrl(profile.avatar_path,3600);if(!cancelled)setAvatarUrl(data?.signedUrl??"");}
      {
        const restored=await Promise.all((items??[]).map(async item=>{
          const photo=item.kind==="photo"&&item.image_path?(await supabase!.storage.from("journal-photos").createSignedUrl(item.image_path,3600)).data?.signedUrl:undefined;
          return {id:item.client_id||item.id,label:item.label,sub:item.subtitle||"",x:Number(item.pos_x),y:Number(item.pos_y),rotate:Number(item.rotation),color:item.color||"#fff1a9",kind:item.kind as Sticker["kind"],note:item.note||undefined,photo,page:item.page_number} as Sticker;
        }));
        if(!cancelled)setStickers(restored);
      }
      if(!cancelled){setCloudOwner(account!);setCloudReady(true);setCloudMessage("Cloud journal connected ✓");}
    }
    void loadCloud();return()=>{cancelled=true;};
  },[account,ready]);
  useEffect(()=>{
    if(!supabase||!account||!cloudReady||cloudOwner!==account)return;
    setCloudMessage("Saving journal changes…");
    const timer=setTimeout(async()=>{
      try {
      const client=supabase!;
      const {data:existing,error:readError}=await client.from("journal_items").select("id,client_id,image_path").eq("user_id",account);
      if(readError){setCloudMessage("Save failed: "+readError.message);return;}
      const rows=[];
      for(const item of stickers){
        const prior=existing?.find(row=>row.client_id===item.id);
        let imagePath=prior?.image_path??null;
        if(item.kind==="photo"&&item.photo?.startsWith("data:")&&!imagePath){
          const blob=await(await fetch(item.photo)).blob();const path=account+"/"+crypto.randomUUID()+".jpg";
          const {error}=await client.storage.from("journal-photos").upload(path,blob,{contentType:"image/jpeg"});
          if(error){setCloudMessage("Photo upload failed: "+error.message);return;}
          imagePath=path;
        }
        rows.push({id:prior?.id??crypto.randomUUID(),user_id:account,client_id:item.id,kind:item.kind,album_key:item.kind==="album"?item.label.toLowerCase().trim():null,label:item.label,subtitle:item.sub,note:item.note??null,image_path:imagePath,page_number:item.page??(item.id.startsWith("page2-")?2:1),pos_x:item.x,pos_y:item.y,rotation:item.rotate,color:item.color});
      }
      if(rows.length){const {error}=await client.from("journal_items").upsert(rows,{onConflict:"user_id,client_id"});if(error){setCloudMessage("Save failed: "+error.message);return;}}
      const removed=(existing??[]).filter(row=>deletions.current.has(row.client_id)&&!stickers.some(item=>item.id===row.client_id));
      if(removed.length){const {error}=await client.from("journal_items").delete().eq("user_id",account).in("id",removed.map(row=>row.id));if(error){setCloudMessage("Delete failed: "+error.message);return;}}
      removed.forEach(row=>deletions.current.delete(row.client_id));setCloudMessage("Saved to your account ✓");
      } catch(e){setCloudMessage("Save failed: "+(e instanceof Error?e.message:"Unexpected upload error"));}
    },1200);
    return()=>clearTimeout(timer);
  },[stickers,account,cloudReady,cloudOwner]);
  const shown=stickers.filter(s=>(s.page??(s.id.startsWith("page2-")?2:1))===page);
  function startDrag(e:React.PointerEvent<HTMLButtonElement>,id:string){
    if(!board.current)return;
    const rect=board.current.getBoundingClientRect();
    const item=stickers.find(s=>s.id===id);if(!item)return;
    drag.current={id,offsetX:(e.clientX-rect.left)/rect.width*100-item.x,offsetY:(e.clientY-rect.top)/rect.height*100-item.y};
    e.currentTarget.setPointerCapture(e.pointerId);setActive(id);
  }
  function moveDrag(e:React.PointerEvent<HTMLButtonElement>){
    if(!drag.current||!board.current)return;
    const rect=board.current.getBoundingClientRect();
    const {id,offsetX,offsetY}=drag.current;
    const x=clamp((e.clientX-rect.left)/rect.width*100-offsetX,0,78);
    const y=clamp((e.clientY-rect.top)/rect.height*100-offsetY,0,83);
    setStickers(prev=>prev.map(s=>s.id===id?{...s,x,y}:s));
  }
  function add(kind:Sticker["kind"],label:string,sub="",color="#fff1a9",memory=""){
    if(kind==="album"&&stickers.some(s=>s.kind==="album"&&s.label.toLowerCase().trim()===label.toLowerCase().trim()))return;
    const id=(page===2?"page2-":"")+kind+"-"+Date.now();
    setStickers(prev=>[...prev,{id,label,sub,x:27+Math.random()*25,y:25+Math.random()*25,rotate:Math.random()*18-9,color,kind,page,note:kind==="note"?memory||"A little memory from this run...":undefined}]);
    setActive(id);
  }
  async function uploadPhoto(file?:File){
    if(!file)return;
    setPhotoError("");
    if(!file.type.startsWith("image/")){setPhotoError("Please choose an image file.");return;}
    if(file.size>12*1024*1024){setPhotoError("Choose a photo under 12 MB.");return;}
    try {
      const image=new Image();const url=URL.createObjectURL(file);
      try {await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Could not read this image."));image.src=url;});
        const scale=Math.min(1,900/Math.max(image.naturalWidth,image.naturalHeight));
        const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Image processing unavailable.");ctx.drawImage(image,0,0,canvas.width,canvas.height);
        const photo=canvas.toDataURL("image/jpeg",0.72);
        const id=(page===2?"page2-":"")+"photo-"+Date.now();
        setStickers(prev=>[...prev,{id,label:"A little memory",sub:"",x:30,y:25,rotate:-5,color:"#ffffff",kind:"photo",photo,page}]);setActive(id);
      }finally{URL.revokeObjectURL(url);}
    }catch{setPhotoError("This photo could not be added. Try a JPG or PNG.");}
  }
  function changeActive(patch:Partial<Sticker>){setStickers(prev=>prev.map(s=>s.id===active?{...s,...patch}:s));}
  const chosen=stickers.find(s=>s.id===active&&shown.includes(s));
  return <main className="min-h-screen bg-[#f9f7f1] text-[#27231e]">
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 md:px-8">
      <nav className="flex flex-wrap justify-between gap-3 border-b pb-4 font-bold"><Link href="/journey">◉ in rotation</Link><Link href="/journey/crate">Record Crate</Link><Link href="/journey#step0">+ Plan a run</Link></nav>
      <details open={recoveryMode||!account}><summary className="mb-4 cursor-pointer">{account?"Account settings":"Sign in or create an account"}</summary><section className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#e1d8c7] bg-white p-4">
        {avatarUrl?<img src={avatarUrl} alt="Your avatar" className="h-14 w-14 rounded-full object-cover"/>:<span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fff1a9] text-2xl">✿</span>}
        <div className="flex-1"><p className="font-black">Your music journal</p><p className="text-xs text-[#756b60]">{account?"Signed in — private cloud storage":"Sync your runs, ratings and Sketchbook across devices"}</p></div>
        {recoveryMode?<form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();void updatePassword(newPassword);}}><input type="password" autoComplete="new-password" minLength={6} required placeholder="New password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} className="rounded-lg border p-2 text-sm"/><button disabled={authBusy} className="rounded-lg bg-[#1355c8] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Save new password</button></form>:account?<><div className="flex flex-wrap items-center gap-2"><input aria-label="Scrapbook username" value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={40} placeholder="Your scrapbook username" className="rounded-lg border p-2 text-sm"/><button className="rounded-xl border px-3 py-2 text-sm font-bold" onClick={()=>void saveDisplayName()}>Save username</button></div><input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>{void uploadAvatar(e.target.files?.[0]);e.target.value="";}}/><button className="rounded-xl bg-[#fff1a9] px-3 py-2 text-sm font-bold" onClick={()=>avatarInput.current?.click()}>Upload profile picture</button><button className="rounded-xl border px-3 py-2 text-sm font-bold" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></>:supabase?<form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();void passwordAuth();}}><input type="email" autoComplete="email" required placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} className="rounded-lg border p-2 text-sm"/><input type="password" autoComplete={authMode==="signup"?"new-password":"current-password"} minLength={6} required placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} className="rounded-lg border p-2 text-sm"/>{authMode==="signup"&&<input required maxLength={40} placeholder="Choose a username" value={displayName} onChange={e=>setDisplayName(e.target.value)} className="rounded-lg border p-2 text-sm"/>}<button disabled={authBusy} className="rounded-lg bg-[#1355c8] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{authBusy?"Please wait…":authMode==="signup"?"Create account":"Sign in"}</button><button type="button" className="rounded-lg border px-3 py-2 text-sm font-bold" onClick={()=>{setAuthMode(authMode==="signup"?"login":"signup");setCloudMessage("");}}>{authMode==="signup"?"Already have an account?":"Create an account"}</button>{authMode==="login"&&<button type="button" disabled={authBusy} className="rounded-lg border px-3 py-2 text-sm font-bold" onClick={()=>void resetPassword()}>Forgot password?</button>}</form>:<p className="text-xs">Cloud configuration pending</p>}
        {cloudMessage&&<p role="status" className="w-full text-xs text-[#1355c8]">{cloudMessage}</p>}
      </section>
      </details>
      <Card key={account||"guest"} accountName={!!account} runs={runs} name={account?displayName:""} avatar={avatarUrl}/>
      <div className="tabrow">{["Rankings","Run journal","Sketchbook"].map(t=><button key={t} className="chip" aria-pressed={tab===t} onClick={()=>switchTab(t)}>{t}</button>)}</div>
      <p className="text-sm">{account?"Private runs and ratings · synced to your account":"Guest runs and ratings stay in this browser."}</p>
      <p role="status">{notice||errorSaving}</p>
      {account&&guests.length>0&&<button disabled={writing} className="chip" onClick={async()=>{lock(true);try{await saveRuns(guests,true);warning("Guest runs copied to your account.")}catch{warning("Could not copy guest runs.")}finally{lock(false)}}}>Copy {guests.length} guest runs and notes to my account</button>}
      {tab==="Rankings"&&<><Rankings runs={runs}/>{!runs.length?<Link className="chip" href="/journey#step0">Plan my first run →</Link>:<button className="chip" onClick={()=>switchTab("Run journal")}>Edit ratings →</button>}</>}
      {tab==="Run journal"&&<section className="mb-8"><h2 className="mt-5 text-2xl font-black">Run journal</h2>{!runs.length&&<Link href="/journey#step0">Plan a run to add your first entry →</Link>}<div className="mt-4 grid gap-4 md:grid-cols-3">{runs.map(r=><details key={r.id} className="rounded-2xl border bg-white p-5"><summary className="cursor-pointer font-bold">{r.title} · {r.rating?"★ "+r.rating:"Unrated"}</summary><div className="my-3 flex gap-1">{[1,2,3,4,5].map(n=><button key={n} aria-pressed={n===r.rating} disabled={writing} aria-label={n+" stars"} className="text-2xl" onClick={()=>rateRun(r.id,n)}>{n<=r.rating?"★":"☆"}</button>)}</div><a className="font-bold underline" href={shareLink(r)}>Open this run ↗</a><p>{r.date} · {paths[r.route][1]} · {r.minutes} min</p><p className="break-words italic">{r.note}</p>{r.album&&<a href={listen(r.album)} target="_blank" rel="noreferrer">Find album ↗</a>}{r.ids.map(id=><a className="block text-sm underline" target="_blank" rel="noreferrer" href={listen(tracks[id].artist+" "+tracks[id].name)} key={id}>{r.likes.includes(id)?"♥ ":""}{tracks[id].name} · {tracks[id].artist}</a>)}<button className="mt-3 rounded-full bg-black px-4 py-2 text-sm text-white" onClick={()=>{switchTab("Sketchbook");add("note",r.title.slice(0,22),"","#fff1a9",paths[r.route][1]+" · "+r.minutes+" min "+r.note)}}>Pin to moodboard</button></details>)}</div></section>}
      {tab==="Sketchbook"&&<><h2 className="my-5 text-3xl font-bold">My Sketchbook</h2><p className="mb-5">Pin a run from your journal or drag your favorite covers onto the page.</p><section aria-label="Weekly fruit crate" className="mb-6 overflow-hidden rounded-2xl border-2 border-[#b9793e] bg-[#fff2d4] p-5 shadow-[5px_6px_0_#e9d3a7]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-[11px] font-black uppercase tracking-[.2em] text-[#925a29]">FRESH PICKED • ALBUM JOURNEYS</p><h2 className="mt-1 font-serif text-3xl font-black italic text-[#603b24]">The Little Fruit Crate 🍓</h2><p className="mt-1 text-sm text-[#765339]">Visit once in a new week to add another fruit. Your collection never resets.</p></div>
          <div className="rotate-[5deg] rounded-lg border-2 border-dashed border-[#b9793e] bg-[#fffaf0] px-4 py-2 text-center"><span className="block text-2xl font-black text-[#754323]">{account?weeklyFruits.length:"—"}</span><span className="text-[10px] font-black uppercase tracking-widest text-[#925a29]">weeks picked</span></div>
        </div>
        <div className="relative mx-auto mt-5 max-w-2xl rounded-xl border-[7px] border-[#a96836] bg-[#c58a4d] p-4 shadow-[inset_0_4px_0_#e5b37b,0_7px_0_#86502d]" style={{backgroundImage:"repeating-linear-gradient(0deg,transparent 0px,transparent 49px,#89522d55 50px,#89522d55 54px)"}}>
          <div className="flex min-h-28 flex-wrap items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#f4d6a1]/70 bg-[#f5d5a0]/40 px-3 py-5">
            {!account?<p className="max-w-xs text-center font-serif text-lg font-bold italic text-[#603b24]">Sign in to start collecting your weekly fruit ♡</p>:fruitLoading?<p className="font-serif text-lg italic text-[#603b24]">Checking this week’s harvest…</p>:weeklyFruits.length===0?<p className="font-serif text-lg italic text-[#603b24]">Your first fruit is waiting! ✿</p>:weeklyFruits.map((fruit,i)=><span key={fruit.week_start} title={`Week of ${fruit.week_start}`} aria-label={`Fruit ${i+1}, collected week of ${fruit.week_start}`} className="inline-flex h-16 w-16 -rotate-6 items-center justify-center rounded-full bg-[#fff8e8]/80 text-4xl shadow-[2px_3px_0_#936032] transition-transform hover:rotate-6 hover:scale-110">{fruitForWeek(fruit.week_start)}</span>)}
          </div>
          <div className="mx-auto mt-3 w-fit rotate-[-2deg] rounded-sm border border-[#70421f] bg-[#f9e9c2] px-5 py-1 font-mono text-xs font-black uppercase tracking-[.15em] text-[#70421f]">Picked with love • Est. 2026</div>
        </div>
        {fruitStatus&&<p role="status" className="mt-3 text-sm font-semibold text-[#9a3b32]">{fruitStatus}</p>}
        {account&&weeklyFruits.length>0&&<p className="mt-4 text-center text-xs font-bold text-[#765339]">This week’s fruit is in your crate ✓ Come back next Monday for another!</p>}
      </section>
      {account&&!cloudReady&&<p role="status" className="mb-4 rounded-xl bg-white p-3 text-sm font-semibold">Loading your private scrapbook…</p>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2"><button onClick={()=>{setPage(1);setActive(null);}} className={`rounded-full px-4 py-2 text-sm font-black ${page===1?"bg-[#1355c8] text-white":"bg-white text-[#1355c8]"}`}>Page 01</button><button onClick={()=>{setPage(2);setActive(null);}} className={`rounded-full px-4 py-2 text-sm font-black ${page===2?"bg-[#1355c8] text-white":"bg-white text-[#1355c8]"}`}>Page 02</button></div><span className="text-xs font-semibold text-[#756b60]">{account?"Your layout syncs to Supabase ✳":"Your layout saves in this browser ✳"}</span></div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_245px]">
        <div ref={board} className="relative min-h-[650px] overflow-hidden rounded-[5px_19px_18px_6px] border border-[#d4c5a6] bg-[#f4e6c7] shadow-[8px_12px_0_#e0d7c4,12px_16px_25px_#a89d8640] md:min-h-[730px]" style={{backgroundImage:"repeating-linear-gradient(0deg,transparent 0px,transparent 29px,#9ca7a128 30px,#9ca7a128 31px),linear-gradient(90deg,#e9d7b4 0px,#e9d7b4 34px,#f9efda 35px,#f9efda 100%)"}}>
          <div className="pointer-events-none absolute bottom-0 left-[27px] top-0 w-px bg-[#e2a9a9]"/><div className="pointer-events-none absolute right-6 top-5 rotate-[8deg] border-2 border-dashed border-[#bd7c66] px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-[#ae6b5b]">Collected with ♡</div>
          <span className="pointer-events-none absolute bottom-5 right-7 font-serif text-2xl italic text-[#b0a088]">{String(page).padStart(2,"0")}</span>
          {(!account||cloudReady)&&shown.map(s=><button key={s.id} type="button" onPointerDown={e=>startDrag(e,s.id)} onPointerMove={moveDrag} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onClick={()=>setActive(s.id)} aria-label={`Move or edit ${s.label}`} className={`absolute flex touch-none select-none flex-col items-center justify-center text-center shadow-[3px_5px_9px_#5c493740] transition-shadow hover:shadow-[5px_8px_14px_#5c493760] ${active===s.id?"outline-2 outline-dashed outline-[#1355c8] outline-offset-4":""} ${s.kind==="album"?"h-36 w-36 rounded-[47%_53%_48%_52%] border-[6px] border-white p-3 md:h-44 md:w-44":s.kind==="note"?"h-36 w-40 p-4":s.kind==="photo"?"h-44 w-36 border-[7px] border-white bg-white p-1 md:h-52 md:w-44":"h-20 w-20 rounded-full border-4 border-white text-4xl"}`} style={{left:`${s.x}%`,top:`${s.y}%`,transform:`rotate(${s.rotate}deg)`,backgroundColor:s.color,cursor:"grab",zIndex:active===s.id?30:10}}>
            {s.kind==="album"?<><img src={`/api/journey/artwork?artist=${encodeURIComponent(s.sub)}&album=${encodeURIComponent(s.label)}`} alt={`${s.label} album artwork`} draggable={false} className="absolute inset-0 h-full w-full rounded-[inherit] object-cover" onError={e=>{e.currentTarget.style.display="none";}}/><span className="relative z-10 mt-auto rounded bg-black/65 px-2 py-1 text-[11px] font-black text-white">{s.label}</span></>:s.kind==="photo"?<><span className="block h-[80%] w-full overflow-hidden bg-[#eee]">{s.photo&&<img src={s.photo} alt={s.label} draggable={false} className="h-full w-full object-cover"/>}</span><span className="mt-2 font-serif text-xs italic">{s.label}</span></>:s.kind==="note"?<><span className="self-start font-serif text-xl font-bold italic">{s.label}</span><span className="mt-2 whitespace-pre-wrap font-serif text-sm italic leading-snug">{s.note}</span></>:<span>{s.label}</span>}
          </button>)}
          {shown.length===0&&<p className="absolute left-1/2 top-1/2 w-56 -translate-x-1/2 -translate-y-1/2 rotate-[-5deg] text-center font-serif text-2xl italic text-[#aa9171]">A fresh page, just for you. ✿</p>}
        </div>
        <aside className="self-start rounded-2xl border border-[#e1d8c7] bg-white p-5 shadow-sm"><p className="text-xs font-black uppercase tracking-[.18em] text-[#1355c8]">JOURNAL SUPPLIES</p><h2 className="mt-2 text-xl font-black">Make it yours ↗</h2><div className="mt-5 grid gap-2"><button onClick={()=>add("note","Note to self")} className="rounded-xl border border-[#e8d7a1] bg-[#fff1a9] px-4 py-3 text-left text-sm font-bold">✎ Add a sticky note</button><button onClick={()=>add("decoration","✿","","#f3a8bd")} className="rounded-xl border border-[#edc4d1] bg-[#fff1f5] px-4 py-3 text-left text-sm font-bold">✿ Add a flower</button><button onClick={()=>add("decoration","★","","#f5d36a")} className="rounded-xl border border-[#e8d7a1] bg-[#fff9dc] px-4 py-3 text-left text-sm font-bold">★ Add a star</button><div className="rounded-xl border border-[#cddaf5] bg-[#f1f5ff] p-3"><p className="mb-2 text-xs font-black uppercase tracking-widest text-[#34568d]">💿 Album-cover stickers</p><div className="grid max-h-56 gap-1 overflow-y-auto pr-1">{albumCollection.map(album=>{const collected=stickers.some(sticker=>sticker.kind==="album"&&sticker.label.toLowerCase().trim()===album.title.toLowerCase());return <button key={album.title} disabled={collected} onClick={()=>add("album",album.title,album.artist,"#4b6fbb")} className="rounded-lg bg-white px-3 py-2 text-left text-xs font-bold text-[#283d66] hover:bg-[#e4edff] disabled:cursor-not-allowed disabled:opacity-50">{collected?"✓ ":"＋ "}{album.title}<span className="block font-normal text-[#667]">{album.artist}</span></button>;})}</div></div><input ref={photoInput} type="file" accept="image/*" className="hidden" aria-label="Choose journal photo" onChange={e=>{void uploadPhoto(e.target.files?.[0]);e.target.value="";}}/><button onClick={()=>photoInput.current?.click()} className="rounded-xl border border-[#b5d7b9] bg-[#edf9ed] px-4 py-3 text-left text-sm font-bold">📷 Add a photo memory</button>{photoError&&<p role="alert" className="text-xs font-semibold text-[#b43243]">{photoError}</p>}</div>
          {chosen&&<div className="mt-6 border-t border-[#eee5d8] pt-5"><p className="text-xs font-black uppercase tracking-widest">Selected sticker</p><p className="mt-2 font-bold">{chosen.label}</p><label className="mt-3 block text-xs font-bold">Rotation <span className="font-normal">{chosen.rotate}°</span><input type="range" min="-35" max="35" value={chosen.rotate} onChange={e=>changeActive({rotate:Number(e.target.value)})} className="mt-2 w-full accent-[#1355c8]"/></label><label className="mt-3 block text-xs font-bold">Journal page<select value={chosen.page??(chosen.id.startsWith("page2-")?2:1)} onChange={e=>{changeActive({page:Number(e.target.value)});setActive(null);}} className="mt-2 w-full rounded-lg border border-[#ddd] bg-white p-2 text-sm"><option value={1}>Page 01</option><option value={2}>Page 02</option></select></label>{chosen.kind==="photo"&&<label className="mt-3 block text-xs font-bold">Photo caption<input value={chosen.label} onChange={e=>changeActive({label:e.target.value})} className="mt-2 w-full rounded-lg border border-[#ddd] p-2 text-sm font-normal"/></label>}{chosen.kind==="note"&&<label className="mt-3 block text-xs font-bold">Your note<textarea value={chosen.note||""} onChange={e=>changeActive({note:e.target.value})} rows={4} className="mt-2 w-full rounded-lg border border-[#ddd] p-2 text-sm font-normal"/></label>}<button onClick={()=>{if(active&&account)deletions.current.add(active);setStickers(prev=>prev.filter(s=>s.id!==active));setActive(null);}} className="mt-4 text-xs font-bold text-[#c34555] underline">Remove from page</button></div>}
          <p className="mt-6 text-xs leading-relaxed text-[#746d65]">Tip: drag stickers with your mouse or finger. Tap one to rotate it or edit its note. Photos are compressed in your browser and uploaded to private Supabase storage when you sign in. The starter stickers are examples, not verified listening history.</p>
        </aside>
      </div>
      {account&&<div className="mt-12"><RunJournal key={account} /></div>}</>}
    </div>
  </main>;
}
