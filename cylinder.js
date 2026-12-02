/* Reelmark's inside-cylinder proportions, applied to 680 x 1120 source planes, with the original 170 x 280 geometry. */
(function(root){
  'use strict';
  function geometry(t,radius,scale){
    const d=Math.abs(t)/radius;
    const width=170+48*d*d;
    const ql=Math.abs(t-width/2)/radius,qr=Math.abs(t+width/2)/radius;
    const left=280+92*Math.pow(ql,2.6),right=280+92*Math.pow(qr,2.6);
    const x=t*(1+.083*Math.pow(t/radius,2)),y=-12*d*d;
    return [[x-width/2,y-left/2],[x+width/2,y-right/2],[x+width/2,y+right/2],[x-width/2,y+left/2]].map(p=>p.map(v=>v*scale));
  }
  function matrix(q,density=4){
    const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q;
    const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2;
    const sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;
    const g=(sx*dy2-dx2*sy)/den,h=(dx1*sy-sx*dy1)/den;
    const w=170*density,height=280*density;
    return [(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+h*x3)/height,(y3-y0+h*y3)/height,0,h/height,0,0,1,0,x0,y0,0,1];
  }
  function settle(position,velocity,target,dt){
    const omega=11,error=position-target,b=velocity+omega*error,decay=Math.exp(-omega*dt);
    return {position:target+(error+b*dt)*decay,velocity:(velocity-omega*b*dt)*decay};
  }
  const api={geometry,matrix,settle};if(typeof module==='object'&&module.exports)module.exports=api;else root.Cylinder=api;
})(typeof window==='object'?window:globalThis);
