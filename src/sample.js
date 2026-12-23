// Synthetic local-time observations, one per quarter hour.
export function sample(n) {
 const rows=['Date,Time,Temp,Pres,Hum,Light,Soil,ExternalTemp,Power,Current,BusVoltage,SupplyVoltage']
 const pad=x=>String(x).padStart(2,'0')
 const now=Date.now()
 for(let k=288;k>=0;k--){
  const d=new Date(now-k*900000)
  const phase=(d.getHours()+d.getMinutes()/60-8)*Math.PI/12
  const t=19+n+5*Math.sin(phase)+Math.cos(k/17)
  const current=32+n+3*Math.sin(k/7)
  const values=[t,1012+4*Math.cos(k/30),70-16*Math.sin(phase)+n,Math.max(0,8000*Math.cos(phase-1)),31+n+k/38,t-2,current*3.3,current,3.3,3.4]
  rows.push([d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),pad(d.getHours())+':'+pad(d.getMinutes())+':00',...values.map(x=>x.toFixed(1))].join(','))
 }
 return rows.join('\n')
}
