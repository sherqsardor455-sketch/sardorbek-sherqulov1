(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const qs = s => [...document.querySelectorAll(s)];
  const prefers = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = by('motion-stage'), canvas = by('orbit-canvas'), ctx = canvas.getContext('2d');
  let paused = prefers.matches, inView = true, frame = 0, W = 0, H = 0, dpr = 1, time = 0, previous = 0;
  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  const PI = Math.PI, TAU = PI * 2;
  const stars = Array.from({length:54}, (_,i) => ({
    angle: i * 2.399963229728653, radius: .33 + ((i * 73) % 100)/126,
    height: Math.sin(i * 3.71) * .94, size: i%7===0?2:1
  }));
  function rot(p, x, y, z) {
    let [a,b,c] = p;
    let ca=Math.cos(x),sa=Math.sin(x),cb=Math.cos(y),sb=Math.sin(y),cc=Math.cos(z),sc=Math.sin(z);
    [b,c] = [b*ca-c*sa,b*sa+c*ca];
    [a,c] = [a*cb+c*sb,-a*sb+c*cb];
    return [a*cc-b*sc,a*sc+b*cc,c];
  }
  function project(p, radius) {
    const perspective = 3.2 / (3.2 - p[2]);
    return {x: W*.5 + p[0]*radius*perspective, y:H*.47+p[1]*radius*perspective, z:p[2], scale:perspective};
  }
  function drawRing(radius, angle, tilt, spin, color, thickness, count=104) {
    const points=[];
    for(let i=0;i<=count;i++){
      const u=i/count*TAU;
      points.push(project(rot([Math.cos(u)*angle,Math.sin(u)*angle,0],tilt,spin,.08+time*.00003),radius));
    }
    const bands=[[],[],[],[]];
    for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i];bands[Math.max(0,Math.min(3,Math.floor((p.z+1.4)/2.8*4)))].push([p,q])}
    for(let i=0;i<bands.length;i++){ctx.beginPath();ctx.strokeStyle=color+(52+i*36).toString(16).padStart(2,'0');ctx.lineWidth=thickness*(.82+i*.12);for(const [p,q] of bands[i]){ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)}ctx.stroke()}
    for(let i=0;i<3;i++){
      const f=(i/3+time*.000055)%(1),p=points[Math.floor(f*count)];
      ctx.beginPath();ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=13;ctx.arc(p.x,p.y,2.8*p.scale,0,TAU);ctx.fill();ctx.shadowBlur=0;
    }
  }
  function draw() {
    if(!ctx || !W || !H)return;
    ctx.clearRect(0,0,W,H);
    const radius = Math.min(W,H)*.415;
    mouseX += (targetX - mouseX)*.074; mouseY += (targetY-mouseY)*.074;
    const ax=.41+mouseY*.23, ay=time*.00019+mouseX*.35;
    const grad=ctx.createRadialGradient(W*.5,H*.47,radius*.22,W*.5,H*.47,radius*1.35);
    grad.addColorStop(0,'#567bfa02');grad.addColorStop(.5,'#6c9cff16');grad.addColorStop(1,'#5c78ff00');
    ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    // Three dimensional toroidal mesh. Both rotation and perspective use z coordinates.
    const projected=[], major=1, minor=.085, U=64,V=8;
    for(let i=0;i<U;i++){
      const u=i/U*TAU;const row=[];
      for(let j=0;j<V;j++){
        const v=j/V*TAU;
        row.push(project(rot([(major+minor*Math.cos(v))*Math.cos(u),(major+minor*Math.cos(v))*Math.sin(u),minor*Math.sin(v)],ax,ay,.22),radius));
      } projected.push(row);
    }
    const bands=[[],[],[],[]];
    function line(p,q){const depth=(p.z+q.z)*.5;const band=Math.max(0,Math.min(3,Math.floor((depth+1.3)/2.6*4)));bands[band].push([p,q])}
    for(let i=0;i<U;i++)for(let j=0;j<V;j++){line(projected[i][j],projected[(i+1)%U][j]);if(i%3===0)line(projected[i][j],projected[i][(j+1)%V]);}
    for(let i=0;i<bands.length;i++){ctx.beginPath();ctx.strokeStyle='rgba(133,172,255,'+(.09+i*.055)+')';ctx.lineWidth=.7;for(const [p,q] of bands[i]){ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)}ctx.stroke()}
    drawRing(radius,1.1,1.02+mouseY*.3,ay*.45+.55,'#83a9ff',1.2);
    drawRing(radius,1.23,.57-mouseY*.25,-ay*.35-.62,'#ae8aff',1.1);
    drawRing(radius,.91,1.45+mouseX*.3,ay*.28-.6,'#62d6ff',.8,96);
    // Space particles are projected from seeded 3D positions; no random flicker.
    for(const s of stars){const p=project(rot([Math.cos(s.angle)*s.radius,s.height,Math.sin(s.angle)*s.radius],ax,ay*.48,.12),radius);
      ctx.beginPath();ctx.fillStyle=p.z>.1?'rgba(172,204,255,.68)':'rgba(120,143,220,.3)';ctx.arc(p.x,p.y,s.size*p.scale,0,TAU);ctx.fill();
    }
  }
  function tick(ts) {frame=0;if(paused||!inView||document.hidden)return;if(previous&&ts-previous<30){frame=requestAnimationFrame(tick);return}if(previous)time+=Math.min(65,ts-previous);previous=ts;draw();frame=requestAnimationFrame(tick)}
  function start(){if(!frame&&!paused&&inView&&!document.hidden){previous=0;frame=requestAnimationFrame(tick)}}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;previous=0}
  function resize(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(1.8,devicePixelRatio||1);canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);draw()}}
  function setMotion(value){paused=value;document.body.classList.toggle('motion-paused',paused);by('motion-toggle').setAttribute('aria-pressed',String(paused));by('motion-label').textContent=paused?'Harakatni yoqish':'Harakatni to‘xtatish';by('motion-toggle').querySelector('.pause-symbol').textContent=paused?'▷':'Ⅱ';if(paused){targetX=targetY=mouseX=mouseY=0;stage.style.setProperty('--rx','0deg');stage.style.setProperty('--ry','0deg');stop();draw()}else start()}
  by('motion-toggle').addEventListener('click',()=>setMotion(!paused));
  prefers.addEventListener?.('change',event=>setMotion(event.matches));
  stage.addEventListener('pointermove',e=>{if(paused||e.pointerType==='touch')return;const b=stage.getBoundingClientRect();targetX=((e.clientX-b.left)/b.width-.5)*2;targetY=((e.clientY-b.top)/b.height-.5)*2;stage.style.setProperty('--rx',(-targetY*7)+'deg');stage.style.setProperty('--ry',(targetX*9)+'deg')});
  stage.addEventListener('pointerleave',()=>{targetX=targetY=0;stage.style.setProperty('--rx','0deg');stage.style.setProperty('--ry','0deg')});
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(stage);else addEventListener('resize',resize);
  if(typeof IntersectionObserver!=='undefined'){
    const reveal=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('visible');reveal.unobserve(entry.target)}},{threshold:.09});
    qs('.reveal').forEach(el=>reveal.observe(el));
    new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)start();else stop()},{threshold:.02}).observe(stage);
    document.body.classList.add('motion-enabled');
  }
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());setMotion(paused);resize();start();
  let scrollBusy=false;
  function syncScroll(){const top=window.scrollY,max=document.documentElement.scrollHeight-innerHeight;by('scroll-progress').style.width=(max>0?100*top/max:0)+'%';let chosen='hero';for(const section of qs('main>section[id]'))if(section.getBoundingClientRect().top<=Math.max(130,innerHeight*.28))chosen=section.id;qs('#links a').forEach(a=>{const active=a.getAttribute('href')==='#'+chosen;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});scrollBusy=false}
  addEventListener('scroll',()=>{if(!scrollBusy){scrollBusy=true;requestAnimationFrame(syncScroll)}},{passive:true});syncScroll();
  function wireFilter(buttons,items,buttonKey,itemKey,onChange){
    const bs=qs(buttons),it=qs(items);bs.forEach(b=>b.addEventListener('click',()=>{const value=b.dataset[buttonKey];bs.forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});it.forEach(x=>{x.hidden=value!=='all'&&x.dataset[itemKey]!==value;if(!x.hidden)x.classList.add('visible')});onChange?.()}));
  }
  wireFilter('[data-resume-filter]','[data-resume-type]','resumeFilter','resumeType');
  wireFilter('[data-project-filter]','[data-project-type]','projectFilter','projectType',()=>{by('project-list').scrollLeft=0;updateCarousel()});
  const list=by('project-list');
  function updateCarousel(){by('prev').disabled=list.scrollLeft<=2;by('next').disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-2}
  function shiftCards(dir){const card=qs('.project-card').find(x=>!x.hidden);if(card)list.scrollBy({left:dir*(card.getBoundingClientRect().width+18),behavior:paused?'instant':'smooth'})}
  by('prev').addEventListener('click',()=>shiftCards(-1));by('next').addEventListener('click',()=>shiftCards(1));list.addEventListener('scroll',updateCarousel,{passive:true});addEventListener('resize',updateCarousel);updateCarousel();
  const info={
    data:{category:'DATA ANALYTICS',title:'Statistik tahlil platformasi',image:'assets/analytics.jpg',desc:'Davlat va hududiy statistik ko‘rsatkichlarni real vaqt rejimida qayta ishlash va vizuallashtirish uchun ishlab chiqilgan platforma. Python va data-science kutubxonalari asosida tahlil jarayoni avtomatlashtirilgan. Tizim orqali jadvallarni tahlil qilish, trendlarni aniqlash va hisobotlarni PDF shaklida eksport qilish imkoniyati taqdim etiladi.',tools:['Python','Pandas','Matplotlib','SQL','Power BI']},
    web:{category:'WEB DEVELOPMENT',title:'E-Commerce Portfolio',image:'assets/ecommerce.jpg',desc:'Minimalist va premium dizaynga ega elektron tijorat platformasi. Tezkor yuklanish, interaktiv animatsiyalar va qulay qidiruv tizimi foydalanuvchi tajribasiga xizmat qiladi. To‘lov, xavfsiz buyurtma berish, savatcha va buyurtma tarixi modullari mavjud.',tools:['React','Vite','Tailwind CSS','Express','Node.js']},
    automation:{category:'AUTOMATION',title:'Python Bot Tizimi',image:'assets/bot.jpg',desc:'Kundalik statistika hisobotlarini avtomatlashtirish uchun Telegram bot ekotizimi. PostgreSQL bilan integratsiya orqali ma’lumot olish, filtrlash, Excel/PDF hisobotlarini yuklash va push-bildirishnomalar olish imkoniyatlari tasvirlangan.',tools:['Python','Aiogram','PostgreSQL','Docker','REST API']},
    race:{category:'DATA VISUALIZATION · KONSEPSIYA',title:'Bar Chart Race Studio Pro',desc:'Vaqt bo‘yicha ma’lumotlarni harakatli diagrammaga aylantirish, dizayn, animatsiya va eksport jarayonlarini yagona studiyada boshqarish uchun ishlab chiqilayotgan loyiha konsepsiyasi. Data Lab bo‘limida sodda statistik grafik namunasi mavjud.',tools:['Data visualization','Animation','Design']}
  };
  qs('[data-project]').forEach(b=>b.addEventListener('click',()=>{const p=info[b.dataset.project];by('project-category').textContent=p.category;by('project-title').textContent=p.title;by('project-description').textContent=p.desc;const im=by('detail-image');im.hidden=!p.image;if(p.image){im.src=p.image;im.alt=p.title}else im.removeAttribute('src');by('project-technologies').replaceChildren(...p.tools.map(t=>{const s=document.createElement('span');s.textContent=t;return s}));by('project-dialog').querySelector('.detail-note').hidden=b.dataset.project==='race';by('project-dialog').showModal()}));
  qs('[data-resume]').forEach(b=>b.addEventListener('click',()=>by('resume-dialog').showModal()));
  by('print-resume').addEventListener('click',()=>window.print());
  by('contact-form').addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget),name=String(data.get('name')||'').trim(),email=String(data.get('email')||'').trim(),message=String(data.get('message')||'').trim();if(!name||!email||!message){by('form-note').textContent='Iltimos, barcha maydonlarni to‘ldiring.';return;}const mail='mailto:sherqsardor455@gmail.com?subject='+encodeURIComponent('Portfel orqali xabar — '+name)+'&body='+encodeURIComponent('Ism: '+name+'\nEmail: '+email+'\n\n'+message);by('form-note').textContent='Email ilovangizda tayyor xabar ochiladi. Xabar avtomatik yuborilmaydi.';window.location.href=mail});
})();
