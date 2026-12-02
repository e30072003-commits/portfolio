'use strict';
(()=>{
  const accepted=document.cookie.split(';').some(c=>c.trim()==='ea_privacy=essential-v1');
  const panel=document.createElement('section');panel.className='privacy-banner';panel.setAttribute('aria-label','Настройки cookie');panel.hidden=accepted;
  panel.innerHTML='<button type="button" class="privacy-close" aria-label="Закрыть">×</button><p>Cookie запомнит ваш выбор<br>Без рекламы и аналитики</p><div class="privacy-actions"><button type="button" class="privacy-accept">Принять</button><button type="button" class="privacy-decline">Не принимать</button><a href="/portfolio/storage.html">Подробнее</a></div>';
  panel.querySelector('a').href='storage.html';
  document.body.append(panel);
  panel.querySelector('.privacy-accept').addEventListener('click',()=>{document.cookie='ea_privacy=essential-v1; Max-Age=15552000; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');panel.hidden=true});
  panel.querySelector('.privacy-decline').addEventListener('click',()=>{if(document.cookie.split(';').some(c=>c.trim().startsWith('ea_privacy=')))document.cookie='ea_privacy=; Max-Age=0; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');panel.hidden=true});
  panel.querySelector('.privacy-close').addEventListener('click',()=>panel.hidden=true);
  document.querySelectorAll('.privacy-reopen').forEach(button=>button.addEventListener('click',()=>{panel.hidden=false;panel.querySelector('.privacy-accept').focus()}));
})();
