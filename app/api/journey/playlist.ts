import {Type} from "@google/genai"
import {tracks} from "../../journey/mix"
export const playlistSchema={responseMimeType:"application/json",responseSchema:{type:Type.OBJECT,properties:{
 title:{type:Type.STRING},description:{type:Type.STRING},ids:{type:Type.ARRAY,items:{type:Type.INTEGER},minItems:3,maxItems:tracks.length}
},required:["title","description","ids"]}}
export function instructions(minutes:number){
 return "\nReturn title, description and ordered numeric song ids. Target "+minutes*60+" seconds. Supply at least "+Math.round(minutes/3.8)+" songs and put the intended cooldown last. Do not claim a specific song will appear in the explanation. Only use these tracks [id,song,artist,seconds,relative intensity]: "+JSON.stringify(tracks.map(t=>[t.id,t.name,t.artist,t.seconds,t.power]))
}
export function finalize(text:string,minutes:number){
 const data=JSON.parse(text.trim())
 if(typeof data.title!=="string"||!data.title.trim()||typeof data.description!=="string"||!data.description.trim()||!Array.isArray(data.ids))throw Error("Missing playlist fields")
 const picks=Array.from(new Set<number>(data.ids)).filter(i=>Number.isInteger(i)&&tracks[i])
 if(picks.length<3)throw Error("Too few catalog matches")
 // Preserve the model's sequence. Prefer a close duration with few edits.
 const target=minutes*60
 const pool=[...picks,...tracks.filter(t=>!picks.includes(t.id)).sort((a,b)=>a.power-b.power).map(t=>t.id)]
 const plans=new Map<number,{cost:number,ids:number[]}>()
 plans.set(0,{cost:0,ids:[]})
 for(const id of pool){
   const seconds=tracks[id].seconds
   const cost=picks.includes(id)?(id===picks[0]||id===picks[picks.length-1]?-350:-100):240
   for(const [duration,plan] of Array.from(plans.entries())){
     const total=duration+seconds
     if(total>target+90||plan.cost+cost>=(plans.get(total)?.cost??Infinity))continue
     plans.set(total,{cost:plan.cost+cost,ids:[...plan.ids,id]})
   }
 }
 const best=Array.from(plans).filter(([t])=>Math.abs(t-target)<=90).sort(([a,x],[b,y])=>x.cost+Math.abs(target-a)*3-y.cost-Math.abs(target-b)*3)[0]
 if(!best)throw Error("Playlist duration mismatch")
 const ids=best[1].ids.filter(id=>picks.includes(id))
 for(const id of best[1].ids.filter(id=>!picks.includes(id))){
   const slot=ids.slice(1).findIndex(other=>tracks[other].power>=tracks[id].power)
   ids.splice(slot<0?Math.max(1,ids.length-1):slot+1,0,id)
 }
 const left=target-best[0]
 const songs=ids.map(i=>tracks[i])
 return {kind:"playlist",title:data.title.trim().slice(0,60),description:data.description.trim().slice(0,400),ids,tracks:songs,seconds:minutes*60-left}
}
export function display(p:ReturnType<typeof finalize>){
 return [p.title+" · "+Math.round(p.seconds/60)+" min",p.description,...p.tracks.map((t,i)=>(i+1)+". "+t.name+" — "+t.artist)].join("\n")
}