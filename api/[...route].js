import { get, put, head, BlobNotFoundError } from '@vercel/blob';
import { createHmac, timingSafeEqual, randomUUID, randomBytes, scryptSync, createHash, createCipheriv, createDecipheriv } from 'node:crypto';

const nadyaGifts=[
 ['Makeup','Beauty','$25–50','KIKO, Maybelline, L’Oréal or Benefit. Example photo.'],
 ['Bimba y Lola · Ivory Logos','Wallets','$25–50','Printed card holder and coin purse · MyHoldal'],
 ...[['Emblem',126],['Daily Dazzle Summer · Diamond',79],['Daily Dazzle Star Summer',83],['Daily Dazzle Summer · Teardrop',90],['Daily Dazzle · Starfish',90],['Daily Dazzle Summer Heart',126],['Daily Dazzle Summer Hearts',131],['Daily Dazzle Summer Arrow',142]].map(([name,p])=>[name+' gold earrings','Jewelry','$'+p,'Zoughaib & Co.']),
 ['Birkenstocks','Shoes','$50–145','ABC · Example style, model unspecified.'],
 ['ZV Pass Leopard','Wallets','$100','Brandy · Zadig & Voltaire · WeRockBeirut'],
 ['ZV Pass Card Wallet · Road','Wallets','$105','Zadig & Voltaire · WeRockBeirut'],
 ['ZV Pass Card Wallet · Noir','Wallets','$135','Zadig & Voltaire · WeRockBeirut'],
 ['13-inch MacBook Neo','Tech','$889','Blush or silver · iStyle Lebanon'],
 ...[['Z Pouch Monogram Arty Tag',215],['Angel',270],['Rock Arty Tag',492]].map(([name,p])=>[name+' Clutch','Bags','$'+p,'Black · Zadig & Voltaire · WeRockBeirut']),
 ...[['Silver sparkle foxing and metal stud lettering',670],['Silver heel tab and metal stud lettering',590],['Gold glitter star and ice-gray suede inserts',635],['Gray star and silver glitter heel tab',635],['Nappa leather, gold glitter star and black glitter heel tab',670],['Silver glitter star and brown glitter heel tab',635],['Gray suede star and silver glitter inserts',670,36],['Silver leather with contrasting inserts',590],['Gold star and black glitter heel tab',635]].map(([detail,p,size=37])=>['Golden Goose Super-Star · '+detail,'Shoes','€'+p,'EU '+size+' · Golden Goose website']),
 ['iPad','Tech','','Example photo · Model unspecified.'],
 ['New phone','Tech','','Example photo · Model unspecified.']
].map(([name,category,price,description],i)=>({name,category,price,description,id:'n'+(i+1),sort_order:i,top_pick:0,image_url:'/photos/n'+(i+1)+'.webp',product_url:''}))
const initial = [
['Pioneer DJ DDJ-FLX10','DJ & Music',1],['Pioneer DJ HDJ-X10','DJ & Music',1],['Pioneer DJ DM-50D','DJ & Music'],['AlphaTheta RMX-IGNITE','DJ & Music'],['Pioneer DJ XDJ-AZ','DJ & Music'],['Professional DJ lighting kit','DJ & Music',1],
['Apple iPad Pro 13-inch','Technology',1],['Apple MacBook Pro 14-inch','Technology'],['Apple AirPods Pro 3','Technology'],['Apple Watch Ultra 3','Technology',1],['Samsung Portable SSD T9 2TB','Technology',1],['Elgato Stream Deck +','Technology',1],['USB-C hub','Technology'],['High-capacity power bank','Technology'],
['DJI Osmo Pocket 4 Creator Combo','Content Creation',1],['DJI Mic 3','Content Creation',1],['DJI Osmo Mobile 8','Content Creation'],['Sony ZV-E10 II','Content Creation'],['Insta360 X5','Content Creation'],
['Logitech MX Master 4','Workspace'],['Keychron Q1 Max','Workspace'],['LG UltraFine 5K','Workspace'],['BenQ ScreenBar Halo','Workspace'],['Herman Miller Aeron','Workspace'],['Philips Hue lighting','Workspace'],
['New Balance 9060','Style',1],['Air Jordan 4 Retro','Style'],['G-Shock GA-B2100','Style'],['Ray-Ban Wayfarer','Style'],['Rimowa Essential Cabin','Style'],['TUMI Alpha Bravo backpack','Style'],
['LEGO Technic Porsche','Fun & Unexpected'],['Fujifilm Instax Mini Evo','Fun & Unexpected',1],['Meta Quest 3S','Fun & Unexpected'],['DJI Neo','Fun & Unexpected'],['LEGO Architecture','Fun & Unexpected'],['XGIMI MoGo','Fun & Unexpected'],
['Private DJ lesson','Experiences',1],['International DJ performance tickets','Experiences'],['Professional recording-studio session','Experiences'],['Filmmaking workshop','Experiences'],['Weekend trip','Experiences'],
['Brother P-touch Cube Plus','Leadership & Organization'],['DYMO LabelWriter 550','Leadership & Organization'],['Instax Mini Link 3','Leadership & Organization'],['Premium planner','Leadership & Organization']
].map(([name,category,top_pick],i)=>({id:i+1,name,category,description:'',price:'',product_url:'',image_url:'/images/page-01.jpg',top_pick:top_pick?1:0,sort_order:i}));
const json=(res,status,body)=>{res.status(status).setHeader('Content-Type','application/json');res.end(JSON.stringify(body))};
const cookie=(req,name)=>Object.fromEntries((req.headers.cookie||'').split(';').filter(Boolean).map(x=>x.trim().split('=')))[name];
function token(record,expires=Date.now()+28800000){
  const sig=createHmac('sha256',process.env.SESSION_SECRET).update('admin:'+expires+':'+(record?.hash||'initial')).digest('base64url')
  return expires+'.'+sig
}
function admin(req,record){
  const value=cookie(req,'wishlist_admin')||'', expires=Number(value.split('.')[0])
  if(!Number.isSafeInteger(expires)||expires<=Date.now())return false
  const expected=token(record,expires)
  return Buffer.byteLength(value)===expected.length&&timingSafeEqual(Buffer.from(value),Buffer.from(expected))
}
function signIn(res,record){
  res.setHeader('Set-Cookie','wishlist_admin='+token(record)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800')
}
function protect(password){const salt=randomBytes(16).toString('hex');return {salt,hash:scryptSync(password,salt,64).toString('hex')}}
function check(password,record){try{return timingSafeEqual(Buffer.from(scryptSync(password,record.salt,64).toString('hex'),'hex'),Buffer.from(record.hash,'hex'))}catch{return false}}
function seal(value){const iv=randomBytes(12),key=createHash('sha256').update(process.env.SESSION_SECRET).digest(),cipher=createCipheriv('aes-256-gcm',key,iv),data=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);return {iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')}}
function unseal(value){const key=createHash('sha256').update(process.env.SESSION_SECRET).digest(),decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(value.iv,'base64'));decipher.setAuthTag(Buffer.from(value.tag,'base64'));return JSON.parse(Buffer.concat([decipher.update(Buffer.from(value.data,'base64')),decipher.final()]).toString('utf8'))}
const prefix=process.env.WISHLIST_TEST_PREFIX||''
async function readRecord(path){
  let meta
  try{meta=await head(prefix+path)}catch(err){
    if(err instanceof BlobNotFoundError)return {value:null}
    throw err
  }
  const result=await get(prefix+path,{access:'private',useCache:false})
  if(!result)throw Error('Record disappeared')
  if(result.statusCode!==200)throw Error('Storage read failed')
  const value=await new Response(result.stream).json()
  if(!value||!meta.etag)throw Error('Invalid record')
  return {value,etag:meta.etag}
}
async function save(path,value,etag){
  await put(prefix+path,JSON.stringify(value),{access:'private',addRandomSuffix:false,
    ...(etag?{ifMatch:etag}:{allowOverwrite:false}),contentType:'application/json'})
}
async function body(req){
  if(req.body!==undefined)return typeof req.body==='string'||Buffer.isBuffer(req.body)?JSON.parse(String(req.body)):req.body
  let s='';for await(const c of req)s+=c
  return JSON.parse(s||'{}')
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 try{const parts=new URL(req.url,'https://local').pathname.split('/').filter(Boolean);const nadya=parts[1]==='nadya';const route=nadya?'items':parts[1];const listPath=nadya?'nadya.json':'wishlist.json';const id=parts[2];
  if(route==='logout'){res.setHeader('Set-Cookie','wishlist_admin=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');return json(res,200,{ok:true})}
  if(route!=='items'||req.method!=='GET'){
    const auth=await readRecord('admin-password.json')
    const saved=auth.value?.iv?unseal(auth.value):auth.value
    if(auth.value&&(!saved?.hash||!saved.salt))throw Error('Invalid password record')
    const valid=p=>typeof p==='string'&&p.length>0&&(saved?check(p,saved):p===process.env.ADMIN_PASSWORD)
    if(route==='session')return json(res,200,{admin:admin(req,saved)})
    if(route==='login'&&req.method==='POST'){
      if(!valid((await body(req)).password))return json(res,401,{error:'Invalid password.'})
      signIn(res,saved);return json(res,200,{ok:true})
    }
    if(!admin(req,saved))return json(res,401,{error:'Please sign in again.'})
    if(route==='password'&&req.method==='POST'){
      const x=await body(req)
      if(!valid(x.current))return json(res,403,{error:'Current password is incorrect.'})
      if(typeof x.next!=='string'||x.next.length<10)return json(res,400,{error:'Use at least 10 characters.'})
      const record=protect(x.next)
      await save('admin-password.json',seal(record),auth.etag)
      signIn(res,record);return json(res,200,{ok:true})
    }
  }
  if(route!=='items')return json(res,404,{error:'Not found'})
  const state=await readRecord(listPath)
  const items=state.value??structuredClone(nadya?nadyaGifts:initial)
  if(!Array.isArray(items))throw Error('Invalid wishlist')
  const write=data=>save(listPath,data,state.etag)
  if(req.method==='GET')return json(res,200,items.sort((a,b)=>b.top_pick-a.top_pick||a.sort_order-b.sort_order))
  const x=req.method==='DELETE'?{}:await body(req)
  if(req.method==='DELETE'||(req.method==='POST'&&x.action==='remove')){
    const target=req.method==='DELETE'?id:x.id
    if(!target||typeof target!=='string')return json(res,400,{error:'Missing gift ID.'})
    const remaining=items.filter(g=>String(g.id)!==target)
    if(remaining.length===items.length)return json(res,404,{error:'This gift is already gone. Refresh the list.'})
    await write(remaining)
    const saved=await readRecord(listPath)
    if(!saved.value||saved.value.some(g=>String(g.id)===target))
      return json(res,409,{error:'Unable to confirm removal. Refresh the list and try again.'})
    return json(res,200,{removed:target})
  }
  const clean={name:String(x.name||'').trim().slice(0,120),category:String(x.category||'').trim().slice(0,60),description:String(x.description||'').trim().slice(0,500),price:String(x.price||'').trim().slice(0,50),product_url:String(x.product_url||'').trim().slice(0,4096),image_url:String(x.image_url||'').trim().slice(0,4096),top_pick:x.top_pick?1:0};if(!clean.name||!clean.category)return json(res,400,{error:'Name and category are required.'});
  for(const url of [clean.product_url,clean.image_url]){
    if(url&&!/^\/photos\/n\d+\.webp$/.test(url)&&(!URL.canParse(url)||!['https:','http:'].includes(new URL(url).protocol)))
      return json(res,400,{error:'Use a full web address starting with https:// for links.'})
  }
  if(req.method==='PUT'||(req.method==='POST'&&x.action==='edit')){
    const target=req.method==='PUT'?id:x.id
    const n=items.findIndex(g=>String(g.id)===target)
    if(n<0)return json(res,404,{error:'Gift not found. Refresh the list.'})
    items[n]={...items[n],...clean}
    await write(items)
    const saved=await readRecord(listPath)
    const gift=saved.value?.find(g=>String(g.id)===target)
    if(!gift||Object.keys(clean).some(k=>gift[k]!==clean[k]))
      return json(res,409,{error:'Could not confirm your changes. Refresh and try again.'})
    return json(res,200,{updated:gift})
  }
  if(req.method==='POST'&&x.action)return json(res,400,{error:'Unknown action.'})
  if(req.method==='POST'){const item={...clean,id:randomUUID(),sort_order:items.length};items.push(item);await write(items);return json(res,201,item)}
  return json(res,405,{error:'Method not allowed'});
 }catch(error){console.error('wishlist API error',error.constructor.name,error.code,prefix?error.message.slice(0,180):undefined);return json(res,500,{error:'Server error. Please try again.'})}
}
