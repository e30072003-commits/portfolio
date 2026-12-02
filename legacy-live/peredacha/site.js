(() => {
  'use strict';
  let chapters=window.HANDBOOK.chapters, slides=window.TRAINING_SLIDES, questions=window.TRAINING_QUIZ;
  const downloadFile=type=>window.PDF_URLS?.[window.HANDBOOK.id+'-'+type]||'downloads/'+window.HANDBOOK.id+'-'+type+'.pdf';
  const icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
  const icons=()=>window.lucide?.createIcons();
  const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normal=text=>text.toLocaleLowerCase('ru').replace(/ё/g,'е');
  const mount=document.querySelector('#knowledge-app'), dialog=document.querySelector('#reader-dialog');
  const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
  const enter=(element,distance=10)=>{if(!element||reduced.matches)return;element.animate([{opacity:.25,transform:`translateY(${distance}px)`},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'});};
  let readerOpener=null,returnFocus=true;
  const state={view:'book',chapter:'role',query:'',slide:0,q:0,answer:null,checked:false,score:0,done:false};
  function render(){
    mount.innerHTML=`<div class="reader-head"><div class="reader-tabs" role="tablist" aria-label="Разделы комплекта">${[['book','Руководство'],['slides','Занятие'],['quiz','Проверка']].map(([id,label])=>`<button role="tab" id="reader-tab-${id}" aria-controls="reader-panel" aria-selected="${state.view===id}" tabindex="${state.view===id?0:-1}" data-reader-view="${id}">${label}</button>`).join('')}</div><a href="${downloadFile('primer')}" download>${icon('download')}Скачать книгу</a></div><div id="reader-panel" role="tabpanel" aria-labelledby="reader-tab-${state.view}"></div>`;
    const panel=mount.querySelector('#reader-panel');
    if(state.view==='book'){
      panel.innerHTML=`<div class="chapter-mobile"><label for="chapter-select">Раздел руководства</label><select id="chapter-select">${chapters.map((c,i)=>`<option value="${c.id}" ${c.id===state.chapter?'selected':''}>${i+1}. ${c.title}</option>`).join('')}</select></div><div class="reader-layout"><aside class="reader-sidebar"><label class="search">${icon('search')}<input type="search" aria-label="Поиск по руководству" aria-controls="chapter-list" placeholder="Найти в руководстве" value="${esc(state.query)}"></label><p class="search-count" role="status"></p><nav id="chapter-list" class="chapter-list" aria-label="Содержание руководства"></nav></aside><article class="reader-article"></article></div>`;
      renderList();renderChapter(false);
    }else if(state.view==='slides')renderSlides();else renderQuiz();
    icons();enter(panel);
  }
  function renderList(){
    const found=chapters.filter(c=>normal(c.title+' '+c.intro+' '+c.body.replace(/<[^>]+>/g,' ')).includes(normal(state.query)));
    mount.querySelector('.search-count').textContent=state.query?`Найдено разделов: ${found.length}`:`Содержание · ${chapters.length} разделов`;
    mount.querySelector('.chapter-list').innerHTML=found.length?found.map(c=>`<button class="chapter-link ${state.chapter===c.id?'active':''}" data-chapter="${c.id}" ${state.chapter===c.id?'aria-current="page"':''}><span>${String(chapters.indexOf(c)+1).padStart(2,'0')}</span>${c.title}</button>`).join(''):'<div class="reader-empty">Ничего не найдено.<br><button class="text-button" data-clear-search>Сбросить поиск</button></div>';
  }
  function renderChapter(scroll=true){
    const i=chapters.findIndex(c=>c.id===state.chapter),c=chapters[i];
    mount.querySelector('.reader-article').innerHTML=`<p class="doc-kicker">${String(i+1).padStart(2,'0')} / ${c.label}</p><h2 tabindex="-1">${c.title}</h2><p class="doc-intro">${c.intro}</p><div class="doc-body">${c.body}</div><p class="doc-footer">${esc(window.HANDBOOK.name)} · Образец материалов<br>Не действующий регламент. Правила требуют проверки и адаптации.</p><nav class="chapter-pager" aria-label="Переход между разделами"><button data-chapter-prev ${i===0?'disabled':''}>${icon('arrow-left')}Назад</button><span>${i+1} / ${chapters.length}</span><button data-chapter-next ${i===chapters.length-1?'disabled':''}>Далее${icon('arrow-right')}</button></nav>`;
    mount.querySelector('#chapter-select').value=state.chapter;renderList();icons();
    if(scroll){const heading=mount.querySelector('.reader-article h2');heading.focus({preventScroll:true});if(dialog?.open)dialog.scrollTop=0;else mount.scrollIntoView({block:'start',behavior:'instant'});enter(mount.querySelector('.reader-article'));}
  }
  function renderSlides(){
    const s=slides[state.slide];
    mount.querySelector('#reader-panel').innerHTML=`<section class="reader-slides"><div class="slide-screen"><span class="slide-number">ВВОДНОЕ ЗАНЯТИЕ / ${state.slide+1} ИЗ ${slides.length}</span><h2>${s.title}</h2><p>${s.sub}</p><ul>${s.points.map(p=>`<li>${p}</li>`).join('')}</ul></div><div class="slide-controls"><button class="text-button" data-open-chapter="${s.chapter}">Раздел руководства ${icon('arrow-up-right')}</button><div><button class="icon-button" data-slide-prev aria-label="Предыдущий слайд" ${state.slide===0?'disabled':''}>${icon('arrow-left')}</button><button class="icon-button" data-slide-next aria-label="Следующий слайд" ${state.slide===slides.length-1?'disabled':''}>${icon('arrow-right')}</button></div></div><p class="quiz-disclosure">Пример вводного занятия. Материал для занятия с наставником.</p><a class="text-link" href="${downloadFile('training')}" download>Скачать презентацию в PDF ${icon('download')}</a></section>`;icons();
  }
  function renderQuiz(){
    const q=questions[state.q];
    mount.querySelector('#reader-panel').innerHTML=`<section class="reader-quiz">${state.done?`<p class="eyebrow">Самопроверка завершена</p><h2 class="quiz-title">${state.score===questions.length?'Основные правила понятны':'Есть темы для повторения'}</h2><p class="quiz-score">${state.score} из ${questions.length}</p><p class="quiz-disclosure">Это не допуск к работе. Следующий шаг: практическое задание и разбор с наставником.</p><div class="button-row"><button class="button primary" data-open-chapter="practice">К практическим заданиям ${icon('arrow-right')}</button><button class="text-button" data-quiz-reset>Пройти заново</button></div>`:`<p class="eyebrow">Вопрос ${state.q+1} из ${questions.length}</p><h2 class="quiz-question">${q.question}</h2><div class="quiz-options">${q.options.map((o,i)=>`<label><input type="radio" name="answer" value="${i}" ${state.answer===i?'checked':''} ${state.checked?'disabled':''}><span>${o}</span></label>`).join('')}</div>${state.checked?`<div class="quiz-feedback ${state.answer===q.correct?'good':'retry'}" role="status"><strong>${state.answer===q.correct?'Верно':'Разберём этот момент'}</strong><p>${q.reason}</p></div>`:''}<div class="quiz-actions"><button class="button primary" ${state.checked?'data-quiz-next':'data-quiz-check'} ${state.answer===null?'disabled':''}>${state.checked?(state.q===questions.length-1?'Результат':'Следующий вопрос'):'Проверить ответ'} ${icon('arrow-right')}</button></div><p class="quiz-disclosure">Ответы не отправляются и не сохраняются после закрытия страницы.</p>`}</section>`;icons();
  }
  function openChapter(id){if(!chapters.some(c=>c.id===id))return;state.chapter=id;state.view='book';state.query='';render();openReader();}
  function openReader(){if(dialog&&!dialog.open){readerOpener=document.activeElement;returnFocus=true;dialog.showModal();document.body.classList.add('modal-open');enter(dialog,18);}if(dialog)dialog.scrollTop=0;}
  document.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.openChapter)openChapter(b.dataset.openChapter);
    if(b.dataset.openView){state.view=b.dataset.openView;render();openReader();}
    if(b.hasAttribute('data-close-reader'))dialog?.close();
    if(b.hasAttribute('data-reader-contact')){returnFocus=false;dialog.close();document.querySelector('#contact').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});}
    if(b.dataset.readerView){state.view=b.dataset.readerView;render();mount.querySelector(`#reader-tab-${state.view}`).focus({preventScroll:true});}
    if(b.dataset.chapter){state.chapter=b.dataset.chapter;renderChapter();}
    if(b.hasAttribute('data-chapter-next')||b.hasAttribute('data-chapter-prev')){const i=chapters.findIndex(c=>c.id===state.chapter)+(b.hasAttribute('data-chapter-next')?1:-1);if(chapters[i]){state.chapter=chapters[i].id;renderChapter();}}
    if(b.hasAttribute('data-clear-search')){state.query='';mount.querySelector('input[type=search]').value='';renderList();}
    if(b.hasAttribute('data-slide-next')||b.hasAttribute('data-slide-prev')){const next=b.hasAttribute('data-slide-next');state.slide=Math.max(0,Math.min(slides.length-1,state.slide+(next?1:-1)));renderSlides();const control=mount.querySelector(next?'[data-slide-next]':'[data-slide-prev]');(control.disabled?mount.querySelector(next?'[data-slide-prev]':'[data-slide-next]'):control).focus({preventScroll:true});enter(mount.querySelector('.slide-screen'));}
    if(b.hasAttribute('data-quiz-check')&&state.answer!==null&&!state.checked){state.checked=true;if(state.answer===questions[state.q].correct)state.score++;renderQuiz();mount.querySelector('[data-quiz-next]').focus({preventScroll:true});enter(mount.querySelector('.quiz-feedback'),6);}
    if(b.hasAttribute('data-quiz-next')&&state.checked){if(state.q===questions.length-1)state.done=true;else state.q++;state.answer=null;state.checked=false;renderQuiz();const heading=mount.querySelector('.reader-quiz h2');heading.tabIndex=-1;heading.focus({preventScroll:true});enter(mount.querySelector('.reader-quiz'));}
    if(b.hasAttribute('data-quiz-reset')){Object.assign(state,{q:0,answer:null,checked:false,score:0,done:false});renderQuiz();}
  });
  mount.addEventListener('input',event=>{if(event.target.type==='search'){state.query=event.target.value;renderList();}});
  mount.addEventListener('change',event=>{if(event.target.id==='chapter-select'){state.chapter=event.target.value;renderChapter();}if(event.target.name==='answer'){state.answer=Number(event.target.value);mount.querySelector('[data-quiz-check]').disabled=false;}});
  dialog?.addEventListener('close',()=>{document.body.classList.remove('modal-open');if(returnFocus&&readerOpener?.isConnected)readerOpener.focus({preventScroll:true});});
  dialog?.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
  const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#mobile-nav');
  const closeMenu=()=>{if(!menu)return;nav.hidden=true;menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Открыть меню');};
  menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';nav.hidden=open;menu.setAttribute('aria-expanded',String(!open));menu.setAttribute('aria-label',open?'Открыть меню':'Закрыть меню');});
  nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();const tab=event.target.closest('[role=tab]');if(!tab||!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();const all=[...tab.parentElement.querySelectorAll('[role=tab]')],i=all.indexOf(tab),next=event.key==='Home'?0:event.key==='End'?all.length-1:(i+(event.key==='ArrowRight'?1:-1)+all.length)%all.length;all[next].click();all[next].focus({preventScroll:true});});
  function changeExample(id){
    const d=window.selectExample(id);
    chapters=d.chapters;slides=d.slides;questions=d.quiz;
    Object.assign(state,{view:'book',chapter:'role',query:'',slide:0,q:0,answer:null,checked:false,score:0,done:false});
    document.body.dataset.example=d.theme;
    document.querySelectorAll('button[data-example]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.example===d.id)));
    for(const [selector,value] of [['role',d.role],['short',d.short],['name',d.name],['description',d.description],['subtitle',d.subtitle]])
      document.querySelectorAll('[data-example-'+selector+']').forEach(e=>e.textContent=value);
    document.querySelectorAll('[data-route-point]').forEach(e=>e.textContent=d.route[Number(e.dataset.routePoint)]);
    document.querySelectorAll('[data-example-key]').forEach(e=>e.textContent=d.keywords[Number(e.dataset.exampleKey)]);
    const incidents=document.querySelector('[data-example-incidents]');
    if(incidents)incidents.innerHTML=d.incidents.map(([title],i)=>'<button data-open-chapter="errors"><span>0'+(i+1)+'</span><strong>'+esc(title)+'</strong>'+icon('arrow-up-right')+'</button>').join('');
    document.querySelectorAll('[data-book-download]').forEach(a=>a.href=downloadFile('primer'));
    document.querySelectorAll('[data-slides-download]').forEach(a=>a.href=downloadFile('training'));
    document.querySelectorAll('[data-library-link]').forEach(a=>a.href=window.LIBRARY_URLS?.[d.id]||'library.html?example='+d.id);
    render();icons();
    enter(document.querySelector('.book-stage'),12);
    try{const url=new URL(location.href);url.searchParams.set('example',d.id);history.replaceState(null,'',url);}catch{}
  }
  document.querySelectorAll('button[data-example]').forEach(b=>b.addEventListener('click',()=>changeExample(b.dataset.example)));
  changeExample(window.HANDBOOK.id);

  let statusTimer;
  document.addEventListener('click',event=>{const link=event.target.closest('a[download]');if(!link)return;link.classList.remove('download-requested');void link.offsetWidth;link.classList.add('download-requested');setTimeout(()=>link.classList.remove('download-requested'),1800);const status=document.querySelector('.action-status');if(status){clearTimeout(statusTimer);status.textContent='Запрошено скачивание файла';status.classList.add('visible');statusTimer=setTimeout(()=>status.classList.remove('visible'),3000);}});
  const sectionLinks=[...document.querySelectorAll('.desktop-nav a,#mobile-nav a')];
  const sectionTargets=['situations','result','process','scope','privacy','contact'].map(id=>document.getElementById(id)).filter(Boolean);
  if(sectionTargets.length){let queued=false;const updateNav=()=>{queued=false;let current='';for(const section of sectionTargets)if(section.getBoundingClientRect().top<window.innerHeight*.4)current=section.id;sectionLinks.forEach(link=>{if(link.hash==='#'+current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});document.querySelector('.site-header')?.classList.toggle('scrolled',window.scrollY>30);};window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(updateNav);}},{passive:true});updateNav();}
  if(!reduced.matches){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){enter(entry.target,16);observer.unobserve(entry.target);}},{threshold:.12});document.querySelectorAll('.pain-list article,.process-list li,.scope-grid article,.privacy-points article,.contact-copy,.next-step').forEach(el=>observer.observe(el));}

  const journey=document.querySelector('.journey');if(!journey)return;
  const track=journey.querySelector('.journey-track'),panels=[...journey.querySelectorAll('.tour-panel')],tabs=[...journey.querySelectorAll('[data-tour]')];
  let active=0,trigger=null,hintPlayed=false,hintAnimations=[],swipeStart=null;
  const viewport=journey.querySelector('.journey-window');
  const cancelHint=()=>{hintAnimations.forEach(animation=>animation.cancel());hintAnimations=[];};
  const dismissHint=()=>{hintPlayed=true;cancelHint();};
  journey.addEventListener('pointerdown',dismissHint,{passive:true});
  journey.addEventListener('keydown',dismissHint);
  reduced.addEventListener('change',()=>{if(reduced.matches)dismissHint();});
  viewport.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||!event.isPrimary||event.target.closest('button,a,input,select,textarea'))return;
    swipeStart={id:event.pointerId,x:event.clientX,y:event.clientY};
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointerup',event=>{
    if(!swipeStart||swipeStart.id!==event.pointerId)return;
    const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y;
    swipeStart=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)go(active+(dx<0?1:-1));
  });
  viewport.addEventListener('pointercancel',()=>{swipeStart=null;});
  viewport.addEventListener('lostpointercapture',()=>{swipeStart=null;});
  function activate(index){
    if(journey.dataset.active===String(index))return;
    cancelHint();
    const changed=active!==index;active=index;journey.dataset.active=String(index);
    tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});
    panels.forEach((p,i)=>{p.inert=i!==index;p.setAttribute('aria-hidden',String(i!==index));});
    journey.querySelector('[data-tour-prev]').disabled=index===0;
    journey.querySelector('[data-tour-next]').disabled=index===3;
    journey.querySelector('.journey-progress span').style.width=`${(index+1)*25}%`;
    journey.querySelector('[data-tour-status]').textContent=`${index+1} из 4 · ${tabs[index].textContent}`;
    requestAnimationFrame(() => { viewport.style.height = panels[index].offsetHeight + 'px'; });
    if(changed){const tab=tabs[index],list=tab.parentElement;list.scrollTo({left:Math.max(0,tab.offsetLeft-list.offsetLeft-12),behavior:reduced.matches?'instant':'smooth'});}
  }
  function go(index){cancelHint();index=Math.max(0,Math.min(3,index));if(trigger){window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*index/3,behavior:reduced.matches?'instant':'smooth'});}else{activate(index);track.style.transform=`translateX(-${index*100}%)`;}}
  tabs.forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.tour))));journey.querySelector('[data-tour-prev]').addEventListener('click',()=>go(active-1));journey.querySelector('[data-tour-next]').addEventListener('click',()=>go(active+1));
  const sizeJourney = () => { viewport.style.height = panels[active].offsetHeight + 'px'; };
  const panelObserver = new ResizeObserver(sizeJourney);
  panels.forEach(panel => panelObserver.observe(panel));
  document.fonts.ready.then(sizeJourney);
  activate(0);
  if(!reduced.matches){
    const hintObserver=new IntersectionObserver(entries=>{
      const entry=entries[0];
      if(!entry.isIntersecting){cancelHint();return;}
      if(hintPlayed||active!==0)return;
      hintPlayed=true;hintObserver.disconnect();
      const distance=window.innerWidth<=600?40:64;
      hintAnimations=panels.slice(0,2).map(panel=>panel.animate([
        {transform:'translateX(0)',offset:0},
        {transform:`translateX(-${distance}px)`,offset:.35},
        {transform:`translateX(-${distance}px)`,offset:.6},
        {transform:'translateX(0)',offset:1}
      ],{duration:1200,easing:'cubic-bezier(.25,.1,.25,1)'}));
    },{threshold:.25});
    hintObserver.observe(viewport);
  }
})();
