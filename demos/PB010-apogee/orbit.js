(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ApogeeOrbit=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const mu=398600.435507,radius=6371,tau=Math.PI*2,rad=Math.PI/180,presets=[
    {id:'circle',title:'Почти круг',a:7200,e:.02,i:28,phase:.15,description:'Близкая к круговой учебная орбита: расстояние и скорость меняются мало. Наклонение раскрывается в пространственном виде.'},
    {id:'ellipse',title:'Вытянутая орбита',a:12000,e:.35,i:55,phase:.16,description:'У Земли аппарат движется быстрее, вдали — медленнее. Одинаковые доли времени проходят разные участки эллипса.'},
    {id:'polar',title:'Над полюсами',a:8000,e:.08,i:90,phase:.2,description:'Наклонение 90° поворачивает плоскость орбиты поперёк экватора. Это учебная геометрия, без реального спутника и вращения Земли.'}
  ];
  const norm=x=>((x%tau)+tau)%tau;
  function eccentric(M,e){M=norm(M);let E=M+e*Math.sin(M);for(let j=0;j<16;j++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-13)break;}return E;}
  function at(p,phase=p.phase||0){const M=norm(phase*tau),E=eccentric(M,p.e),b=p.a*Math.sqrt(1-p.e*p.e),x=p.a*(Math.cos(E)-p.e),y=b*Math.sin(E),i=p.i*rad,r=p.a*(1-p.e*Math.cos(E)),n=Math.sqrt(mu/p.a**3),dEdt=n/(1-p.e*Math.cos(E)),vx=-p.a*Math.sin(E)*dEdt,vy=b*Math.cos(E)*dEdt;return{phase:((phase%1)+1)%1,M,E,x,y,z:0,world:[x,y*Math.cos(i),y*Math.sin(i)],velocity:[vx,vy*Math.cos(i),vy*Math.sin(i)],r,altitude:r-radius,speed:Math.sqrt(mu*(2/r-1/p.a)),time:((phase%1)+1)%1*period(p),residual:E-p.e*Math.sin(E)-M};}
  function period(p){return tau*Math.sqrt(p.a**3/mu);}
  function facts(p){return{period:period(p),periapsis:p.a*(1-p.e),apoapsis:p.a*(1+p.e),perigee:p.a*(1-p.e)-radius,apogee:p.a*(1+p.e)-radius,valid:p.a*(1-p.e)>radius,energy:-mu/(2*p.a)};}
  function orbitPoints(p,count=180){return Array.from({length:count+1},(_,k)=>{const E=k/count*tau,x=p.a*(Math.cos(E)-p.e),y=p.a*Math.sqrt(1-p.e*p.e)*Math.sin(E),i=p.i*rad;return[x,y*Math.cos(i),y*Math.sin(i)];});}
  function csv(p,count=180){const header='time_s,phase,a_km,e,inclination_deg,x_km,y_km,z_km,r_km,altitude_km,speed_km_s';const rows=[];for(let j=0;j<=count;j++){const phase=j/count,v=at(p,phase);rows.push([phase*period(p),phase,p.a,p.e,p.i,...v.world,v.r,v.altitude,v.speed].map(n=>Number(n.toFixed(9))).join(','));}return header+'\n'+rows.join('\n')+'\n';}
  function validate(params){const defaults=presets.find(p=>p.id===params.get('id'))||presets[1],p={...defaults},bad=[];for(const [key,min,max]of [['a',7000,30000],['e',0,.65],['i',0,90],['phase',0,1]])if(params.has(key)){const raw=params.get(key),n=Number(raw);if(raw.trim()&&Number.isFinite(n)&&n>=min&&n<=max)p[key]=n;else bad.push(key);}return{params:p,bad};}
  return{mu,radius,tau,rad,presets,norm,eccentric,at,period,facts,orbitPoints,csv,validate};
});
