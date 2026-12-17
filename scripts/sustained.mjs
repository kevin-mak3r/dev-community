const base=process.argv[2];
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base))throw Error('local only');
const paths=['/posts','/topics','/search?q=MongoDB','/tags'];
const start=performance.now(), times=[];
const errors={};
for(let i=0;i<90;i++){
  await new Promise(r=>setTimeout(r,Math.max(0,start+i*2000-performance.now())));
  await Promise.all(Array.from({length:6},async(_,j)=>{
    const t=performance.now();
    try{
      const res=await fetch(base+'/api'+paths[(i+j)%4],{signal:AbortSignal.timeout(5000)});
      if(!res.ok)throw Error(String(res.status));
      const data=await res.json();
      if((i+j)%4===0&&!data.items.length)throw Error('empty');
      times.push(performance.now()-t);
    }catch(e){errors[e.message]=(errors[e.message]??0)+1}
  }));
}
times.sort((a,b)=>a-b);
console.log({n:times.length,seconds:(performance.now()-start)/1000,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],errors});
if(times.length!==540)process.exitCode=1;
