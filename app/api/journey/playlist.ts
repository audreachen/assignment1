import {Type} from "@google/genai"
import {tracks} from "../../journey/mix"
export const playlistSchema={responseMimeType:"application/json",responseSchema:{type:Type.OBJECT,properties:{
 title:{type:Type.STRING},description:{type:Type.STRING},ids:{type:Type.ARRAY,items:{type:Type.INTEGER},minItems:3,maxItems:tracks.length}
},required:["title","description","ids"]}}
export function instructions(minutes:number){
 return "\nReturn title, description and ordered numeric song ids. Target "+minutes*60+" seconds. Supply at least "+Math.ceil(minutes/3.8)+" songs plus three reserve choices at the end. Do not claim a specific song will appear in the explanation. Only use these tracks [id,song,artist,seconds,relative intensity]: "+JSON.stringify(tracks.map(t=>[t.id,t.name,t.artist,t.seconds,t.power]))
}
export function finalize(text:string,minutes:number){
 const data=JSON.parse(text.trim())
 if(typeof data.title!=="string"||!data.title.trim()||typeof data.description!=="string"||!data.description.trim()||!Array.isArray(data.ids))throw Error("Missing playlist fields")
 const picks=Array.from(new Set<number>(data.ids)).filter(i=>Number.isInteger(i)&&tracks[i])
 if(picks.length<3)throw Error("Too few catalog matches")
 const ids:number[]=[]
 let left=minutes*60
 for(const i of picks){
 if(left<120)break
 if(Math.abs(left-tracks[i].seconds)<left){ids.push(i);left-=tracks[i].seconds}
 }
 if(left>120){
 for(const t of tracks.filter(t=>!ids.includes(t.id)).sort((a,b)=>a.power-b.power)){
 if(left<=120)break
 if(Math.abs(left-t.seconds)<left){ids.push(t.id);left-=t.seconds}
 }
 }
 if(Math.abs(left)>120)throw Error("Playlist duration mismatch")
 const songs=ids.map(i=>tracks[i])
 return {kind:"playlist",title:data.title.trim().slice(0,60),description:data.description.trim().slice(0,400),ids,tracks:songs,seconds:minutes*60-left}
}
export function display(p:ReturnType<typeof finalize>){
 return [p.title+" · "+Math.round(p.seconds/60)+" min",p.description,...p.tracks.map((t,i)=>(i+1)+". "+t.name+" — "+t.artist)].join("\n")
}