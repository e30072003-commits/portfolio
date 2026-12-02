'use strict';
/* Real text and source artwork stay sharp at both card and catalog sizes. */
window.CoverDesign={render(work,{lazy=false}={}){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const c=work.cover||{},style=c.style||'screens',title=c.title||work.title,label=c.label||work.subtitle;
  const art=c.art||work.coverArt||work.images[0];
  const img=(im,cls='')=>im?`<img class="${cls}" src="${esc(im.src)}" width="${im.width}" height="${im.height}" alt="" draggable="false" decoding="async" ${lazy?'loading="lazy"':''}>`:'';
  if(c.style==='poster')return `<span class="designed-cover poster-cover">${img(art)}</span>`;
  const colors=`--cover-bg:${c.bg||work.bg};--cover-ink:${c.ink||'#173429'};--cover-accent:${c.accent||c.ink||'#173429'};--cover-position:${c.position||'50% 50%'};--cover-title:${c.size||13}cqw`;
  let visual='';
  if(style==='device')visual=`<span class="cover-device">${img(art)}</span>`;
  else if(style==='screens'||style==='technical')visual=`<span class="cover-sheets">${work.images.slice(0,2).map((im,i)=>img(im,'sheet sheet-'+i)).join('')}</span>`;
  else if(style==='collage'){const portrait=work.images[0].height>work.images[0].width;visual=`<span class="cover-tiles ${portrait?'is-portrait':''}">${work.images.slice(0,portrait?2:3).map((im,i)=>img(im,'tile tile-'+i)).join('')}</span>`}
  else visual=`<span class="cover-picture">${img(art)}</span>`;
  return `<span class="designed-cover cover-${esc(style)} theme-${esc(work.id)}" style="${colors}"><span class="cover-label">${esc(label)}</span><strong class="cover-title">${esc(title).replace(/\|/g,'<br>')}</strong>${c.detail?`<span class="cover-detail">${esc(c.detail)}</span>`:''}${visual}${c.note?`<span class="cover-note">${esc(c.note)}</span>`:''}</span>`;
}};
