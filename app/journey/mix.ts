import {albums} from "./catalog"
export const paths=[
 ["Morningside Heights","Riverside Park","Start at the 116th Street entrance. Follow the park path south.","116th Street and Riverside Drive Manhattan"],
 ["Upper East Side","Central Park Reservoir","Start at Engineer’s Gate and follow the reservoir track counterclockwise. Continue in the same direction for additional laps.","Engineers Gate Central Park"],
 ["Chelsea","Hudson River Park","Start at Pier 62 and head north on the waterfront pedestrian path.","Pier 62 Hudson River Park"],
 ["Brooklyn Heights","Brooklyn Bridge Park","From Pier 1 follow the waterfront promenade south toward Pier 6.","Pier 1 Brooklyn Bridge Park"],
 ["Astoria","Astoria Park","Start at the running track and follow the park path north along the river.","Astoria Park Running Track Queens"]
]
export const moods=["Bright","Reflective","Steady","All out"]
const library:[number,string,number,number][]=[
 [0,"Paprika",220,64],[0,"Be Sweet",195,87],[0,"Kokomo, IN",216,35],
 [1,"Image",212,77],[1,"Death & Romance",314,79],[2,"Andromeda",280,34],
 [3,"Green Light",234,95],[3,"Supercut",277,82],[3,"The Louvre",271,50],[4,"Kyoto",184,73],[4,"Garden Song",219,20],
 [5,"Spotlight",331,60],[5,"Save a Kiss",242,85],[6,"Run Away With Me",251,96],[6,"Your Type",199,75],
 [7,"The Less I Know the Better",216,65],[7,"Eventually",319,46],[8,"Slow Burn",246,24],[8,"High Horse",213,72],
 [9,"CUFF IT",225,80],[9,"BREAK MY SOUL",278,96],[10,"Pink Pony Club",258,79],[10,"Red Wine Supernova",192,89],[10,"Casual",233,36],
 [11,"Look at the Sky",310,66],[12,"360",133,72],[12,"Von dutch",164,99],[12,"Apple",152,80],[13,"Amoeba",228,49],
 [14,"Get Lucky",369,78],[14,"Instant Crush",337,55],[15,"One More Time",320,94],[15,"Digital Love",301,61],
 [16,"Dreams",257,43],[16,"Go Your Own Way",218,91],[17,"Here Comes the Sun",185,39],[18,"Born to Run",269,98],
 [19,"Levitating",203,86],[19,"Physical",193,99],[19,"Don't Start Now",183,88],[20,"Blinding Lights",200,94],[20,"Save Your Tears",216,65],
 [22,"Radioactive",186,74],[22,"Demons",177,50]]
export const tracks=library.map(([i,name,seconds,power],id)=>({id,name,seconds,power,album:albums[i].title,artist:albums[i].artist})).concat(([
 ["good 4 u","Olivia Rodrigo","SOUR",178,95],["deja vu","Olivia Rodrigo","SOUR",215,62],["brutal","Olivia Rodrigo","SOUR",143,90],["drivers license","Olivia Rodrigo","SOUR",242,33],["Ribs","Lorde","Pure Heroine",258,57],["Team","Lorde","Pure Heroine",193,68],["Cruel Summer","Taylor Swift","Lover",178,91],["Style","Taylor Swift","1989",231,77],["cardigan","Taylor Swift","folklore",239,32],["Birds of a Feather","Billie Eilish","HIT ME HARD AND SOFT",210,65],["Espresso","Sabrina Carpenter","Short n’ Sweet",175,78],["Kill Bill","SZA","SOS",153,47]
] as [string,string,string,number,number][]).map(([name,artist,album,seconds,power],i)=>({id:library.length+i,name,artist,album,seconds,power})))
export const curves=[[45,62,78,82,76,88,95,83,60,38],[22,35,42,55,48,60,56,44,32,20],[44,56,66,65,69,70,72,68,55,39],[60,73,84,92,95,91,99,93,76,46]]
export function sequence(minutes:number,curve:number[],taste:string){
 const list:number[]=[]
 let left=minutes*60
 const keywords=taste.toLowerCase().split(/[,;]+/).map(s=>s.trim()).filter(Boolean)
 while(left>65){
  const target=curve[Math.min(9,Math.floor(10*(1-left/(minutes*60))))]
  const choices=tracks.filter(t=>!list.includes(t.id)&&Math.abs(left-t.seconds)<left)
  .map(t=>({t,score:Math.abs(t.power-target)+Math.random()*17+
    (list.length&&tracks[list[list.length-1]].artist===t.artist?80:0)+
    (list.some(id=>tracks[id].album===t.album)?12:0)-
    (keywords.some(k=>t.artist.toLowerCase().includes(k))?42:0)+
    (left<400?Math.min(Math.abs(left-t.seconds),Math.abs(left-t.seconds-200)+35)*.65:0)}))
  .sort((a,b)=>a.score-b.score)
  if(!choices.length)break
  list.push(choices[0].t.id)
  left-=choices[0].t.seconds
 }
 return list
}
export type Run={requestId?:string,apple?:{title:string,artist:string,id:number,cover:string,minutes:number},id:string,title:string,route:number,minutes:number,mood:string,album:string,ids:number[],likes:number[],rating:number,note:string,date:string}
export const shelf="rotation-runs-v1"
export const listen=(q:string)=>"https://open.spotify.com/search/"+encodeURIComponent(q)
export const art=(artist:string,title:string)=>"/api/journey/artwork?artist="+encodeURIComponent(artist)+"&album="+encodeURIComponent(title)
