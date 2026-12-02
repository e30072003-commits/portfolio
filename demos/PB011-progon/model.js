(function(root){
  'use strict';
  const editions=[
    {id:'bereg',no:'01',title:'Берег',upper:'БЕРЕГ',kind:'Линия и пятно',palette:'blue',edition:40,description:'Длинные линии встречаются с круглым пятном. Там, где две формы пересекаются, появляется третий цвет.'},
    {id:'ritm',no:'02',title:'Ритм',upper:'РИТМ',kind:'Повтор и сдвиг',palette:'coal',edition:60,description:'Ряды коротких штрихов задают ритм, а вторая форма сбивает его. Маленький сдвиг меняет характер всего листа.'},
    {id:'pole',no:'03',title:'Поле',upper:'ПОЛЕ',kind:'Сетка и диагональ',palette:'green',edition:30,description:'Строгая сетка держит композицию. Диагональные полосы проходят через неё и собирают новый рисунок.'}
  ];
  const palettes={blue:{name:'Ультрамарин / оранжевый',a:'#2446cb',b:'#ef7740'},coal:{name:'Графит / коралловый',a:'#25262b',b:'#ed4d30'},green:{name:'Лесной / розовый',a:'#246b4d',b:'#de5379'}};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  function state(search){
    const q=new URLSearchParams(search),issues=[];
    const id=editions.some(e=>e.id===q.get('id'))?q.get('id'):'bereg';if(q.has('id')&&q.get('id')!==id)issues.push('id');
    const edition=editions.find(e=>e.id===id),palette=Object.hasOwn(palettes,q.get('ink'))?q.get('ink'):edition.palette;if(q.has('ink')&&!Object.hasOwn(palettes,q.get('ink')))issues.push('ink');
    const amount=k=>{if(!q.has(k))return 0;const raw=q.get(k),v=Number(raw);if(!raw.trim()||!Number.isFinite(v)||Math.abs(v)>2||Math.abs(v*4-Math.round(v*4))>1e-8){issues.push(k);return 0;}return v;};
    const view=['overprint','a','b'].includes(q.get('view'))?q.get('view'):'overprint';if(q.has('view')&&view!==q.get('view'))issues.push('view');
    return {id,palette,dx:amount('x'),dy:amount('y'),view,issues};
  }
  const marks='<path d="M2 5h6M5 2v6M309 5h6M312 2v6M2 435h6M5 432v6M309 435h6M312 432v6" fill="none" stroke="currentColor" stroke-width=".25"/>';
  function graphics(id){
    if(id==='bereg')return [Array.from({length:27},(_,i)=>{const y=106+i*8;return '<path d="M-20 '+y+' C65 '+(y-76)+' 170 '+(y+68)+' 317 '+(y-9)+'" fill="none" stroke="currentColor" stroke-width="2.2"/>';}).join(''),'<circle cx="207" cy="209" r="94"/><rect x="17" y="347" width="198" height="9"/>'];
    if(id==='ritm')return [Array.from({length:16},(_,row)=>Array.from({length:7},(_,col)=>'<rect x="'+(15+col*39)+'" y="'+(104+row*16)+'" width="25" height="5"/>').join('')).join(''),'<path d="M72 84h43v290H72zM177 84h43v290h-43z"/><circle cx="146" cy="225" r="76"/>'];
    return [Array.from({length:9},(_,row)=>Array.from({length:8},(_,col)=>(row+col)%2===0?'<rect x="'+(15+col*34)+'" y="'+(105+row*28)+'" width="26" height="20"/>':'').join('')).join(''),Array.from({length:8},(_,i)=>'<path d="M'+(-160+i*69)+' 360l240-260" fill="none" stroke="currentColor" stroke-width="17"/>').join('')];
  }
  function svg(s){
    const e=editions.find(e=>e.id===s.id)||editions[0],p=Object.hasOwn(palettes,s.palette)?palettes[s.palette]:palettes[e.palette],g=graphics(e.id),mono=s.view!=='overprint',a=mono?'#000000':p.a,b=mono?'#000000':p.b;
    const clip='clip-'+e.id;
    const common='<text x="18" y="21" font-size="3.3" letter-spacing=".55">ПРОГОН / ГРАФИЧЕСКИЕ ЭТЮДЫ / 2026</text><text x="16" y="70" font-size="45" font-weight="700" letter-spacing="-2">'+e.upper+'</text><text x="18" y="387" font-size="5.2" font-weight="700">'+esc(e.kind)+'</text><text x="18" y="396" font-size="3.2">ЭТЮД '+e.no+' · 297 × 420 ММ · ДВЕ ФОРМЫ</text><rect x="18" y="405" width="12" height="5"/>';
    const layer=(name,color,content,transform,blend)=>'<g data-plate="'+name+'" color="'+color+'" fill="currentColor"'+(transform?' transform="'+transform+'"':'')+(blend?' style="mix-blend-mode:multiply"':'')+'><g transform="translate(10 10)" clip-path="url(#'+clip+')">'+content+'</g>'+marks+'</g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="317mm" height="440mm" viewBox="0 0 317 440" role="img" aria-labelledby="title-'+e.id+'" font-family="Arial, sans-serif"><title id="title-'+e.id+'">'+esc(e.title)+' — '+(mono?'монохромная форма '+s.view.toUpperCase():'совмещение двух форм')+'</title><desc>Учебная векторная проба. Поле листа 297 на 420 мм, по 10 мм для меток. Сдвиг второй формы '+s.dx+'; '+s.dy+' мм. Не физическая цветопроба.</desc><defs><clipPath id="'+clip+'"><rect width="297" height="420"/></clipPath></defs><g style="isolation:isolate"><rect width="317" height="440" fill="'+(mono?'#ffffff':'#f6f1e9')+'"/>'+(s.view!=='b'?layer('a',a,common+g[0],'',false):'')+(s.view!=='a'?layer('b',b,g[1]+'<rect x="25" y="405" width="12" height="5"/><text x="276" y="410" text-anchor="end" font-size="9" font-weight="700">'+e.no+'</text>','translate('+s.dx+' '+s.dy+')',!mono):'')+'</g></svg>';
  }
  const api={editions,palettes,state,svg};if(typeof module==='object'&&module.exports)module.exports=api;else root.PrintLab=api;
})(typeof window==='object'?window:globalThis);
