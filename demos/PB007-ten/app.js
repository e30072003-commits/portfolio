(()=>{
 const defaults={finish:'chalk',room:'day',tone:'warm',intensity:70,angle:32,elevation:18,power:true},params=new URLSearchParams(location.search),invalid=[];
 const choice=(key,values)=>{if(!params.has(key))return defaults[key];if(values.includes(params.get(key)))return params.get(key);invalid.push(key);return defaults[key];};
 const number=(key,min,max)=>{if(!params.has(key))return defaults[key];const n=Number(params.get(key));if(Number.isFinite(n)&&n>=min&&n<=max)return n;invalid.push(key);return defaults[key];};
 let state={finish:choice('finish',['chalk','copper','graphite']),room:choice('room',['day','evening']),tone:choice('tone',['warm','neutral','cool']),intensity:number('intensity',10,100),angle:number('angle',0,360),elevation:number('elevation',6,60),power:params.has('power')?params.get('power')!=='0':true};
 if(params.has('power')&&!['0','1'].includes(params.get('power'))){invalid.push('power');state.power=defaults.power;}
 const base=document.body.dataset.base,paths={collection:'',object:'object/',light:'light/'},host=document.querySelector('.scene'),notice=document.querySelector('#notice');
 function announce(text){notice.textContent=text;}
 function query(){return new URLSearchParams({finish:state.finish,room:state.room,tone:state.tone,intensity:String(state.intensity),angle:String(Math.round(state.angle*10)/10),elevation:String(Math.round(state.elevation*10)/10),power:state.power?'1':'0'}).toString();}
 function controls(){document.body.dataset.room=state.room;for(const name of ['finish','room'])document.querySelectorAll('input[name="'+name+'"]').forEach(i=>i.checked=i.value===state[name]);const intensity=document.querySelector('#intensity');if(intensity){intensity.value=state.intensity;intensity.disabled=!state.power;document.querySelector('#intensity-value').value=state.intensity+'%';document.querySelector('#tone').value=state.tone;document.querySelector('#tone').disabled=!state.power;const power=document.querySelector('#power');power.setAttribute('aria-pressed',String(state.power));power.textContent=state.power?'Свет включён':'Свет выключен';}document.querySelector('#angle-value').textContent=Math.round(state.angle)+'°';document.querySelectorAll('a[data-route]').forEach(a=>a.href=base+paths[a.dataset.route]+'?'+query());history.replaceState(null,'',location.pathname+'?'+query());}
 function cameraMode(){const flat=host.dataset.renderer==='flat';document.querySelectorAll('[data-turn],#camera-reset').forEach(b=>b.disabled=flat);document.querySelector('#angle-value').hidden=flat;}
 host.addEventListener('rendererchange',cameraMode);
 const scene=new TenScene.Scene(host,state,next=>{state={...next};controls();});window.ten={scene,get state(){return {...state};},dimensions:TenScene.dimensions};
 function update(partial,message){state={...state,...partial};scene.update(state);controls();if(message)announce(message);}
 document.querySelectorAll('input[name="finish"]').forEach(i=>i.addEventListener('change',()=>update({finish:i.value})));
 document.querySelectorAll('input[name="room"]').forEach(i=>i.addEventListener('change',()=>update({room:i.value})));
 document.querySelectorAll('[data-turn]').forEach(b=>b.addEventListener('click',()=>scene.adjust({angle:state.angle+Number(b.dataset.turn)})));
 document.querySelector('#camera-reset').addEventListener('click',()=>update({angle:defaults.angle,elevation:defaults.elevation},'Исходный ракурс восстановлен.'));
 document.querySelector('#power')?.addEventListener('click',()=>update({power:!state.power}));
 document.querySelector('#intensity')?.addEventListener('input',e=>update({intensity:Number(e.target.value)}));
 document.querySelector('#tone')?.addEventListener('change',e=>update({tone:e.target.value}));
 document.querySelector('#reset')?.addEventListener('click',()=>update({...defaults},'Отделка, свет и ракурс возвращены к исходным.'));
 document.querySelector('#dimensions-toggle')?.addEventListener('click',e=>{const expanded=e.currentTarget.getAttribute('aria-expanded')!=='true';e.currentTarget.setAttribute('aria-expanded',String(expanded));e.currentTarget.textContent=expanded?'Скрыть габариты':'Показать габариты';document.querySelector('#dimensions').hidden=!expanded;});
 document.querySelectorAll('[data-dim]').forEach(e=>e.textContent=TenScene.dimensions[e.dataset.dim]);
 const drawing=document.querySelector('#dimensions svg');if(drawing)drawing.outerHTML=TenScene.frontOutline();
 document.querySelector('#download')?.addEventListener('click',async e=>{const button=e.currentTarget;button.disabled=true;try{const blob=await scene.png();if(!blob)throw Error('No PNG');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ten-skladka-'+state.finish+'-'+state.room+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);announce('Кадр подготовлен в PNG.');}catch(err){announce('Не удалось подготовить кадр. Попробуйте ещё раз.');}finally{button.disabled=false;}});
 controls();cameraMode();if(invalid.length)announce('Некоторые параметры ссылки заменены исходными значениями.');
})();
