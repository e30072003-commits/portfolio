'use strict';
const node = id => document.getElementById(id);
const stories = [
  ['spitz','Шпиц','Шпиц, две фотографии из галереи салона'],
  ['yorkshire','Йоркширский терьер','Йорк, две фотографии из галереи салона'],
  ['small-dog','Маленькая собака','Две фотографии маленькой собаки из галереи салона'],
  ['shepherd','Овчарка','Овчарка и вычесанная шерсть в салоне']
];
let storyIndex = 0;
function showStory(index) {
  storyIndex = (index + stories.length) % stories.length;
  const [slug,title,alt] = stories[storyIndex];
  node('story-image').src = '../../concepts/bravo/assets/' + slug + '.webp';
  node('story-image').alt = alt;
  node('story-caption').textContent = title;
  document.querySelectorAll('[data-story]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.story===slug)));
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    node('story-image').animate([{transform:'translateX(7px)',opacity:.78},{transform:'translateX(0)',opacity:1}],{duration:220});
  }
}
document.querySelectorAll('[data-story]').forEach((button,index)=>button.addEventListener('click',()=>showStory(index)));
node('story-prev').onclick=()=>showStory(storyIndex-1);
node('story-next').onclick=()=>showStory(storyIndex+1);
let start=null;
node('swipe-pet').addEventListener('pointerdown',event=>{start=[event.clientX,event.clientY];node('swipe-pet').setPointerCapture(event.pointerId)});
node('swipe-pet').addEventListener('pointerup',event=>{
  if (!start) return;
  const dx=event.clientX-start[0],dy=event.clientY-start[1];
  if (Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.25) showStory(storyIndex+(dx<0?1:-1));
  start=null;
});
node('swipe-pet').addEventListener('pointercancel',()=>{start=null});

const dialog=node('request-dialog'),form=node('request-form'),pet=node('pet'),error=node('pet-error'),panel=node('draft-panel'),draft=node('draft-text');
let opener,previous='';
document.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>{
 opener=button; panel.hidden=true; error.hidden=true; node('copy-status').textContent='';
 pet.removeAttribute('aria-invalid'); dialog.showModal();
});
document.querySelector('[data-close]').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>opener?.focus());
dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()});
for (const f of [pet,node('service')]) f.addEventListener('input',()=>{panel.hidden=true;if(pet.value.trim()){error.hidden=true;pet.removeAttribute('aria-invalid')}});
form.onsubmit=e=>{
 e.preventDefault();
 if (!pet.value.trim()){error.hidden=false;pet.setAttribute('aria-invalid','true');pet.focus();return}
 const service=node('service').value;
 draft.value='Здравствуйте! Подскажите по уходу за питомцем: '+pet.value.trim()+'\n'+(service==='Нужна помощь с выбором'?'Помогите выбрать подходящий уход':'Услуга: '+service.toLowerCase())+'\nХочу уточнить состав, стоимость и время';
 panel.hidden=false;draft.focus();
};
node('copy-draft').onclick=async()=>{try{await navigator.clipboard.writeText(draft.value);node('copy-status').textContent='Текст скопирован'}catch{draft.focus();draft.select();node('copy-status').textContent='Скопируйте выделенный текст вручную'}};
dialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...dialog.querySelectorAll('button,input,textarea,select,a[href]')].filter(n=>n.getClientRects().length&&!n.disabled);if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}});
const menu=document.querySelector('.mobile-nav');
menu?.querySelectorAll('a').forEach(a=>a.onclick=()=>menu.open=false);
menu?.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}});

