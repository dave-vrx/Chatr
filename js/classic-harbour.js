/* Chatr Classic Harbour: original implementation of the Lycos-era portal feature set. */
(function(){
'use strict';
const cfg=window.CHATR_CONFIG||{};
if(!cfg.supabaseUrl||!cfg.supabaseAnonKey||!window.supabase?.createClient)return;
let db,user,profile,rooms=[],activeLogbook=null,activeClubId=null,mailboxMode='inbox',started=false,listenersBound=false,authListenerBound=false,viewObserver=null;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Date(v).toLocaleString([],{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
function safeSrc(v){try{const u=new URL(String(v||''),location.href);return u.protocol==='https:'?esc(u.href):''}catch{return ''}}
function mediaMarkup(v){const src=safeSrc(v);if(!src)return '';return /\.(mp4|webm)(?:\?|$)/i.test(src)?'<video controls preload="metadata" playsinline src="'+src+'" style="display:block;max-width:100%;max-height:340px;margin-top:8px;border:1px solid #c5d8d2;border-radius:4px"></video>':'<img loading="lazy" alt="Shared harbour media" src="'+src+'" style="display:block;max-width:min(100%,420px);max-height:340px;object-fit:contain;margin-top:8px;border:1px solid #c5d8d2;border-radius:4px;background:#f4f8f4">'}
async function uploadMedia(file,kind){if(!file)return null;const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'];if(!allowed.includes(file.type))throw new Error('Choose a JPG, PNG, WebP, GIF, MP4 or WebM file.');if(file.size>26214400)throw new Error('Media files must be 25 MB or smaller.');const ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'bin';const path=user.id+'/'+kind+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;const up=await db.storage.from('chatr-media').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type});if(up.error)throw up.error;return db.storage.from('chatr-media').getPublicUrl(path).data.publicUrl;}
function note(message,ok=false){let n=$('#classicNotice');if(!n){n=document.createElement('div');n.id='classicNotice';n.className='classic-alert';const host=$('#classicScreen');if(host)host.prepend(n);else $('.main-area')?.prepend(n)}n.className='classic-alert'+(ok?' classic-success':'');n.textContent=message}
function pageHead(icon,title,subtitle){return '<div class="classic-page-head"><span class="classic-page-icon">'+icon+'</span><div><h1>'+esc(title)+'</h1><p>'+esc(subtitle)+'</p></div></div>'}
function panel(title,html){return '<section class="classic-panel"><div class="classic-panel-title">'+title+'</div><div class="classic-panel-body">'+html+'</div></section>'}
function btn(label,action,extra=''){return '<button type="button" class="classic-button '+extra+'" data-action="'+action+'">'+label+'</button>'}
function shipRank(xp){
 const levels=[{min:0,name:'Passenger'},{min:250,name:'Deckhand'},{min:750,name:'Sailor'},{min:1750,name:'Boatswain'},{min:3500,name:'Navigator'},{min:6500,name:'Captain'},{min:11000,name:'Commodore'},{min:18000,name:'Admiral'}];
 const points=Math.max(0,Number(xp)||0);
 return levels.reduce((current,level)=>points>=level.min?level:current,levels[0]);
}
const SHIP_THEMES=[
 {id:'deep-ocean',name:'Deep Ocean',sub:'Midnight water & brass'},
 {id:'sailcloth',name:'Sailcloth',sub:'Warm canvas & teak'},
 {id:'atlantic',name:'Atlantic',sub:'Bright sea & white spray'},
 {id:'night-watch',name:'Night Watch',sub:'Dark navy & lantern light'},
 {id:'pirate-cove',name:'Pirate Cove',sub:'Mahogany, copper & gold'}
];
function applyShipTheme(theme){
 const chosen=SHIP_THEMES.some(t=>t.id===theme)?theme:'deep-ocean';
 document.body.dataset.shipTheme=chosen;
 const browserTints={'deep-ocean':'#071d2a','sailcloth':'#ddc9a6','atlantic':'#126a84','night-watch':'#030e1b','pirate-cove':'#211817'};
 const themeMeta=$('meta[name="theme-color"]');if(themeMeta)themeMeta.content=browserTints[chosen];
 try{localStorage.setItem('chatr-ship-theme',chosen)}catch{}
 $$('.classic-theme-choice').forEach(b=>{
  const active=b.dataset.themeChoice===chosen;
  b.classList.toggle('selected',active);
  b.setAttribute('aria-pressed',String(active));
 });
 const current=SHIP_THEMES.find(t=>t.id===chosen);
 const label=$('#classicThemeCurrent');if(label)label.textContent=current.name;
 const old=$('#themeToggle');if(old){old.textContent='⚓';old.title='Change harbour colours';old.setAttribute('aria-label','Cycle harbour colour theme')}
}
function restoreShipTheme(){
 let saved='deep-ocean';try{saved=localStorage.getItem('chatr-ship-theme')||saved}catch{}
 applyShipTheme(saved);
}
function cycleShipTheme(){
 const index=SHIP_THEMES.findIndex(t=>t.id===document.body.dataset.shipTheme);
 applyShipTheme(SHIP_THEMES[(index+1)%SHIP_THEMES.length].id);
 const chosen=SHIP_THEMES[(index+1)%SHIP_THEMES.length];
 note('Harbour colours changed to '+chosen.name+'.',true);
}
function buildThemePicker(){
 const control=document.createElement('div');control.className='classic-theme-control';
 control.innerHTML='<button type="button" class="classic-theme-trigger" data-theme-trigger aria-expanded="false"><span aria-hidden="true">⚓</span> Colours</button>'+
 '<div class="classic-theme-popover" data-theme-popover hidden>'+
 '<div class="classic-theme-heading"><b>CHOOSE YOUR WATERS</b><small>Personal harbour colours</small></div>'+
 '<button type="button" class="classic-theme-choice" data-theme-choice="deep-ocean"><i class="classic-theme-swatch swatch-ocean"></i><span><b>Deep Ocean</b><small>Midnight water & brass</small></span><em>✓</em></button>'+
 '<button type="button" class="classic-theme-choice" data-theme-choice="sailcloth"><i class="classic-theme-swatch swatch-sail"></i><span><b>Sailcloth</b><small>Warm canvas & teak</small></span><em>✓</em></button>'+
 '<button type="button" class="classic-theme-choice" data-theme-choice="atlantic"><i class="classic-theme-swatch swatch-atlantic"></i><span><b>Atlantic</b><small>Bright sea & white spray</small></span><em>✓</em></button>'+
 '<button type="button" class="classic-theme-choice" data-theme-choice="night-watch"><i class="classic-theme-swatch swatch-night"></i><span><b>Night Watch</b><small>Dark navy & lantern light</small></span><em>✓</em></button>'+
 '<button type="button" class="classic-theme-choice" data-theme-choice="pirate-cove"><i class="classic-theme-swatch swatch-pirate"></i><span><b>Pirate Cove</b><small>Mahogany, copper & gold</small></span><em>✓</em></button>'+
 '<div class="classic-theme-footer" id="classicThemeCurrent">Deep Ocean</div></div>';
 return control;
}
function createShell(){
 const shell=$('.app-shell'),main=$('.main-area');if(!shell||!main)return;
 if(!$('.classic-masthead')){
  const head=document.createElement('header');head.className='classic-masthead';
  head.innerHTML='<a class="classic-brand" href="#" aria-label="Chatr home"><span class="classic-brand-mark">⚓</span><span class="classic-brand-copy"><strong>chatr<span>.</span></strong><small>THE SOCIAL HARBOUR</small></span></a><nav class="classic-topnav" aria-label="Harbour navigation"><button class="classic-tab active" data-tab="chat">Chat deck</button><button class="classic-tab" data-tab="rooms">Room list</button><button class="classic-tab" data-tab="cabins">Private cabins</button><button class="classic-tab" data-tab="friends">Shipmates</button><button class="classic-tab" data-tab="logbook">Logbook</button><button class="classic-tab" data-tab="gallery">Photo wall</button><button class="classic-tab" data-tab="clubs">Clubs & Boards</button><button class="classic-tab" data-tab="shipmail">ShipMail</button><button class="classic-tab" data-tab="ranks">Ranks</button><button class="classic-tab" data-tab="stats">Statistics</button><button class="classic-tab" data-tab="profile">My profile</button></nav><div class="classic-theme-control"><button type="button" class="classic-theme-trigger" data-theme-trigger aria-expanded="false"><span aria-hidden="true">⚓</span> Colours</button><div class="classic-theme-popover" data-theme-popover hidden><div class="classic-theme-heading"><b>CHOOSE YOUR WATERS</b><small>Personal harbour colours</small></div><button type="button" class="classic-theme-choice" data-theme-choice="deep-ocean"><i class="classic-theme-swatch swatch-ocean"></i><span><b>Deep Ocean</b><small>Midnight water & brass</small></span><em>✓</em></button><button type="button" class="classic-theme-choice" data-theme-choice="sailcloth"><i class="classic-theme-swatch swatch-sail"></i><span><b>Sailcloth</b><small>Warm canvas & teak</small></span><em>✓</em></button><button type="button" class="classic-theme-choice" data-theme-choice="atlantic"><i class="classic-theme-swatch swatch-atlantic"></i><span><b>Atlantic</b><small>Bright sea & white spray</small></span><em>✓</em></button><button type="button" class="classic-theme-choice" data-theme-choice="night-watch"><i class="classic-theme-swatch swatch-night"></i><span><b>Night Watch</b><small>Dark navy & lantern light</small></span><em>✓</em></button><button type="button" class="classic-theme-choice" data-theme-choice="pirate-cove"><i class="classic-theme-swatch swatch-pirate"></i><span><b>Pirate Cove</b><small>Mahogany, copper & gold</small></span><em>✓</em></button><div class="classic-theme-footer" id="classicThemeCurrent">Deep Ocean</div></div></div><div class="classic-userstamp"><b id="classicHeaderUser">Crew member</b><span>Welcome aboard</span></div>';
  shell.insertBefore(head,shell.firstChild);
  head.addEventListener('click',e=>{
   const trigger=e.target.closest('[data-theme-trigger]');
   if(trigger){const pop=head.querySelector('[data-theme-popover]');if(pop){pop.hidden=!pop.hidden;trigger.setAttribute('aria-expanded',String(!pop.hidden))}return}
   const choice=e.target.closest('[data-theme-choice]');
   if(choice){applyShipTheme(choice.dataset.themeChoice);const pop=head.querySelector('[data-theme-popover]');if(pop)pop.hidden=true;head.querySelector('[data-theme-trigger]')?.setAttribute('aria-expanded','false');const selected=SHIP_THEMES.find(x=>x.id===choice.dataset.themeChoice);note('Harbour colours changed to '+selected.name+'.',true);return}
   const t=e.target.closest('[data-tab]');if(t){e.preventDefault();showTab(t.dataset.tab);return}
   if(e.target.closest('.classic-brand')){e.preventDefault();showTab('chat')}
  });
 }
 if(!$('#classicScreen')){const screen=document.createElement('section');screen.id='classicScreen';screen.className='classic-screen';screen.hidden=true;$('.topbar',main)?.after(screen)}
 document.body.classList.add('chatr-classic');
 restoreShipTheme();
 const themeToggle=$('#themeToggle');
 if(themeToggle&&!themeToggle.dataset.shipBound){
  themeToggle.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();cycleShipTheme()},true);
  themeToggle.dataset.shipBound='1';
 }
 $('.classic-userstamp b').textContent=profile?.username||'Crew member';
 const userMeta=$('.classic-userstamp span');if(userMeta)userMeta.textContent=['admin','owner'].includes(profile?.role)?'⚓ Harbour Administrator':'Welcome aboard';
 if(!viewObserver&&main){viewObserver=new MutationObserver(()=>{if($('#view-chat')?.classList.contains('active')&&$('#classicScreen')&&!$('#classicScreen').hidden){$('#classicScreen').hidden=true;setHeader('chat')}});viewObserver.observe(main,{subtree:true,attributes:true,attributeFilter:['class']})}
}
function setHeader(tab){
 $$('.classic-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 document.body.classList.toggle('classic-chat-mode',tab==='chat');
}
function showTab(tab){
 if(!started)return;
 setHeader(tab);
 const screen=$('#classicScreen');
 if(tab==='chat'){
  if(screen)screen.hidden=true;
  $$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-chat'));
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view==='chat'));
  const title=$('#chatRoomTitle')?.textContent||'Chat deck';
  const crumb=$('#crumb');if(crumb)crumb.textContent=title;
  return;
 }
 $$('.view').forEach(v=>v.classList.remove('active'));
 const crumb=$('#crumb');if(crumb)crumb.textContent=({rooms:'Room list',cabins:'Private cabins',friends:'Shipmates',logbook:'Logbook',gallery:'Photo wall',clubs:'Clubs & Boards',shipmail:'ShipMail',ranks:'Crew ranks',stats:'Statistics',profile:'My profile'}[tab]||tab);
 if(screen)screen.hidden=false;
 const render=({rooms:renderRooms,cabins:renderCabins,friends:renderFriends,logbook:()=>renderLogbook(profile),gallery:renderGallery,clubs:renderClubs,shipmail:renderShipmail,ranks:renderRanks,stats:renderStats,profile:renderProfile})[tab];
 if(render)render().catch(e=>note('Could not load this section: '+e.message));
}
async function refreshRooms(){
 const r=await db.from('rooms').select('id,slug,name,description,is_private,created_by,created_at').order('name');
 if(r.error)throw r.error;rooms=r.data||[];
 const list=$('#roomList');if(list){
  list.replaceChildren();
  rooms.forEach(room=>{const b=document.createElement('button');b.type='button';b.className='room-link';b.classList.toggle('selected',room.name===$('#chatRoomTitle')?.textContent);b.dataset.room=room.name;const h=document.createElement('span');h.className='room-hash';h.textContent=room.is_private?'🔒':'#';b.append(h,document.createTextNode(' '+room.name));list.append(b)});
 }
 return rooms;
}
function enterRoom(name){
 let b=$$('.room-link').find(x=>x.dataset.room===name);
 if(!b){const list=$('#roomList');if(list){b=document.createElement('button');b.className='room-link';b.dataset.room=name;const h=document.createElement('span');h.className='room-hash';h.textContent='#';b.append(h,document.createTextNode(' '+name));list.append(b)}}
 showTab('chat');b?.click();
}
async function renderRooms(){
 const rows=await refreshRooms();
 const body=rows.map(r=>'<tr><td><b class="classic-username">'+(r.is_private?'🔒 ':'# ')+esc(r.name)+'</b></td><td>'+esc(r.description||'Open room for conversation.')+'</td><td><span class="classic-status'+(r.is_private?' new':'')+'">'+(r.is_private?'PRIVATE CABIN':'PUBLIC ROOM')+'</span></td><td><button type="button" class="classic-button" data-action="enter-room" data-name="'+esc(r.name)+'">Enter →</button></td></tr>').join('');
 $('#classicScreen').innerHTML=pageHead('⚓','Room list','Choose a public room or visit a private cabin you belong to.')+
 panel('YOUR AVAILABLE ROOMS','<table class="classic-table"><thead><tr><th>ROOM</th><th>ABOUT</th><th>TYPE</th><th></th></tr></thead><tbody>'+body+'</tbody></table>')+
 panel('OPEN A NEW ROOM','<form id="createRoomForm" class="classic-form"><label for="newRoomName">Room name</label><input id="newRoomName" name="name" maxlength="32" required placeholder="e.g. The Crow’s Nest"><label for="newRoomDescription">A short description</label><input id="newRoomDescription" name="description" maxlength="180" placeholder="What will people talk about?"><label for="newRoomType">Room visibility</label><select id="newRoomType" name="private" class="classic-input"><option value="false">Public room — anyone aboard can join</option><option value="true">Private cabin — invite members only</option></select><button class="classic-button" type="submit">Create room</button><small class="classic-muted">Private cabins are visible only to their owner and invited members.</small></form>');
}
async function renderCabins(){
 const r=await db.from('rooms').select('id,slug,name,description,created_by,created_at').eq('is_private',true).order('name');
 if(r.error)throw r.error;
 const owned=(r.data||[]).filter(x=>x.created_by===user.id);
 const cabins=(r.data||[]).map(x=>'<article class="classic-person-card"><span class="classic-avatar">⚿</span><div class="classic-person-copy"><b>'+esc(x.name)+'</b><small>'+esc(x.description||'A private harbour cabin')+' · '+(x.created_by===user.id?'Cabin owner':'Invited member')+'</small></div><div class="classic-person-actions"><button type="button" class="classic-button" data-action="enter-room" data-name="'+esc(x.name)+'">Enter cabin</button>'+(x.created_by!==user.id?'<button type="button" class="classic-button secondary" data-action="leave-cabin" data-id="'+esc(x.id)+'">Leave</button>':'')+'</div></article>').join('')||'<div class="classic-empty">No private cabins yet. Create one and invite your shipmates.</div>';
 const options=owned.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
 $('#classicScreen').innerHTML=pageHead('⚿','Private cabins','Invite-only rooms for close friends and smaller conversations.')+
 '<div class="classic-two-col"><div>'+panel('YOUR PRIVATE CABINS · '+(r.data||[]).length,'<div class="classic-card-grid">'+cabins+'</div>')+panel('CREATE A PRIVATE CABIN','<form id="createRoomForm" class="classic-form"><label for="newCabinName">Cabin name</label><input id="newCabinName" name="name" maxlength="32" required placeholder="e.g. Captain’s Quarters"><label for="newCabinDescription">Description</label><input id="newCabinDescription" name="description" maxlength="180" placeholder="A quiet place for your crew"><input type="hidden" name="private" value="true"><button class="classic-button" type="submit">Create my cabin</button></form>')+'</div><div>'+panel('INVITE A SHIPMATE','<form id="inviteRoomForm" class="classic-form"><label for="inviteCabin">Choose your cabin</label><select id="inviteCabin" name="room_id" class="classic-input" required>'+(options||'<option value="">Create a cabin first</option>')+'</select><label for="inviteUsername">Member username</label><input id="inviteUsername" name="username" maxlength="20" pattern="[A-Za-z0-9_-]+" required placeholder="Their Chatr nickname"><button class="classic-button" type="submit" '+(options?'':'disabled')+'>Send cabin invitation</button></form>')+panel('PRIVATE CABIN RULES','<p class="classic-muted">Only the cabin owner and invited members can see its room, read its messages or tap events inside it. Leaving a cabin removes your access; the owner remains in control of invitations.</p>')+'</div></div>';
}
async function renderStats(){
 const [messages,logs,sent,received,friends,clubCount,cabins,owned,taps]=await Promise.all([
  db.from('messages').select('id',{count:'exact',head:true}).eq('user_id',user.id),
  db.from('logbook_entries').select('id',{count:'exact',head:true}).eq('author_id',user.id),
  db.from('shipmail').select('id',{count:'exact',head:true}).eq('sender_id',user.id),
  db.from('shipmail').select('id',{count:'exact',head:true}).eq('recipient_id',user.id),
  db.from('friendships').select('id',{count:'exact',head:true}).eq('status','accepted').or('requester_id.eq.'+user.id+',addressee_id.eq.'+user.id),
  db.from('club_members').select('club_id',{count:'exact',head:true}).eq('profile_id',user.id),
  db.from('room_members').select('room_id',{count:'exact',head:true}).eq('profile_id',user.id),
  db.from('rooms').select('id',{count:'exact',head:true}).eq('created_by',user.id).eq('is_private',true),
  db.from('room_event_taps').select('id',{count:'exact',head:true}).eq('user_id',user.id)
 ]);
 for(const q of [messages,logs,sent,received,friends,clubCount,cabins,owned,taps])if(q.error)throw q.error;
 const stats=[['Messages sent',messages.count],['Logbook entries',logs.count],['ShipMail sent',sent.count],['ShipMail received',received.count],['Shipmates',friends.count],['Clubs joined',clubCount.count],['Cabins joined',cabins.count],['Cabins created',owned.count],['Harbour events tapped',taps.count]];
 const tiles=stats.map(([label,value])=>'<article class="classic-stat-card"><b>'+Number(value||0).toLocaleString()+'</b><small>'+label+'</small></article>').join('');
 $('#classicScreen').innerHTML=pageHead('▤','My statistics','Your activity on the Chatr harbour, counted from shared account records.')+
 panel('YOUR HARBOUR ACTIVITY','<div class="classic-stat-grid">'+tiles+'</div>')+
 panel('YOUR CURRENT RANK','<p class="classic-muted">Your ship rank is <b>'+esc(shipRank(profile.xp).name)+'</b>, with <b>'+Number(profile.xp||0).toLocaleString()+' XP</b>. Visit the Ranks page to see how you compare with the whole crew.</p>'+btn('View crew ranks','view-ranks','secondary'));
}
async function getFriendship(otherId){
 const r=await db.from('friendships').select('id,requester_id,addressee_id,status').or('and(requester_id.eq.'+user.id+',addressee_id.eq.'+otherId+'),and(requester_id.eq.'+otherId+',addressee_id.eq.'+user.id+')').maybeSingle();
 if(r.error)throw r.error;return r.data;
}
function personCard(p,relationship){
 let label='Add shipmate',action='add-friend',disabled='';
 if(relationship?.status==='accepted'){label='Shipmate ✓';action='none';disabled=' disabled'}
 else if(relationship?.status==='blocked'){label='Unavailable';action='none';disabled=' disabled'}
 else if(relationship?.status==='pending'&&relationship.requester_id===user.id){label='Request sent';action='none';disabled=' disabled'}
 else if(relationship?.status==='pending'){label='Accept request';action='accept-friend'}
 return '<div class="classic-person-card" data-username="'+esc(p.username)+'" data-user-id="'+esc(p.id)+'">'+(safeSrc(p.avatar_url)?'<img class="classic-avatar" src="'+safeSrc(p.avatar_url)+'" alt="">':'<span class="classic-avatar">'+esc((p.username||'?').charAt(0).toUpperCase())+'</span>')+'<div class="classic-person-copy"><b>'+esc(p.username)+'</b><small>'+esc(p.status_text||p.bio||'A member of the crew')+'</small></div><div class="classic-person-actions"><button class="classic-button secondary" data-action="view-logbook" data-username="'+esc(p.username)+'">Logbook</button><button class="classic-button" data-action="'+action+'" data-id="'+esc(p.id)+'"'+disabled+'>'+label+'</button></div></div>';
}
async function renderFriends(){
 const [outgoing,incoming]=await Promise.all([
  db.from('friendships').select('*').eq('requester_id',user.id),
  db.from('friendships').select('*').eq('addressee_id',user.id)
 ]);
 if(outgoing.error)throw outgoing.error;if(incoming.error)throw incoming.error;
 const all=[...(outgoing.data||[]),...(incoming.data||[])],ids=[...new Set(all.map(x=>x.requester_id===user.id?x.addressee_id:x.requester_id))];
 let people=[];if(ids.length){const p=await db.from('profiles').select('id,username,bio,status_text,role,xp,avatar_url').in('id',ids).order('username');if(p.error)throw p.error;people=p.data||[]}
 const byId=new Map(all.map(x=>[x.requester_id===user.id?x.addressee_id:x.requester_id,x]));
 const friends=people.filter(p=>byId.get(p.id)?.status==='accepted');
 const pending=people.filter(p=>byId.get(p.id)?.status==='pending');
 const cards=list=>list.map(p=>personCard(p,byId.get(p.id))).join('')||'<div class="classic-empty">No one here yet.</div>';
 $('#classicScreen').innerHTML=pageHead('♧','Shipmates','Find friends, accept invitations and keep your favourite people close.')+
 '<div class="classic-two-col"><div>'+panel('YOUR FRIEND LIST · '+friends.length,'<div class="classic-card-grid">'+cards(friends)+'</div>')+panel('FRIEND REQUESTS · '+pending.filter(p=>byId.get(p.id)?.addressee_id===user.id).length,'<div class="classic-card-grid">'+cards(pending)+'</div>')+'</div><div>'+panel('FIND A CHATTER','<form id="friendSearchForm" class="classic-form"><label for="friendSearch">Search by username</label><input id="friendSearch" name="q" maxlength="20" placeholder="Enter a nickname"><button class="classic-button" type="submit">Find people</button></form><div id="friendSearchResults" class="classic-card-grid" style="margin-top:10px"></div>')+panel('SHIPMATE TIP','<p class="classic-muted">Visit someone’s Logbook to leave a message. Friend requests are private to the two accounts involved.</p>')+'</div></div>';
}
async function searchPeople(q){
 let query=db.from('profiles').select('id,username,bio,status_text,role,xp,avatar_url').neq('id',user.id).order('username').limit(20);
 if(q)query=query.ilike('username','%'+q.replace(/[%_]/g,'')+'%');
 const r=await query;if(r.error)throw r.error;
 const cards=await Promise.all((r.data||[]).map(async p=>personCard(p,await getFriendship(p.id))));
 const host=$('#friendSearchResults');if(host)host.innerHTML=cards.join('')||'<div class="classic-empty">No matching crew members.</div>';
}
async function renderLogbook(target){
 const p=target||profile;activeLogbook=p;
 const q=await db.from('logbook_entries').select('id,profile_id,author_id,body,media_url,created_at').eq('profile_id',p.id).order('created_at',{ascending:false}).limit(100);
 if(q.error)throw q.error;
 const ids=[...new Set((q.data||[]).map(x=>x.author_id))];let authors=[];
 if(ids.length){const a=await db.from('profiles').select('id,username').in('id',ids);if(a.error)throw a.error;authors=a.data||[]}
 const byId=new Map(authors.map(x=>[x.id,x.username]));
 const entries=(q.data||[]).map(x=>'<article class="classic-log-entry"><b>'+esc(byId.get(x.author_id)||'Crew member')+'</b><p>'+esc(x.body)+'</p>'+mediaMarkup(x.media_url)+'<small>'+date(x.created_at)+'</small></article>').join('')||'<div class="classic-empty">This Logbook is still waiting for its first message. Be the first to sign it.</div>';
 const canSign=p.id!==user.id;
 $('#classicScreen').innerHTML=pageHead('📖','Logbook','A personal page and guestbook for everyone aboard.')+
 '<div class="classic-two-col"><div>'+panel('ABOUT '+esc(p.username.toUpperCase()),'<div class="classic-profile">'+(safeSrc(p.avatar_url)?'<img class="classic-profile-avatar" src="'+safeSrc(p.avatar_url)+'" alt="">':'<span class="classic-profile-avatar">'+esc(p.username.charAt(0).toUpperCase())+'</span>')+'<div class="classic-profile-meta"><h2>'+esc(p.username)+'</h2><p>'+(esc(p.bio)||'No biography written yet.')+'</p><p><span class="classic-online-dot"></span>'+esc(p.status_text||'Around the harbour')+'</p></div></div>')+panel('LEAVE A LOGBOOK MESSAGE','<form id="logbookForm" class="classic-form"><label for="logbookBody">Your message to '+esc(p.username)+'</label><textarea id="logbookBody" name="body" maxlength="1000" required placeholder="Write a friendly message…"></textarea><label for="logbookMedia">Add a photo or short video (optional)</label><input id="logbookMedia" name="media" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"><button class="classic-button" type="submit">Sign the Logbook</button></form>')+'</div><div>'+panel('GUESTBOOK MESSAGES · '+(q.data||[]).length,entries)+'</div></div>';
 if(!canSign){const f=$('#logbookForm');if(f){f.querySelector('textarea').placeholder='This is your Logbook. Other members can leave notes here.';f.querySelector('button').textContent='Add to my own Logbook'}}
}
async function renderShipmail(){
 const r=await db.from('shipmail').select('id,sender_id,recipient_id,subject,body,read_at,created_at').or('sender_id.eq.'+user.id+',recipient_id.eq.'+user.id).order('created_at',{ascending:false}).limit(100);
 if(r.error)throw r.error;
 const unread=(r.data||[]).filter(x=>mailboxMode==='inbox'&&x.recipient_id===user.id&&!x.read_at).map(x=>x.id);
 if(unread.length){const mark=await db.from('shipmail').update({read_at:new Date().toISOString()}).in('id',unread).eq('recipient_id',user.id);if(mark.error)throw mark.error;r.data.forEach(x=>{if(unread.includes(x.id))x.read_at=new Date().toISOString()})}
 const ids=[...new Set((r.data||[]).flatMap(x=>[x.sender_id,x.recipient_id]))],p=ids.length?await db.from('profiles').select('id,username').in('id',ids):{data:[]};
 if(p.error)throw p.error;const names=new Map((p.data||[]).map(x=>[x.id,x.username]));
 const rows=(r.data||[]).filter(x=>mailboxMode==='inbox'?x.recipient_id===user.id:x.sender_id===user.id).map(x=>'<article class="classic-mail-row"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(x.subject||'(no subject)')+'</b><span class="classic-status '+(!x.read_at&&x.recipient_id===user.id?'new':'')+'">'+(!x.read_at&&x.recipient_id===user.id?'NEW':(x.sender_id===user.id?'SENT':'READ'))+'</span></div><small>'+esc(x.sender_id===user.id?'To: '+(names.get(x.recipient_id)||'Crew member'):'From: '+(names.get(x.sender_id)||'Crew member'))+' · '+date(x.created_at)+'</small><p>'+esc(x.body)+'</p></article>').join('')||'<div class="classic-empty">No messages in this folder.</div>';
 $('#classicScreen').innerHTML=pageHead('✉','ShipMail','Private messages between registered members of the Chatr crew.')+
 '<div class="classic-two-col"><div>'+panel('WRITE SHIPMAIL','<form id="shipmailForm" class="classic-form"><label for="mailTo">To · username</label><input id="mailTo" name="to" required maxlength="20" pattern="[A-Za-z0-9_-]+" placeholder="Crew member nickname"><label for="mailSubject">Subject</label><input id="mailSubject" name="subject" maxlength="120" placeholder="A message from the harbour"><label for="mailBody">Message</label><textarea id="mailBody" name="body" maxlength="5000" required placeholder="Write your private message…"></textarea><button class="classic-button" type="submit">Send ShipMail</button></form>')+'</div><div>'+panel('YOUR MAILBOX · '+(r.data||[]).length,'<div style="display:flex;gap:6px;margin-bottom:10px"><button class="classic-button '+(mailboxMode==='inbox'?'':'secondary')+'" data-action="mailbox" data-mode="inbox">Inbox</button><button class="classic-button '+(mailboxMode==='sent'?'':'secondary')+'" data-action="mailbox" data-mode="sent">Sent items</button></div>'+rows)+'</div></div>';
}
async function renderRanks(){
 const r=await db.from('profiles').select('id,username,xp,role,status_text').order('xp',{ascending:false}).limit(100);
 if(r.error)throw r.error;
 const rows=(r.data||[]).map((p,i)=>'<tr><td><b>'+(i+1)+'</b></td><td><span class="classic-username" data-action="view-logbook" data-username="'+esc(p.username)+'">'+esc(p.username)+'</span></td><td>'+esc(shipRank(p.xp).name)+'</td><td>'+esc(p.role||'member')+'</td><td><b>'+Number(p.xp||0).toLocaleString()+'</b> XP</td><td>'+(p.id===user.id?'<span class="classic-status">YOU</span>':'')+'</td></tr>').join('');
 $('#classicScreen').innerHTML=pageHead('♛','Crew ranks','Build experience as you chat, make friends and explore the harbour.')+panel('TOP CHATTERS','<table class="classic-table"><thead><tr><th>PLACE</th><th>CHATTER</th><th>SHIP RANK</th><th>ACCOUNT ROLE</th><th>EXPERIENCE</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>');
}
async function renderGallery(){
 const r=await db.from('logbook_entries').select('id,profile_id,author_id,body,media_url,created_at').not('media_url','is',null).order('created_at',{ascending:false}).limit(80);
 if(r.error)throw r.error;
 const ids=[...new Set((r.data||[]).map(x=>x.author_id))];const profiles=ids.length?await db.from('profiles').select('id,username').in('id',ids):{data:[]};
 if(profiles.error)throw profiles.error;const names=new Map((profiles.data||[]).map(x=>[x.id,x.username]));
 const cards=(r.data||[]).map(x=>'<article class="classic-log-entry"><b>'+esc(names.get(x.author_id)||'Crew member')+'</b><p>'+esc(x.body||'Shared from the Logbook')+'</p>'+mediaMarkup(x.media_url)+'<small>'+date(x.created_at)+'</small></article>').join('')||'<div class="classic-empty">No photos or videos have been added yet. Share the first one from your Logbook.</div>';
 $('#classicScreen').innerHTML=pageHead('▧','Photo wall','Photos and short videos shared by members in their Logbooks.')+panel('LATEST FROM THE CREW',cards);
}
async function renderClubs(){
 const r=await db.from('clubs').select('id,slug,name,description,created_at').order('name');
 if(r.error)throw r.error;
 const joined=await db.from('club_members').select('club_id').eq('profile_id',user.id);
 if(joined.error)throw joined.error;
 const memberIds=new Set((joined.data||[]).map(x=>x.club_id));
 const cards=await Promise.all((r.data||[]).map(async c=>{
  const count=await db.from('club_members').select('profile_id',{count:'exact',head:true}).eq('club_id',c.id);
  const members=count.count??0,isMember=memberIds.has(c.id);
  return '<article class="classic-person-card"><span class="classic-avatar">♧</span><div class="classic-person-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.description||'A Chatr club')+' · '+members+' members</small></div><div class="classic-person-actions">'+(isMember?'<button class="classic-button" data-action="open-club" data-id="'+esc(c.id)+'">Open board</button>':'<button class="classic-button" data-action="join-club" data-id="'+esc(c.id)+'">Join club</button>')+'</div></article>';
 })).join('')||'<div class="classic-empty">No clubs yet. Start the first one.</div>';
 $('#classicScreen').innerHTML=pageHead('♧','Clubs & Boards','Join interest groups, start topics and chat beyond the live rooms.')+
 '<div class="classic-two-col"><div>'+panel('CLUB DIRECTORY','<div class="classic-card-grid">'+cards+'</div>')+'</div><div>'+panel('START A CLUB','<form id="createClubForm" class="classic-form"><label for="clubName">Club name</label><input id="clubName" name="name" maxlength="48" required placeholder="e.g. Old Web Collectors"><label for="clubDescription">Description</label><textarea id="clubDescription" name="description" maxlength="240" placeholder="What brings your club together?"></textarea><button class="classic-button" type="submit">Create club</button></form>')+'</div></div>';
}
async function renderClubBoard(clubId){
 activeClubId=clubId;
 const c=await db.from('clubs').select('id,name,description').eq('id',clubId).single();if(c.error)throw c.error;
 const membership=await db.from('club_members').select('club_id').eq('club_id',clubId).eq('profile_id',user.id).maybeSingle();if(membership.error)throw membership.error;
 const isMember=!!membership.data;
 const posts=await db.from('club_posts').select('id,club_id,author_id,title,body,created_at').eq('club_id',clubId).order('created_at',{ascending:false}).limit(60);if(posts.error)throw posts.error;
 const ids=(posts.data||[]).map(x=>x.id),replies=ids.length?await db.from('club_replies').select('id,post_id,author_id,body,created_at').in('post_id',ids).order('created_at'):{data:[]};if(replies.error)throw replies.error;
 const people=[...new Set([...(posts.data||[]).map(x=>x.author_id),...(replies.data||[]).map(x=>x.author_id)])];
 const names=people.length?await db.from('profiles').select('id,username').in('id',people):{data:[]};if(names.error)throw names.error;
 const byId=new Map((names.data||[]).map(x=>[x.id,x.username])),byPost=new Map();
 (replies.data||[]).forEach(x=>{if(!byPost.has(x.post_id))byPost.set(x.post_id,[]);byPost.get(x.post_id).push(x)});
 const topics=(posts.data||[]).map(p=>{
  const replyHtml=(byPost.get(p.id)||[]).map(x=>'<article class="classic-log-entry"><b>'+esc(byId.get(x.author_id)||'Crew member')+'</b><p>'+esc(x.body)+'</p><small>'+date(x.created_at)+'</small></article>').join('');
  const replyForm=isMember?'<form id="clubReplyForm-'+p.id+'" class="classic-form" style="margin-top:8px"><input type="hidden" name="post_id" value="'+esc(p.id)+'"><textarea name="body" maxlength="1500" rows="2" required placeholder="Reply to this topic…"></textarea><button class="classic-button secondary" type="submit">Post reply</button></form>':'';
  return '<article class="classic-log-entry"><b>'+esc(p.title)+'</b><small>Started by '+esc(byId.get(p.author_id)||'Crew member')+' · '+date(p.created_at)+'</small><p>'+esc(p.body)+'</p>'+replyHtml+replyForm+'</article>';
 }).join('')||'<div class="classic-empty">No topics yet. Start the first discussion in this club.</div>';
 $('#classicScreen').innerHTML=pageHead('♧',c.data.name,c.data.description||'Club message board')+
 '<p style="margin:0 0 9px">'+btn('← Club directory','back-clubs','secondary')+'</p>'+
 (isMember?panel('START A NEW TOPIC','<form id="clubPostForm" class="classic-form"><label for="clubPostTitle">Topic title</label><input id="clubPostTitle" name="title" maxlength="120" required placeholder="What would you like to discuss?"><label for="clubPostBody">Message</label><textarea id="clubPostBody" name="body" maxlength="4000" required placeholder="Start the conversation…"></textarea><button class="classic-button" type="submit">Publish topic</button></form>'):panel('JOIN THIS CLUB','<p class="classic-muted">Join the club to publish topics and reply to other members.</p>'+'<button type="button" class="classic-button" data-action="join-club" data-id="'+esc(clubId)+'">Join club</button>'))+
 panel('MESSAGE BOARD · '+(posts.data||[]).length+' TOPICS',topics);
}
async function renderProfile(){
 const r=await db.from('profiles').select('id,username,bio,status_text,role,xp,created_at,avatar_url').eq('id',user.id).single();
 if(r.error)throw r.error;profile=r.data;
 $('#classicScreen').innerHTML=pageHead('⚓','My profile','Your personal identity aboard the Chatr harbour.')+
 '<div class="classic-two-col"><div>'+panel('YOUR LOGBOOK IDENTITY','<div class="classic-profile">'+(safeSrc(profile.avatar_url)?'<img class="classic-profile-avatar" src="'+safeSrc(profile.avatar_url)+'" alt="">':'<span class="classic-profile-avatar">'+esc(profile.username.charAt(0).toUpperCase())+'</span>')+'<div class="classic-profile-meta"><h2>'+esc(profile.username)+'</h2><p><span class="classic-online-dot"></span> '+esc(profile.status_text||'Around the harbour')+'</p><p>Ship rank: '+esc(shipRank(profile.xp).name)+' · '+Number(profile.xp||0).toLocaleString()+' XP</p><p>Account role: '+esc(profile.role||'member')+'</p><p>Joined '+date(profile.created_at)+'</p></div></div>')+panel('EDIT YOUR PROFILE','<form id="profileForm" class="classic-form"><label for="profileBio">About me</label><textarea id="profileBio" name="bio" maxlength="500">'+esc(profile.bio||'')+'</textarea><label for="profileStatus">Current status</label><input id="profileStatus" name="status" maxlength="100" value="'+esc(profile.status_text||'')+'"><label for="profileAvatar">Profile picture</label><input id="profileAvatar" name="avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><small class="classic-muted">JPG, PNG, WebP or GIF · up to 25 MB</small><button class="classic-button" type="submit">Save profile</button></form>')+'</div><div>'+panel('YOUR ACCOUNT','<p class="classic-muted">Username: <b>'+esc(profile.username)+'</b></p><p class="classic-muted">Account role: '+esc(profile.role)+'</p><p class="classic-muted">Experience: '+Number(profile.xp||0).toLocaleString()+' XP</p><p class="classic-muted">Your profile is shared with signed-in members of the harbour.</p>')+'</div></div>';
}
async function refreshShipmail(){
 const r=await db.from('shipmail').select('id,read_at').eq('recipient_id',user.id).is('read_at',null);
 const tab=$('[data-tab="shipmail"]');if(tab){let base='ShipMail';tab.textContent=base+(r.data?.length?' ('+r.data.length+')':'')}
}
let contextMenuNode=null;
function closeContextMenu(){if(contextMenuNode){contextMenuNode.remove();contextMenuNode=null}}
function runComposerCommand(command){
 showTab('chat');const input=$('#chatInput');if(!input)return;
 input.value=command;input.focus();if(command==='/help')input.form?.requestSubmit();
}
async function openMemberLogbook(username){
 const r=await db.from('profiles').select('id,username,bio,status_text,role,xp,created_at,avatar_url').eq('username',username).single();
 if(r.error)throw r.error;
 setHeader('logbook');$$('.view').forEach(v=>v.classList.remove('active'));
 $('#classicScreen').hidden=false;const crumb=$('#crumb');if(crumb)crumb.textContent='Logbook';
 await renderLogbook(r.data);
}
async function openShipMailFor(username){
 setHeader('shipmail');$$('.view').forEach(v=>v.classList.remove('active'));
 $('#classicScreen').hidden=false;const crumb=$('#crumb');if(crumb)crumb.textContent='ShipMail';
 await renderShipmail();const to=$('#mailTo');if(to){to.value=username;to.focus()}
}
async function sendFriendRequestTo(username){
 const target=await db.from('profiles').select('id,username').eq('username',username).single();
 if(target.error)throw new Error('Could not find '+username+'.');
 if(target.data.id===user.id)throw new Error('That is your own account.');
 const existing=await getFriendship(target.data.id);
 if(existing?.status==='accepted')throw new Error(username+' is already your shipmate.');
 if(existing?.status==='pending')throw new Error('A friend request already exists with '+username+'.');
 if(existing?.status==='blocked')throw new Error('This account is not available for friend requests.');
 const r=await db.from('friendships').insert({requester_id:user.id,addressee_id:target.data.id,status:'pending'});
 if(r.error)throw r.error;note('Shipmate request sent to '+username+'.',true);
}
async function copyContextText(value){
 try{await navigator.clipboard.writeText(value);note('Copied: '+value,true)}
 catch{const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();note(ok?'Copied: '+value:'Could not copy this text.',ok)}
}
function showContextMenu(e,items){
 e.preventDefault();closeContextMenu();
 const menu=document.createElement('div');menu.className='classic-context-menu';menu.setAttribute('role','menu');
 items.forEach(item=>{
  if(item.separator){const line=document.createElement('div');line.className='classic-context-divider';menu.append(line);return}
  const button=document.createElement('button');button.type='button';button.setAttribute('role','menuitem');
  button.textContent=item.label;if(item.disabled)button.disabled=true;
  button.addEventListener('click',async ev=>{
   ev.preventDefault();ev.stopPropagation();closeContextMenu();
   try{await item.run()}catch(err){note(err.message||'That quick action could not be completed.')}
  });
  menu.append(button);
 });
 document.body.append(menu);contextMenuNode=menu;
 const width=menu.offsetWidth||220,height=menu.offsetHeight||220;
 menu.style.left=Math.max(8,Math.min(e.clientX,window.innerWidth-width-8))+'px';
 menu.style.top=Math.max(8,Math.min(e.clientY,window.innerHeight-height-8))+'px';
}
function handleContextMenu(e){
 if(!document.body.classList.contains('chatr-classic'))return;
 if(e.target.closest('input,textarea,select,a,[contenteditable="true"]'))return;
 const msg=e.target.closest('.message'),member=e.target.closest('.member'),person=e.target.closest('.classic-person-card');
 const roomLink=e.target.closest('.room-link,[data-join],[data-card-room]');
 const username=msg?.dataset.username||member?.dataset.username||person?.dataset.username||'';
 const actions=[];
 if(username){
  actions.push({label:'Mention @'+username,run:()=>{showTab('chat');const input=$('#chatInput');if(input){input.value='@'+username+' ';input.focus()}}});
  actions.push({label:'View '+username+'’s Logbook',run:()=>openMemberLogbook(username)});
  if(username!==profile.username){
   actions.push({label:'Add '+username+' as Shipmate',run:()=>sendFriendRequestTo(username)});
   actions.push({label:'Send ShipMail to '+username,run:()=>openShipMailFor(username)});
  }
  actions.push({label:'Copy username',run:()=>copyContextText(username)});
  if(['admin','owner'].includes(profile?.role)){
   actions.push({separator:true},{label:'Admin: write room announcement',run:()=>runComposerCommand('/announce ')});
   if(msg?.dataset.messageId)actions.push({label:'Admin: delete this message',run:async()=>{if(!window.confirm('Delete this message for everyone in the room?'))return;const r=await db.from('messages').delete().eq('id',msg.dataset.messageId);if(r.error)throw r.error;note('Message removed from the room.',true)}});
  }
  showContextMenu(e,actions);return;
 }
 if(roomLink){
  const name=roomLink.dataset.room||roomLink.dataset.join||roomLink.dataset.cardRoom||'';
  if(name)actions.push({label:'Enter '+name,run:()=>enterRoom(name)},{label:'Copy room name',run:()=>copyContextText(name)});
  actions.push({separator:true},{label:'Open room directory',run:()=>showTab('rooms')},{label:'Private cabins',run:()=>showTab('cabins')});
  showContextMenu(e,actions);return;
 }
 if(e.target.closest('.chat-layout,.main-area,#classicScreen')){
  actions.push({label:'Focus message box',run:()=>{showTab('chat');$('#chatInput')?.focus()}});
  actions.push({label:'Show chat commands · /help',run:()=>runComposerCommand('/help')});
  actions.push({label:'Open room directory',run:()=>showTab('rooms')});
  actions.push({label:'Open Shipmates',run:()=>showTab('friends')});
  actions.push({label:'Open my Logbook',run:()=>showTab('logbook')});
  if(['admin','owner'].includes(profile?.role))actions.push({separator:true},{label:'Admin: write room announcement',run:()=>runComposerCommand('/announce ')},{label:'Admin: show status',run:()=>runComposerCommand('/admin')});
  showContextMenu(e,actions);
 }
}
function bindContextMenus(){
 if(document.documentElement.dataset.classicContextBound)return;
 document.documentElement.dataset.classicContextBound='1';
 document.addEventListener('contextmenu',handleContextMenu);
 document.addEventListener('click',e=>{if(contextMenuNode&&!e.target.closest('.classic-context-menu'))closeContextMenu()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeContextMenu()});
 window.addEventListener('scroll',closeContextMenu,true);
}
async function start(){
 if(started||!document.body.classList.contains('chatr-live-mode'))return;
 started=true;
 try{
  if(!db)db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
  const s=await db.auth.getSession();user=s.data?.session?.user;
  if(!user){started=false;return}
  const p=await db.from('profiles').select('id,username,bio,status_text,role,xp,created_at,avatar_url').eq('id',user.id).single();
  if(p.error)throw p.error;profile=p.data;
  createShell();
  await refreshRooms();
  await refreshShipmail();
  showTab('chat');
  if(!listenersBound){document.addEventListener('click',handleClick);document.addEventListener('submit',handleSubmit);listenersBound=true}
  bindContextMenus();
  if(!authListenerBound){db.auth.onAuthStateChange((event,session)=>{if(!session){started=false;document.body.classList.remove('chatr-classic','classic-chat-mode');$('.classic-masthead')?.remove();$('#classicScreen')?.remove()}else if(!started){user=session.user;setTimeout(()=>start(),250)}});authListenerBound=true}
 }catch(e){started=false;console.error('Chatr Classic initialisation:',e)}
}
async function handleClick(e){
 const b=e.target.closest('[data-action]');if(!b)return;
 const action=b.dataset.action;
 try{
  if(action==='enter-room'){const name=b.dataset.name||b.closest('tr')?.querySelector('td b')?.textContent?.replace(/^[🔒#]\s*/,'');if(name)enterRoom(name)}
  if(action==='view-ranks'){showTab('ranks')}
  if(action==='leave-cabin'){
   const r=await db.from('room_members').delete().eq('room_id',b.dataset.id).eq('profile_id',user.id);if(r.error)throw r.error;
   await refreshRooms();await renderCabins();note('You have left the private cabin.',true)
  }
  if(action==='view-logbook'){const username=b.dataset.username;if(username){showTab('logbook');const p=await db.from('profiles').select('id,username,bio,status_text,role,xp,created_at,avatar_url').eq('username',username).single();if(p.error)throw p.error;await renderLogbook(p.data)}}
  if(action==='add-friend'||action==='accept-friend'){
   b.disabled=true;
   if(action==='add-friend'){const r=await db.from('friendships').insert({requester_id:user.id,addressee_id:b.dataset.id,status:'pending'});if(r.error)throw r.error;note('Friend request sent.',true)}
   else{const r=await db.from('friendships').update({status:'accepted'}).eq('id',(await getFriendship(b.dataset.id)).id);if(r.error)throw r.error;note('Friend request accepted. You are now shipmates.',true)}
   await renderFriends();
  }
  if(action==='open-club'){await renderClubBoard(b.dataset.id)}
  if(action==='back-clubs'){await renderClubs();activeClubId=null}
  if(action==='join-club'){
   const clubId=b.dataset.id||activeClubId;if(!clubId)throw new Error('Choose a club first.');
   const r=await db.from('club_members').insert({club_id:clubId,profile_id:user.id});if(r.error&&r.error.code!=='23505')throw r.error;
   await renderClubBoard(clubId);note('You have joined the club.',true)
  }
  if(action==='mailbox'){mailboxMode=b.dataset.mode;await renderShipmail()}
 }catch(err){b.disabled=false;note(err.message||'That action could not be completed.')}
}
async function handleSubmit(e){
 const f=e.target;
 try{
  if(f.id==='createRoomForm'){
   e.preventDefault();const d=new FormData(f),name=String(d.get('name')||'').trim(),description=String(d.get('description')||'').trim();
   if(name.length<2||name.length>32)throw new Error('Room names must be 2–32 characters.');
   const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
   if(!slug)throw new Error('Choose a room name containing letters or numbers.');
   const is_private=String(d.get('private')||'false')==='true';
   const r=await db.from('rooms').insert({slug,name,description,is_private,created_by:user.id}).select().single();
   if(r.error)throw r.error;
   if(is_private){const member=await db.from('room_members').insert({room_id:r.data.id,profile_id:user.id,invited_by:user.id});if(member.error)throw member.error}
   await refreshRooms();note('Your '+(is_private?'private cabin ':'public room ')+'"'+name+'" has been created.',true);enterRoom(name);
  }
  if(f.id==='friendSearchForm'){
   e.preventDefault();const q=String(new FormData(f).get('q')||'').trim();await searchPeople(q);
  }
  if(f.id==='inviteRoomForm'){
   e.preventDefault();const d=new FormData(f),room_id=String(d.get('room_id')||''),username=String(d.get('username')||'').trim();
   if(!room_id||!username)throw new Error('Choose one of your cabins and enter a username.');
   const target=await db.from('profiles').select('id,username').ilike('username',username).single();if(target.error)throw new Error('No member found with the username "'+username+'".');
   if(target.data.id===user.id)throw new Error('You already own this cabin.');
   const invite=await db.from('room_members').insert({room_id,profile_id:target.data.id,invited_by:user.id});if(invite.error){if(invite.error.code==='23505')throw new Error('That member already has access to this cabin.');throw invite.error}
   f.reset();await refreshRooms();await renderCabins();note('Invitation sent to '+target.data.username+'.',true)
  }
  if(f.id==='logbookForm'){
   e.preventDefault();const d=new FormData(f),body=String(d.get('body')||'').trim(),file=f.querySelector('[name="media"]')?.files?.[0];if(!body&&!file)throw new Error('Write a message or choose a photo/video first.');
   const media_url=file?await uploadMedia(file,'logbook'):null;
   const r=await db.from('logbook_entries').insert({profile_id:activeLogbook.id,author_id:user.id,body:body||'Shared a photo or video.',media_url});if(r.error)throw r.error;
   await renderLogbook(activeLogbook);note('Your Logbook message has been posted.',true);
  }
  if(f.id==='shipmailForm'){
   e.preventDefault();const d=new FormData(f),to=String(d.get('to')||'').trim(),subject=String(d.get('subject')||'').trim(),body=String(d.get('body')||'').trim();
   const target=await db.from('profiles').select('id,username').ilike('username',to).single();if(target.error)throw new Error('No member found with the username "'+to+'".');
   if(target.data.id===user.id)throw new Error('You cannot send ShipMail to yourself.');
   if(!body)throw new Error('Write a message before sending.');
   const r=await db.from('shipmail').insert({sender_id:user.id,recipient_id:target.data.id,subject,body});if(r.error)throw r.error;
   f.reset();mailboxMode='sent';await renderShipmail();await refreshShipmail();note('ShipMail sent to '+target.data.username+'.',true);
  }
  if(f.id==='profileForm'){
   e.preventDefault();const d=new FormData(f),bio=String(d.get('bio')||'').trim(),status_text=String(d.get('status')||'').trim(),file=f.querySelector('[name="avatar"]')?.files?.[0];
   const avatar_url=file?await uploadMedia(file,'avatar'):profile.avatar_url;
   const r=await db.from('profiles').update({bio,status_text,avatar_url}).eq('id',user.id);if(r.error)throw r.error;
   profile={...profile,bio,status_text,avatar_url};await renderProfile();note('Your profile has been saved.',true);
  }
  if(f.id==='createClubForm'){
   e.preventDefault();const d=new FormData(f),name=String(d.get('name')||'').trim(),description=String(d.get('description')||'').trim();
   if(name.length<2||name.length>48)throw new Error('Club names must be 2–48 characters.');
   const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
   if(!slug)throw new Error('Choose a club name containing letters or numbers.');
   const created=await db.from('clubs').insert({slug,name,description,created_by:user.id}).select('id').single();if(created.error)throw created.error;
   const joined=await db.from('club_members').insert({club_id:created.data.id,profile_id:user.id});if(joined.error)throw joined.error;
   await renderClubBoard(created.data.id);note('Club created. The message board is ready.',true);
  }
  if(f.id==='clubPostForm'){
   e.preventDefault();const d=new FormData(f),title=String(d.get('title')||'').trim(),body=String(d.get('body')||'').trim();
   if(!activeClubId)throw new Error('Return to the club and try again.');
   const r=await db.from('club_posts').insert({club_id:activeClubId,author_id:user.id,title,body});if(r.error)throw r.error;
   await renderClubBoard(activeClubId);note('Your topic has been published.',true);
  }
  if(f.id.startsWith('clubReplyForm-')){
   e.preventDefault();const d=new FormData(f),post_id=Number(d.get('post_id')),body=String(d.get('body')||'').trim();
   if(!Number.isSafeInteger(post_id)||!body)throw new Error('Write a reply before posting.');
   const r=await db.from('club_replies').insert({post_id,author_id:user.id,body});if(r.error)throw r.error;
   await renderClubBoard(activeClubId);note('Your reply has been posted.',true);
  }
 }catch(err){note(err.message||'The request could not be completed.')}
}
function watch(){
 if(document.body.classList.contains('chatr-live-mode')){start();return}
 const mo=new MutationObserver(()=>{if(document.body.classList.contains('chatr-live-mode')){mo.disconnect();start()}});
 mo.observe(document.body,{attributes:true,attributeFilter:['class']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
window.ChatrClassic={showTab,refreshRooms};
})();