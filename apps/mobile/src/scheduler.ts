export interface Task {
  id: string; name: string; start: number; end: number; duration?: number;
  fixed: boolean; done?: boolean; energy?: number; sensory?: number;
  urgency?: number|null; importance?: number|null; commitment?: number|null; score?: number;
}
export interface Slot { task: Task; start: number; end: number }
export const defaults = {start:480,end:1200,buffer:15,cap:15,peak:540,peakEnd:720}
export type Prefs = typeof defaults
export const priority = (a:Task)=> a.score ?? (a.urgency??3)**2*((a.importance??3)+(a.commitment??3))
export const minute = (s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3))
export const time = (m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const gap=(a:Slot,b:Slot)=>Math.max(a.start-b.end,b.start-a.end)
const loud=(s:Slot)=>(s.task.sensory??3)>=4
const peak=(s:Slot,p:Prefs)=>s.start>=p.peak&&s.end<=p.peakEnd
const cost=(a:Slot,busy:Slot[],p:Prefs)=>
  ((a.task.energy??3)>=4&&!peak(a,p)?3:0)+
  (loud(a)?10*busy.filter(b=>loud(b)&&gap(a,b)<30).length:0)
export function comfort(slots:Slot[],p:Prefs){
  return slots.reduce((n,s,i)=>n+cost(s,slots.slice(0,i),p),0)+
    5*Math.max(0,slots.reduce((n,s)=>n+(s.task.energy??3),0)-p.cap)
}
// Each activity is indivisible for selection. Breaks inside it consume real time.
export function rounds(slots:Slot[]){
  let count=0
  return [...slots].sort((a,b)=>a.start-b.start).flatMap(s=>{
    let left=s.task.duration!,start=s.start
    const result=[]
    while(left>0){
      const len=Math.min(left,25),pause=len===25&&++count%4===0?15:5
      result.push({task:s.task,start,len,pause})
      start+=len+pause
      left-=len
    }
    return result
  })
}
function layout(input:Slot[],fixed:Slot[],p:Prefs):Slot[]|null{
  const slots=input.slice().sort((a,b)=>a.start-b.start)
  let count=0,prev=-Infinity
  for(let i=0;i<slots.length;i++){
    const s=slots[i],d=s.task.duration!,blocks=Math.ceil(d/25)-1
    const long=Math.floor((count+blocks)/4)-Math.floor(count/4)
    const end=s.start+d+blocks*5+long*10
    if(end>Math.min(p.end,s.task.end)||s.start<prev)return null
    const a={...s,end}
    count+=Math.floor(d/25)
    const rest=d%25===0&&count%4===0?15:5
    if(fixed.some(b=>gap(a,b)<(b.start>=end?Math.max(rest,p.buffer):p.buffer)))return null
    prev=end+Math.max(rest,p.buffer)
    slots[i]=a
  }
  return slots
}
export function optimizeDay(tasks:Task[],now=0,p:Prefs=defaults){
  const fixed=tasks.filter(a=>a.fixed).map(task=>({task,start:task.start,end:task.end}))
  const work=tasks.filter(a=>!a.fixed&&!a.done)
  const first=(a:Task)=>Math.ceil(Math.max(a.start,p.start,now)/15)*15
  const candidates=new Map<Task,Slot[]>()
  for(const a of work){
    let options:Slot[]=[]
    if(Number.isInteger(a.duration)&&a.duration!>0)
      for(let start=first(a);start+a.duration!<=Math.min(a.end,p.end);start+=15){
        const slot={task:a,start,end:start+a.duration!}
        if(layout([slot],fixed,p))options.push(slot)
      }
    candidates.set(a,options)
  }
  function place(a:Task,chosen:Slot[]){
    let best:Slot[]|null=null,min=Infinity
    for(const s of candidates.get(a)!){
      const layoutNow=layout([...chosen,s],fixed,p)
      if(!layoutNow)continue
      const penalty=comfort([...fixed,...layoutNow],p)
      if(penalty<min){best=layoutNow;min=penalty}
    }
    return best
  }
  let best:Slot[]=[],score=0,penalty=Infinity,weighted=Infinity,ids=''
  function evaluate(slots:Slot[]){
    const sum=slots.reduce((n,s)=>n+priority(s.task),0)
    if(sum<score||sum===score&&slots.length<best.length)return
    const c=comfort([...fixed,...slots],p)
    const w=slots.reduce((n,s)=>n+s.start*priority(s.task),0)
    const key=slots.map(s=>s.task.id).sort().join('|')
    if(sum>score||slots.length>best.length||c<penalty||c===penalty&&(w<weighted||w===weighted&&key<ids)){
      best=slots;score=sum;penalty=c;weighted=w;ids=key
    }
  }
  const byPriority=(a:Task,b:Task)=>priority(b)-priority(a)||a.id.localeCompare(b.id)
  const seen=new Set<string>()
  function search(todo:Task[],chosen:Slot[]){
    const key=JSON.stringify(chosen.map(s=>[s.task.id,s.start]))
    if(seen.has(key))return
    seen.add(key);evaluate(chosen)
    for(const a of todo){
      const next=place(a,chosen)
      if(next)search(todo.filter(b=>b!==a),next)
    }
  }
  const feasible=work.filter(a=>candidates.get(a)!.length).sort(byPriority)
  if(work.length<=7)search(feasible,[])
  else for(const sort of [byPriority,(a:Task,b:Task)=>a.end-a.start-(b.end-b.start),(a:Task,b:Task)=>b.duration!-a.duration!,(a:Task,b:Task)=>a.start-b.start]){
    let chosen:Slot[]=[]
    for(const task of [...feasible].sort(sort))chosen=place(task,chosen)??chosen
    evaluate(chosen)
  }
  const busy=[...fixed,...best]
  const energy=busy.reduce((n,s)=>n+(s.task.energy??3),0)
  const slots=best.map(s=>{
    const before=busy.filter(b=>b.end<=s.start).sort((a,b)=>b.end-a.end)[0]
    const rest=before?' · '+(s.start-before.end)+' min after '+before.task.name:''
    return {...s,reason:'Priority '+priority(s.task)+(peak(s,p)?' · Peak hours':'')+rest}
  })
  const missed=work.filter(a=>!best.some(s=>s.task===a)).map(a=>({task:a,reason:
    !a.duration||a.duration<1?'Enter a duration.':first(a)+a.duration>Math.min(a.end,p.end)?'Not enough time left in this window.':
    candidates.get(a)!.length?'Other tasks took the available time.':'No gap fits the focus rounds, breaks and buffer.'}))
  return {slots,missed,energy,score,penalty:comfort(busy,p),rounds:rounds(best),
    close:busy.some((a,i)=>loud(a)&&busy.slice(i+1).some(b=>loud(b)&&gap(a,b)<30))}
}
