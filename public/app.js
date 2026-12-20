const nadya=document.body.classList.contains('nadya'),favKey=nadya?'nadya-favorites':'simon-favorites'
const pinned={"Apple iPad Pro 13-inch":"/photos/s7.webp","Samsung Portable SSD T9 2TB":"/photos/s11.webp","DJI Osmo Pocket 4 Creator Combo":"/photos/s15.webp","DJI Mic 3":"/photos/s16.webp","New Balance 9060":"/photos/s26.webp","Pioneer DJ DDJ-FLX10":"/photos/s1.webp","Pioneer DJ DM-50D":"/photos/s3.webp","Apple MacBook Pro 14-inch":"/photos/s8.webp","Apple AirPods Pro 3":"/photos/s9.webp","USB-C hub":"/photos/s13.webp","DJI Osmo Mobile 8":"/photos/s17.webp","Logitech MX Master 4":"/photos/s20.webp","BenQ ScreenBar Halo":"/photos/s23.webp","Ray-Ban Wayfarer":"/photos/s29.webp","TUMI Alpha Bravo backpack":"/photos/s31.webp","Meta Quest 3S":"/photos/s34.webp","DJI Neo":"/photos/s35.webp"}
const $=s=>document.querySelector(s),api=(p,o={})=>fetch('/api/'+(nadya&&p==='items'?'nadya':p),{headers:{'Content-Type':'application/json'},...o}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong');return d});
let items=[],isAdmin=false,active='All',favorites=new Set(JSON.parse(localStorage.getItem(favKey)||'[]')),selectedVibe=nadya?'Jewelry':'Music & DJ';
const imageFor=x=>{
  if(!nadya&&x.image_url==="https://cdsassets.apple.com/live/7WUAS350/images/tech-specs/ipad-pro-13-inch-m5.png")return pinned['Apple iPad Pro 13-inch']
  return x.image_url&&!x.image_url.startsWith('/images/page-')?x.image_url:pinned[x.name]||''
}
function saveFavs(){localStorage.setItem(favKey,JSON.stringify([...favorites]));$('#favCount').textContent=favorites.size}
function esc(s=''){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function categories(){return ['All',...new Set(items.map(x=>x.category))]}
function renderFilters(){const f=$('#filters');f.innerHTML=categories().map(c=>`<button class="filter ${c===active?'active':''}" data-category="${esc(c)}">${esc(c)}</button>`).join('');f.querySelectorAll('button').forEach(b=>b.onclick=()=>{active=b.dataset.category;renderFilters();render()})}
function card(x){const fav=favorites.has(String(x.id));return `<article class="gift-card"><button class="heart ${fav?'saved':''}" data-favorite="${x.id}" aria-label="Save ${esc(x.name)}">${fav?'♥':'♡'}</button><div class="image-wrap">${imageFor(x)?`<img src="${esc(imageFor(x))}" alt="${esc(x.name)}" loading="lazy" onerror="this.hidden=true">`:''}${x.top_pick?'<span class="pick">Top pick</span>':''}</div><div class="card-body"><p class="category">${esc(x.category)}</p><h3>${esc(x.name)}</h3>${x.description?`<p class="desc">${esc(x.description)}</p>`:''}<div class="card-bottom">${x.price?`<span class="price">${esc(x.price)}</span>`:'<span>On the wish list</span>'}${x.product_url?`<a href="${esc(x.product_url)}" target="_blank" rel="noreferrer">See product</a>`:''}</div>${isAdmin?`<div class="edit-actions"><button data-edit="${x.id}">Edit</button><button data-delete="${x.id}">Delete</button></div>`:''}</div></article>`}
function render(){$('.hero-label').firstChild.textContent=items.length+' ideas';const q=$('#search').value.trim().toLowerCase(),onlyFav=$('#favoritesBtn').classList.contains('active');const shown=items.filter(x=>(active==='All'||x.category===active)&&(!q||`${x.name} ${x.category} ${x.description||''}`.toLowerCase().includes(q))&&(!onlyFav||favorites.has(String(x.id))));$('#grid').innerHTML=shown.map(card).join('');$('#empty').hidden=shown.length>0;$('#count').textContent=`${shown.length} gift${shown.length===1?'':'s'} to discover`;$('#grid').querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>{const id=String(b.dataset.favorite);favorites.has(id)?favorites.delete(id):favorites.add(id);saveFavs();render()});if(isAdmin){$('#grid').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEdit(items.find(x=>String(x.id)===b.dataset.edit)));$('#grid').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>askRemove(b.dataset.delete))}}
const removal=document.createElement('dialog')
removal.innerHTML='<form><h2>Remove gift?</h2><p id="removeName"></p><p role="alert" class="form-error"></p><button type="button" class="button">Cancel</button> <button type="submit" class="button admin">Delete gift</button></form>'
document.body.append(removal)
const cancel=removal.querySelector('button'), submit=removal.querySelector('[type=submit]')
cancel.onclick=()=>removal.close()
removal.oncancel=e=>{if(submit.disabled)e.preventDefault()}
function askRemove(id){
  const gift=items.find(g=>String(g.id)===id)
  if(!gift)return
  const error=removal.querySelector('[role=alert]')
  error.textContent=''
  $('#removeName').textContent='Remove “'+gift.name+'” from the wishlist for everyone?'
  removal.showModal()
  removal.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    if(submit.disabled)return
    cancel.disabled=submit.disabled=true
    submit.textContent='Removing…'
    try{
      const result=await api('items',{method:'POST',body:JSON.stringify({action:'remove',id})})
      if(result.removed!==id)throw Error('Removal could not be confirmed. Refresh the page.')
      items=items.filter(g=>String(g.id)!==id)
      favorites.delete(id)
      if(!categories().includes(active))active='All'
      $('#match').hidden=true
      saveFavs();renderFilters();render();removal.close()
    }catch(err){error.textContent=err.message}
    finally{cancel.disabled=submit.disabled=false;submit.textContent='Delete gift'}
  }
}
async function load(){items=await api('items');renderFilters();render()}
function openEdit(x={}){
  $('#editError').hidden=true
  $('#editForm .primary').textContent=x.id?'Save changes':'Add gift'
  $('#editTitle').textContent=x.id?'Edit gift':'Add a gift';$('#editId').value=x.id||'';['name','category','description'].forEach(k=>$('#'+k).value=x[k]||'');$('#price').value=x.price||'';$('#productUrl').value=x.product_url||'';$('#imageUrl').value=/^https?:/i.test(x.image_url)?x.image_url:'';$('#topPick').checked=!!x.top_pick;$('#editDialog').showModal()}
async function session(){const d=await api('session');isAdmin=d.admin;$('#adminBtn').textContent=isAdmin?'Log out':'Admin';$('#changePassword').hidden=!isAdmin;$('#addGift').hidden=!isAdmin;render()}
function productForVibe(vibe){const groups=nadya?{Accessories:['Bags','Beauty','Wallets']}:{'Music & DJ':['DJ & Music'],'Tech':['Technology','Workspace'],'Content Creation':['Content Creation'],'Experiences':['Experiences','Fun & Unexpected']};const filtered=items.filter(x=>(groups[vibe]||[vibe]).includes(x.category));return(filtered.length?filtered:items)[Math.floor(Math.random()*(filtered.length||items.length))]}
function spin(){const orb=$('#gameOrb'),button=$('#spinGame');button.disabled=true;orb.classList.add('spinning');$('.orb-text').textContent='WHIRRING…';setTimeout(()=>{if(!items.length){button.disabled=false;orb.classList.remove('spinning');return}const gift=productForVibe(selectedVibe);orb.classList.remove('spinning');$('.orb-gift').textContent=nadya?'🎁':selectedVibe==='Tech'?'🚀':selectedVibe==='Content Creation'?'🎬':selectedVibe==='Experiences'?'✈️':'🎛️';$('.orb-text').textContent='JACKPOT!';const match=$('#match');match.hidden=false;match.innerHTML=`<p>THE MACHINE HAS SPOKEN</p><h3>${esc(gift.name)}</h3><span>${esc(gift.category)} · a spectacular match for ${esc(selectedVibe)}</span><button type="button" id="showGift">Find it on the list</button>`;$('#showGift').onclick=()=>{$('#favoritesBtn').classList.remove('active');active=gift.category;$('#search').value=gift.name;renderFilters();render();$('#gifts').scrollIntoView({behavior:'smooth'})};button.disabled=false},1150)}
document.addEventListener('click',e=>{if(e.target.matches('[data-close]'))e.target.closest('dialog').close()});$('#search').oninput=render;$('#favoritesBtn').onclick=()=>{$('#favoritesBtn').classList.toggle('active');render()};$('#adminBtn').onclick=async()=>{if(isAdmin){await api('logout',{method:'POST'});await session()}else $('#loginDialog').showModal()};$('#loginForm').onsubmit=async e=>{e.preventDefault();try{await api('login',{method:'POST',body:JSON.stringify({password:$('#password').value})});$('#loginDialog').close();$('#password').value='';await session()}catch(err){$('#loginError').hidden=false;$('#loginError').textContent=err.message}};
$('#editForm').onsubmit=async e=>{
  e.preventDefault()
  const button=$('#editForm .primary'), error=$('#editError'), id=$('#editId').value
  if(button.disabled)return
  error.hidden=true
  button.disabled=true
  button.textContent='Saving…'
  try{
    const p={name:$('#name').value,category:$('#category').value,description:$('#description').value,price:$('#price').value,product_url:$('#productUrl').value,image_url:$('#imageUrl').value,top_pick:$('#topPick').checked}
    if(id){
      const prior=items.find(g=>String(g.id)===id)
      if(!p.image_url&&prior?.image_url?.startsWith('/photos/'))p.image_url=prior.image_url
      Object.assign(p,{action:'edit',id})
    }
    const result=await api('items',{method:'POST',body:JSON.stringify(p)})
    if(id){
      if(String(result.updated?.id)!==id)throw Error('Could not confirm your edit. Refresh the page.')
      items=items.map(g=>String(g.id)===id?result.updated:g)
    }else items.push(result)
    items.sort((a,b)=>b.top_pick-a.top_pick||a.sort_order-b.sort_order)
    if(active!=='All'&&active!==p.category.trim())active='All'
    $('#search').value=''
    if(!id)$('#favoritesBtn').classList.remove('active')
    $('#match').hidden=true
    renderFilters();render()
    $('#editDialog').close()
    const card=$('#grid [data-edit="'+(id||result.id)+'"]')?.closest('article')
    if(card){
      card.scrollIntoView({block:'nearest'})
      card.animate([{boxShadow:'0 0 0 4px #f1192d'},{boxShadow:'none'}],1400)
    }
  }catch(err){error.hidden=false;error.textContent=err.message}
  finally{button.disabled=false;button.textContent=id?'Save changes':'Add gift'}
}
$('#changePassword').onclick=()=>$('#passwordDialog').showModal();$('#passwordForm').onsubmit=async e=>{e.preventDefault();try{await api('password',{method:'POST',body:JSON.stringify({current:$('#currentPassword').value,next:$('#newPassword').value})});$('#passwordDialog').close();e.target.reset();alert('Password updated.')}catch(err){$('#passwordError').hidden=false;$('#passwordError').textContent=err.message}};document.querySelectorAll('.mood').forEach(b=>b.onclick=()=>{document.querySelectorAll('.mood').forEach(a=>a.classList.remove('selected'));b.classList.add('selected');selectedVibe=b.dataset.vibe;$('.orb-text').textContent='READY!';$('.orb-gift').textContent=b.textContent.trim().split(' ')[0]});$('#spinGame').onclick=()=>{if(items.length)spin()};$('#changePassword').insertAdjacentHTML('beforebegin','<button id="addGift" hidden>Add gift</button>');$('#addGift').onclick=()=>openEdit();saveFavs();load().then(session).catch(()=>alert('Could not load the wishlist. Please refresh.'));
document.querySelectorAll('.hero-actions a').forEach(link=>link.addEventListener('click',event=>{
  const target=document.querySelector(link.hash)
  if(!target)return
  event.preventDefault()
  target.scrollIntoView({block:'start',behavior:'instant'})
  if(location.hash!==link.hash)history.pushState(null,'',link.hash)
}))


