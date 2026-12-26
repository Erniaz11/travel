
const $=id=>document.getElementById(id),S=['new','in progress','confirmed','cancelled'];
async function api(url,method='GET',data){const r=await fetch(url,{method,headers:{'x-admin-key':$('key').value},body:data});const j=await r.json();if(!r.ok){$('msg').textContent=j.error;throw Error(j.error)}$('msg').textContent='';return j}
$('load').onclick=async()=>{const all=await api('/api/requests');$('tours').value=JSON.stringify(await api('/api/tours'),null,1);
$('list').replaceChildren(...all.reverse().map(r=>{const a=document.createElement('article'),s=document.createElement('select');a.textContent=`${r.item}\n${r.name}, ${r.contact}\nДата: ${r.date||'-'}, гостей: ${r.guests}\n${new Date(r.created).toLocaleString('ru')}\n`;S.forEach(v=>s.add(new Option(v)));s.value=r.status;s.onchange=()=>api('/api/requests/'+r.id,'PATCH',JSON.stringify({status:s.value}));a.append(s);return a}))};
$('save').onclick=async()=>{await api('/api/tours','PUT',$('tours').value);$('msg').textContent='Сохранено'};
