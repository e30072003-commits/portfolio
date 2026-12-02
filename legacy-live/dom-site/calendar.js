// Calendar dates stay in local civil time. UTC is used only for day arithmetic.
export const isoDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export function addDays(iso, days) { const date=new Date(`${iso}T12:00:00Z`); date.setUTCDate(date.getUTCDate()+days); return date.toISOString().slice(0,10); }
export function shiftMonth(iso, months) { const [y,m,d]=iso.split('-').map(Number); const month=new Date(Date.UTC(y,m-1+months,1)); const last=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate(); month.setUTCDate(Math.min(d,last)); return month.toISOString().slice(0,10); }
export const nightsBetween=(start,end)=>Math.round((Date.parse(`${end}T12:00:00Z`)-Date.parse(`${start}T12:00:00Z`))/86400000);
export const dateLabel=(iso,year=false)=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',...(year?{year:'numeric'}:{})}).format(new Date(`${iso}T12:00:00`));
export function chooseDate(state,iso,min){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso<min) return state;
  if(state.mode==='single')return {...state,start:iso,end:'',field:'start'};
  if(state.field==='start'||!state.start||iso<=state.start)return {...state,start:iso,end:'',field:'end'};
  return {...state,end:iso,field:'start'};
}
export function nightLabel(count){return `${count} ${count%100>=11&&count%100<=14?'ночей':count%10===1?'ночь':count%10>=2&&count%10<=4?'ночи':'ночей'}`;}
export class DatePicker{
  constructor(root){
    this.root=root; this.min=isoDate(); this.state={mode:root.dataset.mode,start:'',end:'',field:'start'}; this.month=this.min.slice(0,7)+'-01'; this.focusDate=this.min;
    this.body=root.querySelector('tbody'); this.title=root.querySelector('#calendar-month'); this.status=root.querySelector('.calendar-status'); this.prev=root.querySelector('.calendar-prev');
    root.querySelector('table').setAttribute('aria-multiselectable',String(this.state.mode==='range'));
    root.querySelectorAll('[data-date-field]').forEach(button=>button.addEventListener('click',()=>{this.state.field=button.dataset.dateField;if(!this.state.start)this.state.field='start';this.focusDate=this.state.field==='end'?(this.state.end||addDays(this.state.start,1)):(this.state.start||this.min);this.month=this.focusDate.slice(0,7)+'-01';this.render(true);}));
    this.prev.addEventListener('click',()=>this.moveMonth(-1));root.querySelector('.calendar-next').addEventListener('click',()=>this.moveMonth(1));
    root.querySelector('.calendar-reset').addEventListener('click',()=>{this.state={...this.state,start:'',end:'',field:'start'};this.focusDate=this.min;this.month=this.min.slice(0,7)+'-01';this.render();this.sync();});
    this.body.addEventListener('click',event=>{const button=event.target.closest('[data-day]');if(!button||button.disabled)return;this.min=isoDate();this.state=chooseDate(this.state,button.dataset.day,this.min);this.focusDate=button.dataset.day;this.render(true);this.sync();});
    this.body.addEventListener('keydown',event=>this.onKey(event));this.render();
  }
  refresh(){this.min=isoDate();if(this.state.start&&this.state.start<this.min){this.state={...this.state,start:'',end:'',field:'start'};this.sync();}if(this.month<this.min.slice(0,7)+'-01')this.month=this.min.slice(0,7)+'-01';if(this.focusDate<this.min)this.focusDate=this.min;this.render();}
  moveMonth(delta){const target=shiftMonth(this.month,delta);if(target.slice(0,7)<this.min.slice(0,7))return;this.month=target;this.focusDate=this.month<this.min?this.min:this.month;this.render();}
  onKey(event){
    const button=event.target.closest('[data-day]');if(!button)return;const current=button.dataset.day;let next;
    const day=(new Date(`${current}T12:00:00Z`).getUTCDay()+6)%7;
    if(event.key==='ArrowLeft')next=addDays(current,-1);if(event.key==='ArrowRight')next=addDays(current,1);if(event.key==='ArrowUp')next=addDays(current,-7);if(event.key==='ArrowDown')next=addDays(current,7);if(event.key==='Home')next=addDays(current,-day);if(event.key==='End')next=addDays(current,6-day);if(event.key==='PageUp')next=shiftMonth(current,event.shiftKey?-12:-1);if(event.key==='PageDown')next=shiftMonth(current,event.shiftKey?12:1);
    if(!next)return;event.preventDefault();if(next<this.min)next=this.min;this.focusDate=next;this.month=next.slice(0,7)+'-01';this.render(true);
  }
  render(focus=false){
    const [y,m]=this.month.split('-').map(Number),offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7,total=new Date(Date.UTC(y,m,0)).getUTCDate();
    this.title.textContent=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(new Date(y,m-1,1));this.prev.disabled=this.month.slice(0,7)<=this.min.slice(0,7);
    if(this.focusDate.slice(0,7)!==this.month.slice(0,7))this.focusDate=this.month<this.min?this.min:this.month;
    let markup='';
    // Six rows keep the date fields and submit button still when months change.
    for(let cell=0;cell<42;cell++){
      if(cell%7===0)markup+='<tr>';const num=cell-offset+1;
      if(num<1||num>total)markup+='<td></td>';else{
        const iso=`${this.month.slice(0,7)}-${String(num).padStart(2,'0')}`,{start,end}=this.state,selected=iso===start||iso===end,inRange=!!(start&&end&&iso>start&&iso<end),past=iso<this.min;
        const cls=[selected?'selected':'',inRange?'in-range':'',end&&iso===start?'range-start':'',end&&iso===end?'range-end':''].filter(Boolean).join(' ');
        markup+=`<td class="${cls}" aria-selected="${selected||inRange}"><button type="button" data-day="${iso}" aria-label="${dateLabel(iso,true)}" ${iso===this.min?'aria-current="date"':''} ${past?'disabled':''} tabindex="${!past&&iso===this.focusDate?'0':'-1'}">${num}</button></td>`;
      }if(cell%7===6)markup+='</tr>';
    }
    this.body.innerHTML=markup;
    const s=this.state;
    this.root.querySelectorAll('[data-date-field]').forEach(button=>{const isStart=button.dataset.dateField==='start',value=isStart?s.start:s.end;button.classList.toggle('is-active',s.field===button.dataset.dateField);button.querySelector('strong').textContent=value?dateLabel(value):'Выберите день';});
    this.status.textContent=s.mode==='single'?(s.start?dateLabel(s.start,true):'Выберите день визита'):s.end?`${nightLabel(nightsBetween(s.start,s.end))} · ${dateLabel(s.start)} — ${dateLabel(s.end)}`:s.start?'Теперь выберите день выезда':'Сначала выберите день заезда';
    if(focus)this.body.querySelector(`[data-day="${this.focusDate}"]`)?.focus({preventScroll:true});
  }
  sync(){const form=this.root.closest('form');if(this.state.mode==='single')form.elements.date.value=this.state.start;else{form.elements.arrival.value=this.state.start;form.elements.departure.value=this.state.end;}form.dispatchEvent(new Event('change',{bubbles:true}));}
  validate(){this.refresh();if(!this.state.start)return this.state.mode==='single'?'Выберите дату визита в календаре.':'Выберите дату заезда в календаре.';if(this.state.mode==='range'&&(!this.state.end||this.state.end<=this.state.start))return 'Выберите дату выезда после дня заезда.';return '';}
}
