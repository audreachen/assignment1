type Entry={id:{attributes:{"im:id":string}},"im:name":{label:string},"im:artist":{label:string},"im:image":{label:string}[]}
export async function GET(){
 try{
 const r=await fetch("https://itunes.apple.com/us/rss/topalbums/limit=10/json",{next:{revalidate:3600},signal:AbortSignal.timeout(8500)})
 if(!r.ok)throw Error()
 const {feed}=await r.json()
 const items=feed.entry.map((e:Entry,i:number)=>({rank:i+1,id:Number(e.id.attributes["im:id"]),title:e["im:name"].label,artist:e["im:artist"].label,cover:e["im:image"].slice(-1)[0].label.replace(/170x170bb/,"400x400bb"),minutes:0}))
 if(!items.length)throw Error()
 return Response.json({items,updated:feed.updated?.label},{headers:{"Cache-Control":"public, s-maxage=3600, stale-while-revalidate=600"}})
 }catch{return Response.json({items:[]},{status:503})}
}