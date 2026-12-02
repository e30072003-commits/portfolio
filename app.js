'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const names={presentations:'Презентация',sites:'Сайт',apps:'Приложение',other:'Дизайн и другое'};
let catalogLimit=20;
const matchesCategory=(w,c)=>c==='all'||(c==='featured'?Number.isInteger(w.featured):w.category===c||w.categories?.includes(c));
const ribbon=$('#project-ribbon'), windows=$('#windows'), dialog=$('#case-dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let works=[],items=[],nodes=[],filter='featured',phase=0,scale=1,selected=0,current=null,imageIndex=0,returnFocus=null,toastTimer;
const PITCH=196;
const previewCache=new Map(),PREVIEW_CACHE_LIMIT=12;
let frame=0,mode='idle',target=0,velocity=0,lastFrame=0,viewWidth=0,radius=706;
let pointerId=null,dragging=false,dragMoved=false,dragStartX=0,dragStartY=0,dragStartPhase=0,dragTarget=0,samples=[],suppressClickUntil=0,wheelTimer;
function icons(){window.lucide?.createIcons({attrs:{'stroke-width':2.4}})}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function mod(n,m){return((n%m)+m)%m}
function toast(s){$('.toast').textContent=s;$('.toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('.toast').classList.remove('show'),2400)}
function url(project=null,replace=false){const u=new URL(location.href);u.hash='';if(filter==='featured')u.searchParams.delete('filter');else u.searchParams.set('filter',filter);if(project)u.searchParams.set('project',project);else u.searchParams.delete('project');history[replace?'replaceState':'pushState']({case:!!project},'',u)}
function isLoop(){return items.length>=7}
function bound(value,elastic=false){if(isLoop())return value;const low=-(items.length-1)*PITCH;if(value>0)return elastic?value*.16:0;if(value<low)return low+(elastic?(value-low)*.16:0);return value}
function requestDraw(){if(!frame)frame=requestAnimationFrame(tick)}
function stopMotion(){mode='idle';velocity=0;clearTimeout(wheelTimer);if(frame)cancelAnimationFrame(frame);frame=0;lastFrame=0}
function measure(){
  const width=ribbon.clientWidth;if(width===viewWidth)return;viewWidth=width;
  const card=width<=760?Math.min(240,width*.64):Math.min(270,Math.max(220,width*.185));
  scale=card/170;radius=Math.max(300,viewWidth/(2*scale)-14);
  ribbon.style.height=Math.round((width<=760?344:390)*scale)+'px';
  requestDraw();
}
function parkPreview(node){
  const fragment=document.createDocumentFragment();fragment.append(...node.childNodes);
  previewCache.set(node,fragment);node.dataset.mounted='false';node.style.transform='';
  if(previewCache.size>PREVIEW_CACHE_LIMIT)previewCache.delete(previewCache.keys().next().value);
}
function mountPreview(node,index){
  const cached=previewCache.get(node);
  if(cached){node.append(cached);previewCache.delete(node)}
  else node.innerHTML=preview(items[index])+'<span class="open-case-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></span>';
  node.dataset.mounted='true';
}
function draw(){
  if(!items.length)return;
  const total=items.length*PITCH;
  ribbon.dataset.phase=phase.toFixed(4);
  let closest=Infinity,index=0;
  nodes.forEach((node,i)=>{
    let t=i*PITCH+phase;if(isLoop())t=mod(t+total/2,total)-total/2;
    if(Math.abs(t)<closest){closest=Math.abs(t);index=i}
    if(Math.abs(t)>viewWidth/scale/2+330){node.style.visibility='hidden';if(node.dataset.mounted==='true')parkPreview(node);return}
    const quad=Cylinder.geometry(t,radius,scale),visible=quad[1][0]>-viewWidth/2-12&&quad[0][0]<viewWidth/2+12;
    node.style.visibility=visible?'visible':'hidden';
    if(node.dataset.mounted!=='true')mountPreview(node,i);
    if(visible)node.style.transform=`matrix3d(${Cylinder.matrix(quad).join(',')})`;
  });
  if(selected!==index||$('#selected-name').textContent!==items[index].title){
    selected=index;$('#selected-name').textContent=items[index].title;$('#open-selected').setAttribute('aria-label','Смотреть проект '+items[index].title);
    $('#counter').textContent=`${index+1} / ${items.length}`;
  }
  $('#previous').disabled=items.length<2||(!isLoop()&&selected===0);
  $('#next').disabled=items.length<2||(!isLoop()&&selected===items.length-1);
}
function tick(now){
  frame=0;const dt=lastFrame?Math.min((now-lastFrame)/1000,.05):1/60;lastFrame=now;
  if(mode==='drag')phase=dragTarget;
  else if(mode==='settle'){
    const step=Cylinder.settle(phase,velocity,target,dt);phase=step.position;velocity=step.velocity;
    if(Math.abs(phase-target)<.015&&Math.abs(velocity)<.08){phase=target;mode='idle';velocity=0;lastFrame=0}
  }
  draw();if(mode==='settle')requestDraw();
}
function settleTo(value,initialVelocity=0){
  clearTimeout(wheelTimer);wheelTimer=undefined;
  target=bound(value);velocity=reduced.matches?0:initialVelocity;
  if(reduced.matches){phase=target;mode='idle';draw();return}
  mode='settle';lastFrame=0;requestDraw();
}
function centre(index){
  if(!items.length)return;
  let destination=-index*PITCH;
  if(isLoop()){const total=items.length*PITCH;destination=phase+mod(destination-phase+total/2,total)-total/2}
  settleTo(destination);
}
function go(direction){centre(isLoop()?mod(selected+direction,items.length):Math.max(0,Math.min(items.length-1,selected+direction)))}
function preview(work){return CoverDesign.render(work)}
function renderCatalog(){
  const q=$('#catalog-search').value.trim().toLocaleLowerCase('ru');
  const list=works.filter(w=>!q||[w.title,w.subtitle,w.task,w.solution,...(w.tags||[])].join(' ').toLocaleLowerCase('ru').includes(q)).sort((a,b)=>a.rank-b.rank);
  $('#catalog-total').textContent=works.length;$('#catalog-count').textContent=q?'Найдено: '+list.length:'В каталоге: '+list.length;
  if($('#catalog-panel').hidden)return;
  $('#catalog-grid').innerHTML=list.slice(0,catalogLimit).map(w=>`<button class="catalog-card" data-project="${w.id}" aria-label="Смотреть ${escapeHTML(w.title)}"><span class="catalog-art">${CoverDesign.render(w,{lazy:true})}</span><strong>${escapeHTML(w.title)}</strong><span>${escapeHTML(w.subtitle)}</span></button>`).join('');
  $('#catalog-empty').hidden=list.length>0;$('#catalog-more').hidden=list.length<=catalogLimit;
}
$('#catalog-toggle').addEventListener('click',()=>{const panel=$('#catalog-panel');panel.hidden=!panel.hidden;$('#catalog-toggle').setAttribute('aria-expanded',String(!panel.hidden));$('.catalog-symbol').textContent=panel.hidden?'+':'−';renderCatalog()});
$('#catalog-search').addEventListener('input',()=>{catalogLimit=20;renderCatalog()});
$('#catalog-more').addEventListener('click',()=>{catalogLimit+=20;renderCatalog()});
function setFilter(value,writeHistory=true){
  stopMotion();dragging=false;pointerId=null;ribbon.classList.remove('dragging');
  previewCache.clear();
  filter=value==='all'||value==='featured'||Object.hasOwn(names,value)?value:'featured';
  const ranked=works.filter(w=>matchesCategory(w,filter)).sort((a,b)=>(a.rank??99)-(b.rank??99));
  items=filter==='featured'?ranked.sort((a,b)=>a.featured-b.featured):ranked;phase=0;selected=0;
  windows.innerHTML=items.map(w=>`<button class="project-window" data-project="${w.id}" data-category="${w.category}" data-mounted="false" aria-label="Смотреть ${escapeHTML(w.title)}" style="--case-bg:${w.bg}"></button>`).join('');
  nodes=$$('.project-window');$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));$('.ribbon-controls').hidden=items.length<2;$('#counter').textContent=`1 / ${items.length}`;icons();measure();draw();catalogLimit=20;renderCatalog();if(writeHistory)url();
}
ribbon.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointerId!==null||items.length<2)return;
  stopMotion();pointerId=e.pointerId;dragging=true;dragMoved=false;dragStartX=e.clientX;dragStartY=e.clientY;dragStartPhase=phase;dragTarget=phase;samples=[{x:e.clientX,time:performance.now()}];
});
ribbon.addEventListener('pointermove',e=>{
  if(!dragging||e.pointerId!==pointerId)return;
  const dx=e.clientX-dragStartX,dy=e.clientY-dragStartY;
  if(!dragMoved&&Math.abs(dy)>Math.abs(dx)+7){dragging=false;pointerId=null;return}
  if(!dragMoved&&Math.abs(dx)<5)return;
  dragMoved=true;mode='drag';ribbon.classList.add('dragging');
  if(!ribbon.hasPointerCapture(e.pointerId))ribbon.setPointerCapture(e.pointerId);
  const now=performance.now();samples.push({x:e.clientX,time:now});samples=samples.filter(s=>now-s.time<100);
  dragTarget=bound(dragStartPhase+dx/scale,true);requestDraw();
});
function releaseVelocity(now){
  const first=samples[0],last=samples.at(-1);
  if(!first||!last||now-last.time>=80)return 0;
  let start=first,extreme=first,direction=0;
  for(const sample of samples.slice(1)){
    if(!direction){
      if(Math.abs(sample.x-start.x)<4)continue;
      direction=Math.sign(sample.x-start.x);extreme=sample;
    }else if(direction*(sample.x-extreme.x)>0)extreme=sample;
    // A real reversal starts a new velocity segment; sub-4px pointer noise does not.
    else if(direction*(sample.x-extreme.x)<=-4){start=extreme;extreme=sample;direction=-direction}
  }
  const elapsed=last.time-start.time;
  return direction&&elapsed>8?(last.x-start.x)/scale/(elapsed/1000):0;
}
function release(e,cancelled=false){
  if(!dragging||e.pointerId!==pointerId)return;
  dragging=false;pointerId=null;ribbon.classList.remove('dragging');
  if(!dragMoved){mode='idle';return}
  suppressClickUntil=performance.now()+400;phase=dragTarget;
  let speed=cancelled?0:releaseVelocity(performance.now());
  speed=reduced.matches?0:Math.max(-1600,Math.min(1600,speed));
  const projected=bound(phase+Math.max(-PITCH*2,Math.min(PITCH*2,speed*.16)));
  settleTo(Math.round(projected/PITCH)*PITCH,speed);
}
// Touch capture transfers from a child card to the ribbon; the child's loss bubbles.
ribbon.addEventListener('pointerup',e=>release(e));ribbon.addEventListener('pointercancel',e=>release(e,true));ribbon.addEventListener('lostpointercapture',e=>{if(e.target===ribbon)release(e,true)});window.addEventListener('pointerup',e=>release(e));
ribbon.addEventListener('wheel',e=>{
  if(e.ctrlKey||dragging||items.length<2)return;
  const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.1;
  if(!horizontal&&!e.shiftKey)return;
  e.preventDefault();const multiplier=e.deltaMode===1?18:e.deltaMode===2?viewWidth:1;
  const delta=(horizontal?e.deltaX:e.deltaY)*multiplier/scale;
  if(mode==='settle')stopMotion();mode='wheel';phase=bound(phase-delta,true);requestDraw();clearTimeout(wheelTimer);
  wheelTimer=setTimeout(()=>settleTo(Math.round(bound(phase)/PITCH)*PITCH),140);
},{passive:false});
ribbon.addEventListener('focusin',e=>{const card=e.target.closest('.project-window');if(!dragging&&card?.matches(':focus-visible'))centre(items.findIndex(w=>w.id===card.dataset.project))});
ribbon.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1)}});
$('#previous').addEventListener('click',()=>go(-1));$('#next').addEventListener('click',()=>go(1));$('#open-selected').addEventListener('click',()=>openCase(items[selected].id));

const narrowGallery=matchMedia('(max-width: 700px)');
function setImage(i){
  imageIndex=mod(i,current.images.length);
  const image=current.images[imageIndex];
  const media=(narrowGallery.matches && image.mobile) || image;
  const element=$('#case-image');
  element.src=media.src;
  element.alt=image.alt;
  element.width=media.width;
  element.height=media.height;
  $('#full-image').href=media.src;
  $('#case-caption').textContent=image.caption||image.alt;
  const wrap=$('.case-image-wrap');
  wrap.classList.toggle('is-portrait',media.height>media.width*1.25);
  wrap.classList.toggle('is-responsive-site',Boolean(image.mobile));
  $('#image-counter').textContent=`${imageIndex+1} / ${current.images.length}`;
  $$('#thumbnails button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===imageIndex)));
  $('#image-previous').disabled=$('#image-next').disabled=current.images.length<2;
}
narrowGallery.addEventListener('change',()=>{if(dialog.open && current)setImage(imageIndex)});
function setVideo(i){
  const clip=current?.videos?.[i];if(!clip)return;const v=$('#case-video');v.pause();v.src=clip.src;v.poster=clip.poster;v.classList.toggle('portrait-video',clip.portrait);$$('[data-video]').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
}
function prepareVideo(){const v=$('#case-video');v.pause();$('#case-video-wrap').hidden=!current.videos?.length;if(current.videos?.length){$('#video-choices').innerHTML=current.videos.map((x,i)=>`<button data-video="${i}" aria-pressed="false">${escapeHTML(x.label)}</button>`).join('');setVideo(0)}else{v.removeAttribute('src');v.load()}}
function setAlternativeDemo(demo){
  const link=$('#case-demo-alternative');
  link.hidden=!demo;
  if(demo){
    link.href=demo.url;
    link.textContent=demo.label;
  }else{
    link.removeAttribute('href');
  }
}
function openCase(id,writeHistory=true){
  const work=works.find(w=>w.id===id);if(!work)return;const wasOpen=dialog.open;if(!wasOpen)returnFocus=document.activeElement;current=work;stopMotion();prepareVideo();$('#case-title').textContent=work.title;$('#case-subtitle').textContent=work.subtitle;$('#case-kind').textContent=work.kind;$('#case-task').textContent=work.task;$('#case-solution').textContent=work.solution;$('.case-image-wrap').style.setProperty('--case-bg',work.bg);$('.case-image-wrap').classList.toggle('is-app',work.category==='apps');$('#case-contact').href='https://t.me/process_3?text='+encodeURIComponent('Привет! Посмотрел(а) проект «'+work.title+'». Хочу обсудить свою задачу: ');$('#case-demo').hidden=!work.demo;$('#case-demo').textContent=work.demoLabel||'Открыть работающий проект';$('#case-demo').href=work.demo||'#';setAlternativeDemo(work.alternativeDemo);$('#thumbnails').innerHTML=work.images.map((im,n)=>`<button data-image="${n}" aria-label="Экран ${n+1}" aria-pressed="false"><img src="${im.src}" alt="" loading="lazy"></button>`).join('');let sequence=items.includes(work)?items:works;$('#case-next').hidden=sequence.length<2;const next=sequence[mod(sequence.indexOf(work)+1,sequence.length)];$('#case-next').dataset.next=next.id;$('#case-next span').textContent=next.title;setImage(0);
  const story=$('#case-story');story.hidden=!work.story||work.demo===work.story;if(!story.hidden)story.href=work.story;
  const external=$('#case-external');external.hidden=!work.external;if(work.external)external.href=work.external;
  if(!wasOpen){dialog.showModal();document.body.style.overflow='hidden';if(!reduced.matches)gsap.fromTo(dialog,{opacity:0,y:18},{opacity:1,y:0,duration:.35,ease:'power2.out',clearProps:'transform,opacity'})}dialog.scrollTop=0;$('#case-close').focus({preventScroll:true});if(writeHistory)url(id,wasOpen);document.title=work.title+' | Егор Арлачев';
}
function closeCase(writeHistory=true){
  if(writeHistory&&history.state?.case){history.back();return}const id=current?.id;$('#case-video').pause();if(dialog.open)dialog.close();current=null;document.body.style.overflow='';if(writeHistory)url(null,true);document.title='Егор Арлачев | Сайты и приложения';if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else if(id)$(`[data-project="${id}"]`)?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{const card=e.target.closest('.project-window,.catalog-card');if(card){if(card.matches('.project-window')&&performance.now()<suppressClickUntil){e.preventDefault();return}openCase(card.dataset.project)}const category=e.target.closest('[data-filter]');if(category)setFilter(category.dataset.filter);const clip=e.target.closest('[data-video]');if(clip)setVideo(Number(clip.dataset.video));const thumb=e.target.closest('[data-image]');if(thumb)setImage(Number(thumb.dataset.image))});
$('#case-close').addEventListener('click',()=>closeCase());dialog.addEventListener('cancel',e=>{e.preventDefault();closeCase()});$('#image-previous').addEventListener('click',()=>setImage(imageIndex-1));$('#image-next').addEventListener('click',()=>setImage(imageIndex+1));dialog.addEventListener('keydown',e=>{if(e.target.closest('video'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setImage(imageIndex+(e.key==='ArrowRight'?1:-1))}});$('#case-next').addEventListener('click',()=>openCase($('#case-next').dataset.next));$('#share').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);toast('Ссылка на проект скопирована')}catch{toast('Ссылка на проект в адресной строке')}});
window.addEventListener('popstate',()=>{const p=new URLSearchParams(location.search),next=p.get('filter')||'featured';if(next!==filter)setFilter(next,false);if(p.has('project'))openCase(p.get('project'),false);else closeCase(false)});new ResizeObserver(measure).observe(ribbon);reduced.addEventListener('change',()=>{stopMotion();centre(selected)});icons();
fetch('data.json?v=baza-115',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Data unavailable');return r.json()}).then(data=>{works=data;const p=new URLSearchParams(location.search);setFilter(p.get('filter')||'featured',false);if(p.get('project'))openCase(p.get('project'),false);if(!reduced.matches)gsap.from('.hero-copy',{y:22,opacity:0,duration:.65,ease:'power2.out'})}).catch(()=>{windows.innerHTML='<p class="loading">Не получилось загрузить галерею. <a href="https://t.me/portfolio_Arlachev">Посмотреть работы в Telegram</a></p>'});
