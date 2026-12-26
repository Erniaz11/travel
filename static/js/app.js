
const $=id=>document.getElementById(id);
const IMG={p0:'../static/img/p0.jpg',p1:'../static/img/p1.jpg',p2:'../static/img/p2.jpg',p4:'../static/img/p4.jpg',t0:'../static/img/t0.jpg',t3:'../static/img/t3.jpg',t4:'../static/img/t4.jpg',t5:'../static/img/t5.jpg'};
const L={
badge:['✨ Season 2027: Book Early & Save 15%','✨ Сезон 2027: скидка 15% за раннюю заявку'],h1:['Discover the Untamed Heart of Central Asia','Откройте дикое сердце Центральной Азии'],sub:['Alpine lakes, nomadic yurts and Silk Road history.','Горные озёра, юрты кочевников и история Шёлкового пути.'],
reg:['Region','Регион'],act:['Activity','Активность'],date:['Date','Дата'],guests:['Guests','Гости'],plan:['Plan Your Adventure →','Подобрать тур →'],top:['Top 5 Epic Locations','Топ-5 мест'],all:['Explore All Destinations','Все локации'],map:['Interactive Regions Map','Карта регионов'],tours:['Tours & Activities','Туры и активности'],view:['View All Tours','Все туры'],itin:['Itineraries','Маршруты'],serv:['Services','Услуги'],guide:['Travel Guide','Туристу'],about:['About','О проекте'],abt:['We help travelers plan trips across Kyrgyzstan.','Помогаем спланировать поездку по Кыргызстану.'],ask:['Ask a question','Задать вопрос'],dest:['Destinations','Локации'],book:['Book Now','Забронировать']};
let ru=0,all=0,cat='All';const t=k=>L[k][ru];
const P=[['Ala-Archa Gorge','Chuy','Gorges','3,800 m. A day trip from Bishkek.'],['Son-Kul Lake','Naryn','Lakes','3,016 m. Summer pastures and yurts.'],['Jeti-Oguz Gorge','Issyk-Kul','Gorges','2,200 m. Red rock formations.'],['Tash Rabat','Naryn','History','3,200 m. Stone caravanserai on the Silk Road.'],['Lenin Peak','Osh','Mountains','7,134 m. For experienced climbers.'],['Issyk-Kul Lake','Issyk-Kul','Lakes','Beaches and mountain views.'],['Sulaiman-Too','Osh','History','Sacred mountain in Osh, UNESCO site.'],['Burana Tower','Chuy','History','Ancient minaret near Tokmok.'],['Sary-Chelek','Jalal-Abad','Lakes','Lake in a nature reserve.'],['Arslanbob','Jalal-Abad','Gorges','Walnut forests and waterfalls.'],['Manas Ordo','Talas','History','Cultural complex linked to the Manas epic.'],['Aigul-Tash','Batken','Mountains','Home of the rare Aigul flower.']];
const T=[['Ala-Kul Lake Trek','Issyk-Kul','Trekking',4,680,'Challenging'],['Naryn Nomad Horse Trek','Naryn','Horse riding',5,520,'Moderate'],['Silk Road Caravan Journey','Naryn','Culture',7,890,'Light'],['Jeti-Oguz Red Rocks Hike','Issyk-Kul','Trekking',2,180,'Easy'],['Lenin Peak Expedition','Osh','Mountaineering',18,4200,'Extreme'],['Issyk-Kul Bike Tour','Issyk-Kul','Cycling',6,750,'Moderate']];
const XY={'Issyk-Kul':[769,341],Naryn:[693,397],Osh:[541,442],Chuy:[632,325],Talas:[475,341],Batken:[440,467],'Jalal-Abad':[551,416]};
const bg=['#e59866,#34495e','#a9c47f,#2e5339','#bcdbe3,#1f5f73','#c7a77b,#4e3b31','#8fc1e8,#2d4a3a'];
const card=(n,sub,k,i,extra,attr)=>`<article class="card" tabindex="0" ${attr}><div class="ph" style="background:${IMG[k]?`url(${IMG[k]})`:`linear-gradient(${bg[i%5]})`}"></div><div class="body"><h3>${n}</h3>${sub}${extra}</div></article>`;
function places(){$('places').innerHTML=P.slice(0,all?12:5).map((p,i)=>card(p[0],p[1],'p'+i,i,'',`data-place="${i}"`)).join('');$('all').hidden=!!all}
function tours(r='',a=''){const l=T.map((x,i)=>[x,i]).filter(([x])=>(!r||x[1]===r)&&(!a||x[2]===a));
$('found').textContent=(ru?'Найдено: ':'Found: ')+l.length;
$('list').innerHTML=l.map(([x,i])=>card(x[0],`${x[1]} · ${x[3]} days · ${x[5]}`,'t'+i,i,`<div class="row"><span class="price">${x[4]} USD</span><button data-book="${x[0]}">${t('book')}</button></div>`,`data-tour="${i}"`)).join('')}
function open(html){$('box').innerHTML=html;if(!$('dlg').open)$('dlg').showModal()}
const book=n=>open(`<h3>${n}</h3><input id="bn" placeholder="${ru?'Имя':'Name'}"><input id="bc" placeholder="${ru?'Телефон или email':'Phone or email'}"><input id="bd" type="date" value="${$('date').value}"><input id="bg" type="number" min="1" max="12" value="${$('guests').value}"><button id="send" data-n="${n}">${ru?'Отправить':'Send request'}</button><p id="err" role="alert"></p>`);
const detail=(n,text)=>open(`<h3>${n}</h3><p>${text}</p><button data-book="${n}">${t('book')}</button>`);
function mapDraw(){const v=P.filter(p=>cat==='All'||p[2]===cat);
$('filters').innerHTML=['All','Lakes','Gorges','History','Mountains'].map(c=>`<button class="f" data-cat="${c}" aria-pressed="${c===cat}">${c} ${P.filter(p=>c==='All'||p[2]===c).length}</button> `).join('');
const n=r=>v.filter(p=>p[1]===r).length;
$('dots').innerHTML=Object.entries(XY).filter(([r])=>n(r)).map(([r,[x,y]])=>`<circle cx="${x}" cy="${y}" r="7" data-region="${r}"><title>${r}</title></circle>`).join('');
$('regions').innerHTML=Object.keys(XY).map(r=>`<button class="region" data-region="${r}">📍 ${r}<br><small>${n(r)} locations</small></button>`).join('')}
function lang(){document.documentElement.lang=ru?'ru':'en';document.querySelectorAll('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));$('lang').textContent=(ru?'RU':'EN')+' 🌐';
$('nav').innerHTML=['dest','tours','itin','serv','guide','about'].map(k=>`<a href="#${k}">${t(k)}</a>`).join('');tours()}
$('reg').innerHTML='<option value="">All regions</option>'+Object.keys(XY).map(r=>`<option>${r}</option>`).join('');
$('act').innerHTML='<option value="">All activities</option>'+[...new Set(T.map(x=>x[2]))].map(a=>`<option>${a}</option>`).join('');
$('plans').innerHTML=[['Kyrgyzstan in 3 days',['Bishkek and Ala-Archa','Burana and Issyk-Kul','Return to Bishkek']],['7 days around Issyk-Kul',['Bishkek to Cholpon-Ata','Cholpon-Ata','Karakol','Altyn-Arashan','Jeti-Oguz','South shore','Return']],['Ethno tour: Naryn and Osh',['Kochkor crafts','Son-Kul yurts','Naryn','Tash Rabat','Road to the south','Uzgen','Osh and Sulaiman-Too']]].map(([n,d])=>`<details><summary>${n}</summary><ol>${d.map(x=>`<li>${x}</li>`).join('')}</ol><button data-book="${n}">Request this route</button></details>`).join('');
$('services').innerHTML=[['Local guides','English and Russian speaking guides.'],['4x4 drivers','Transfers and mountain roads.'],['Yurt camps & guesthouses','Community based stays.']].map(([n,d])=>`<div class="region"><h3>${n}</h3><p>${d}</p><button data-book="${n}">Request</button></div>`).join('');
$('faq').innerHTML=[['Visa and entry','Rules depend on citizenship. Check the Ministry of Foreign Affairs before travel.'],['Transport','Marshrutkas, taxis and car rental. Mountain roads may close in winter.'],['SIM, money, cards','Buy a local SIM with your passport. Carry cash outside cities.'],['Altitude sickness','Ascend gradually. Descend and seek help if symptoms are severe.']].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let x;
if(x=q('[data-book]'))book(x.dataset.book);
else if(x=q('[data-place]')){const p=P[x.dataset.place];detail(p[0],p[1]+'. '+p[3])}
else if(x=q('[data-tour]')){const a=T[x.dataset.tour];detail(a[0],`${a[1]}. ${a[2]}, ${a[3]} days, ${a[5]}, ${a[4]} USD.`)}
else if(x=q('[data-region]'))open(`<h3>${x.dataset.region}</h3>`+P.map((p,i)=>p[1]===x.dataset.region&&(cat==='All'||p[2]===cat)?`<p><button class="ghost" data-place="${i}">${p[0]}</button></p>`:'').join(''));
else if(x=q('[data-cat]')){cat=x.dataset.cat;mapDraw()}
else if(x=q('#send'))submit(x)});
async function submit(x){const d={item:x.dataset.n,name:$('bn').value.trim(),contact:$('bc').value.trim(),date:$('bd').value,guests:+$('bg').value};
if(!d.name||!d.contact){$('err').textContent=ru?'Заполните имя и контакт':'Enter your name and contact';return}
x.disabled=true;
try{const r=await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});if(!r.ok)throw 0;
open(`<h3>✓ ${d.item}</h3><p>${ru?'Заявка принята. Мы свяжемся с вами.':'Request received. We will contact you.'}</p>`)}
catch{x.disabled=false;$('err').textContent=ru?'Не удалось отправить. Попробуйте ещё раз.':'Could not send. Please try again.'}}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.card'))e.target.click()});
$('close').onclick=()=>$('dlg').close();
$('all').onclick=()=>{all=1;places()};
$('reset').onclick=()=>tours();
$('plan').onclick=()=>{tours($('reg').value,$('act').value);$('tours').scrollIntoView()};
$('lang').onclick=()=>{ru=1-ru;lang()};
$('find').onclick=()=>{open('<h3>Search</h3><input id="s" placeholder="Lake, trek, Osh…"><div id="res"></div>');$('s').oninput=()=>{const v=$('s').value.toLowerCase(),f=(a,k)=>a.map((x,i)=>v&&(x[0]+x[1]+x[2]).toLowerCase().includes(v)?`<p><button class="ghost" data-${k}="${i}">${x[0]}</button></p>`:'').join('');$('res').innerHTML=f(P,'place')+f(T,'tour')}};
places();mapDraw();lang();
fetch('/api/tours').then(r=>r.json()).then(d=>{T.splice(0,T.length,...d);tours()}).catch(()=>{});
