(function(){'use strict';
const c=window.CHATR_CONFIG||{},ok=c.supabaseUrl&&c.supabaseAnonKey&&window.supabase?.createClient;
const gate=document.createElement('div');gate.className='live-gate';gate.id='liveGate';gate.innerHTML='<section class="live-gate-card"><div class="live-gate-mark">⚓</div><div class="eyebrow">CHATR · LIVE HARBOUR</div><h1>Real people. <em>Real conversations.</em></h1><p id="liveText"></p><div id="liveBody"></div><small>Made by <strong>Dave-VR</strong></small></section>';document.body.append(gate);const shell=document.querySelector('.app-shell');if(shell)shell.style.display='none';const text=gate.querySelector('#liveText'),body=gate.querySelector('#liveBody');
if(!ok){text.textContent='Live-only mode is active. Demo messages, invented member counts and browser-only progress are disabled. Connect the shared backend to open the harbour.';body.innerHTML='<div class="live-setup-steps"><b>One-time backend setup</b><ol><li>Create a Supabase project.</li><li>Run <code>supabase/schema.sql</code> in SQL Editor.</li><li>Add the Project URL and anon key to <code>js/supabase-config.js</code>.</li></ol><p>Never put a service-role key in the website.</p></div>';return}
const db=window.supabase.createClient(c.supabaseUrl,c.supabaseAnonKey);let user,profile,currentProfile,room,chat,presence,eventChannel,eventTimer,authInProgress=false,startPromise=null,profileTimer=null;
const el=s=>document.querySelector(s),txt=(s,v)=>{if(el(s))el(s).textContent=v},esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const harbourEvents=window.ChatrHarbourEvents?.create({db,getUser:()=>user,onReward:async xp=>{profile.xp=Number(profile.xp||0)+Number(xp||0);await renderRealStats()},onNotice:showLiveNotice});
function authForm(){text.textContent='Use one username and password. No email address is needed.';body.innerHTML='<form id="liveAuth"><label>Username</label><input name="username" autocomplete="username" minlength="3" maxlength="20" pattern="[A-Za-z0-9_-]+" required><label>Password</label><input name="password" type="password" autocomplete="current-password" minlength="8" required><div class="live-auth-actions"><button class="button button-primary" type="button" data-mode="in">Log in</button><button class="button button-outline" type="button" data-mode="up">Create account</button></div><p id="authStatus" role="status" aria-live="polite"></p></form>';const form=el('#liveAuth');form.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',async()=>{const mode=button.dataset.mode,f=new FormData(form),username=String(f.get('username')||'').trim(),password=String(f.get('password')||'');if(!/^[A-Za-z0-9_-]{3,20}$/.test(username)){txt('#authStatus','Username must be 3–20 letters, numbers, underscores or hyphens.');return}if(password.length<8){txt('#authStatus','Password must be at least 8 characters.');return}const email=username.toLowerCase()+'@users.chatr.invalid',buttons=[...form.querySelectorAll('button')];buttons.forEach(x=>x.disabled=true);txt('#authStatus',mode==='up'?'Creating your account…':'Logging in…');try{authInProgress=true;const r=mode==='up'?await db.auth.signUp({email,password,options:{data:{username}}}):await db.auth.signInWithPassword({email,password});authInProgress=false;if(r.error){let message=r.error.message;if(/already registered|already exists/i.test(message))message='That username is already registered. Choose Log in instead.';else if(/invalid login credentials/i.test(message))message='Username or password is incorrect. Check spelling, or create an account if you are new.';txt('#authStatus',message);return}if(mode==='up'&&!r.data.session){txt('#authStatus','Supabase still requires email confirmation. The project owner must switch OFF Confirm email in Authentication → Sign In / Providers → Email.');return}if(!r.data.user){txt('#authStatus','No user session was returned. Please try again.');return}txt('#authStatus','Success. Opening Chatr…');await start(r.data.user)}catch(error){txt('#authStatus','Could not connect: '+(error?.message||'network error')+'. Refresh and try again.')}finally{authInProgress=false;buttons.forEach(x=>x.disabled=false)}}))}
function showGate(t){if(shell)shell.style.display='none';gate.style.display='grid';authForm();if(t)text.textContent=t}
function showApp(){gate.style.display='none';if(shell){shell.style.display='grid';shell.style.visibility='visible'}el('#authGate')?.remove()}function openChatView(){const view=el('#view-chat');if(!view)throw new Error('Chat screen #view-chat is missing from index.html.');document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v===view));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view==='chat'));txt('#crumb','The Lobby');gate.style.display='none';if(shell){shell.style.display='grid';shell.style.visibility='visible'}el('#authGate')?.remove();window.scrollTo(0,0)}
function showLiveNotice(message){
 let n=el('#liveRuntimeNotice');
 if(!n){
  n=document.createElement('div');n.id='liveRuntimeNotice';
  n.style.cssText='position:fixed;z-index:99999;top:12px;left:50%;transform:translateX(-50%);width:min(720px,calc(100% - 24px));padding:13px 16px;border:1px solid #d69b55;border-radius:12px;background:#241b16;color:#fff3df;box-shadow:0 8px 30px #0008;font:600 13px/1.45 system-ui;white-space:normal';
  document.body.append(n);
 }
 n.textContent=message;
}
function start(u){
 if(startPromise)return startPromise;
 startPromise=(async()=>{
  user=u;
  const profileRequest=db.from('profiles').select('*').eq('id',u.id).single();
  const q=await Promise.race([profileRequest,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Profile request timed out after 12 seconds. Check the Supabase connection and profiles table.')),12000))]);
  if(q.error){
   showGate('Your login worked, but Chatr could not load your profile.');
   const status=el('#authStatus');
   if(status)status.textContent='Profile error: '+q.error.message+'. Confirm supabase/schema.sql was run and the profile row exists.';
   return;
  }
  profile=q.data;currentProfile=profile;
  if(window.state)state.room='The Lobby';
  txt('.profile-name-row h1',profile.username);
  txt('.profile-large',profile.username[0].toUpperCase());
  document.querySelectorAll('.profile-name-row .role-tag').forEach(x=>x.remove());
  if(profile.role&&profile.role!=='member'){const badge=document.createElement('span');badge.className='role-tag '+(['owner','admin'].includes(profile.role)?'admin':profile.role);badge.textContent=profile.role==='admin'?'ADMIN':profile.role.toUpperCase();el('.profile-name-row')?.append(badge)}
  txt('.profile-bio',profile.bio||'A new face aboard the Chatr fleet.');
  txt('.about-text',profile.bio||'A new face aboard the Chatr fleet.');
  txt('.status-card span',profile.status_text||'Just arrived aboard.');
  document.body.classList.add('chatr-live-mode');
  document.querySelectorAll('.leaderboard-panel .leader-row,.your-rank,.guest-note').forEach(x=>x.remove());
  document.querySelectorAll('.room-card .avatar-stack').forEach(x=>x.remove());
  document.querySelectorAll('.room-card .live-pill').forEach(x=>x.textContent='PUBLIC ROOM');
  document.querySelector('.quest-panel')?.remove();
  document.querySelectorAll('[data-view="shop"],[data-view="game"],[data-view="friends"],[data-view="messages"]').forEach(x=>x.remove());
  document.querySelectorAll('.side-nav [data-view="game"],.side-nav [data-view="shop"]').forEach(x=>x.remove());
  document.querySelectorAll('.right-rail .rail-section').forEach(x=>{if(/DAILY QUESTS|YOUR STARDUST/.test(x.textContent))x.remove()});
  showApp();
  renderRealStats().catch(e=>showLiveNotice('Your account is open, but some profile statistics could not load: '+e.message));
  if(profileTimer)clearInterval(profileTimer);
  profileTimer=setInterval(async()=>{try{await db.from('profiles').update({last_seen_at:new Date().toISOString()}).eq('id',user.id);const fresh=await db.from('profiles').select('*').eq('id',user.id).single();if(fresh.data){profile=fresh.data;renderRealStats().catch(()=>{})}}catch(e){showLiveNotice('Connection issue refreshing your profile: '+e.message)}},45000);
  txt('#openProfile .profile-mini-copy b',profile.username);txt('#openProfile .avatar',profile.username[0].toUpperCase());const profileRole=el('#openProfile .profile-mini-copy small');if(profileRole){profileRole.replaceChildren();const dot=document.createElement('i');dot.className='online-dot';profileRole.append(dot,document.createTextNode(' '+(({admin:'Harbour Administrator',owner:'Harbour Owner',moderator:'Moderator',helper:'Helper'})[profile.role]||'Crew Member')))}txt('#topProfile',profile.username[0].toUpperCase());
  const logout=el('#logoutButton');
  if(logout&&!logout.dataset.liveBound){logout.dataset.liveBound='1';logout.textContent='Log out';logout.addEventListener('click',async e=>{e.preventDefault();e.stopImmediatePropagation();await db.auth.signOut()},{capture:true})}
  txt('.welcome-row h1','Welcome aboard, '+profile.username+'.');
  let roomError=null;
  try{await Promise.race([loadRoom('the-lobby'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Lobby request timed out.')),9000))])}catch(e){roomError=e}
  try{openChatView()}catch(e){showLiveNotice('You are signed in, but the chat screen could not open: '+e.message);throw e}
  if(roomError)showLiveNotice('You are signed in. The chat screen is open, but the Lobby did not load: '+roomError.message);
  else {const notice=el('#liveRuntimeNotice');if(notice)notice.remove()}
  db.from('profiles').update({last_seen_at:new Date().toISOString()}).eq('id',u.id).then(({error})=>{if(error)showLiveNotice('Chat is open. Could not update last-seen status: '+error.message)});
 })().catch(error=>{
  const message='Chatr sign-in completed, but startup failed: '+(error?.message||String(error));
  if(shell&&shell.style.display!=='none')showLiveNotice(message);
  else {showGate('Your login worked, but Chatr could not finish opening.');const status=el('#authStatus');if(status)status.textContent=message}
 }).finally(()=>{startPromise=null});
 return startPromise;
}
async function renderRealStats(){
 const xp=Number(profile.xp||0),level=Math.floor(Math.sqrt(xp/100))+1,next=level*level*100,base=(level-1)*(level-1)*100,pct=Math.max(0,Math.min(100,(xp-base)/Math.max(1,next-base)*100));
 txt('#xpNumber',xp.toLocaleString());txt('#railXp',xp.toLocaleString()+' XP');txt('#profileLevel',level);txt('#levelTitle','Level '+level+' · Crew member');txt('#railLevel',level+' · Crew member');txt('#nextXp',next.toLocaleString());txt('#railPercent',Math.round(pct)+'%');if(el('#railFill'))el('#railFill').style.width=pct+'%';if(el('#xpFill'))el('#xpFill').style.width=pct+'%';
 const stat=document.querySelectorAll('.profile-stats b');if(stat[0])stat[0].textContent=level;if(stat[1])stat[1].textContent=xp.toLocaleString();
 const [friends,notes,users,rooms,messages,top]=await Promise.all([
  db.from('friendships').select('id',{count:'exact',head:true}).eq('status','accepted').or('requester_id.eq.'+user.id+',addressee_id.eq.'+user.id),
  db.from('logbook_entries').select('id',{count:'exact',head:true}).eq('profile_id',user.id),
  db.from('profiles').select('id',{count:'exact',head:true}).gte('last_seen_at',new Date(Date.now()-120000).toISOString()),
  db.from('rooms').select('id',{count:'exact',head:true}),
  db.from('messages').select('id',{count:'exact',head:true}).gte('created_at',new Date(new Date().setHours(0,0,0,0)).toISOString()),
  db.from('profiles').select('username,xp,role').order('xp',{ascending:false}).limit(3)
 ]);
 if(stat[2])stat[2].textContent=friends.count??'—';if(stat[3])stat[3].textContent=notes.count??'—';
 const pulse=document.querySelectorAll('.pulse-stat b');if(pulse[0])pulse[0].textContent=users.count??'—';if(pulse[1])pulse[1].textContent=rooms.count??'—';const roomLabel=document.querySelectorAll('.pulse-stat small')[1];if(roomLabel)roomLabel.textContent='rooms available';if(pulse[2])pulse[2].textContent=messages.count??'—';
 const host=document.querySelector('.leaderboard-panel');if(host&&top.data){host.querySelectorAll('.leader-row').forEach(x=>x.remove());const your=host.querySelector('.your-rank');top.data.forEach((p,i)=>{const row=document.createElement('div');row.className='leader-row';const rank=document.createElement('span');rank.className='leader-rank';rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('b');name.textContent=p.username;const xpEl=document.createElement('b');xpEl.className='leader-xp';xpEl.textContent=Number(p.xp).toLocaleString()+' XP';row.append(rank,name,xpEl);host.insertBefore(row,your)});}
}
function showChatSpell(type,actor,target){
 const themes={
  hug:{title:'A harbour hug!',emoji:['🫂','💙','✨','⚓']},
  love:{title:'A little love sent!',emoji:['💙','💛','💖','✨']},
  snowball:{title:'Snowball fight!',emoji:['❄️','☃️','🌨️','❄️']},
  slap:{title:'A playful cartoon bonk!',emoji:['💥','⭐','🌀']},
  fireworks:{title:'Fireworks over the harbour!',emoji:['🎆','✨','🎇','⭐']},
  matrix:{title:'Entering the matrix…',emoji:['0','1','▣','💚']},
  ghost:{title:'A friendly ghost sails by!',emoji:['👻','🌙','✨']},
  confetti:{title:'A harbour celebration!',emoji:['🎉','🎊','✨','🎈']},
  dragon:{title:'A dragon circles the ship!',emoji:['🐉','🔥','✨']},
  party:{title:'Deck party!',emoji:['🪩','🎶','💃','⭐']},
  sparkle:{title:'A little harbour magic!',emoji:['✨','🌟','💫','⚓']}
 };
 const t=themes[type];if(!t)return;
 const layer=el('#effectLayer')||document.body;
 const toast=document.createElement('div');toast.className='chat-spell-toast';
 const heading=document.createElement('strong');heading.textContent=t.title;
 const caption=document.createElement('small');caption.textContent=actor+(target?' → '+target:'');
 toast.append(heading,caption);
 for(let i=0;i<20;i++){
  const p=document.createElement('span');p.className='chat-spell-particle';
  p.textContent=t.emoji[i%t.emoji.length];p.style.left=(Math.random()*100)+'%';
  p.style.animationDelay=(Math.random()*.55)+'s';
  p.style.setProperty('--spell-drift',(Math.random()*120-60)+'px');toast.append(p);
 }
 layer.append(toast);setTimeout(()=>toast.remove(),3300);
}
function addRoomNotice(message){
 const box=el('#messages');if(!box)return;
 const line=document.createElement('div');line.className='system-note room-command-note';
 line.textContent='⚓ '+message;box.append(line);box.scrollTop=box.scrollHeight;
}
function drawMessage(m,animateSpell=true){
 const raw=String(m.body||''),n=document.createElement('div');n.className='message';
 const metaData=m.profiles||{};
 n.dataset.username=metaData.username||'Chatter';n.dataset.userId=m.user_id||'';n.dataset.messageId=m.id||'';
 const fx=raw.match(/^!fx\|([a-z]+)\|([^|]+)\|([^|]*)$/);
 let visible=raw;
 if(fx){
  const actor=decodeURIComponent(fx[2]),target=decodeURIComponent(fx[3]||'');
  visible=actor+' used /'+fx[1]+(target?' on '+target:'');
  if(animateSpell)showChatSpell(fx[1],actor,target);
 }
 let a;
 if(metaData.avatar_url){try{const u=new URL(metaData.avatar_url,location.href);if(u.protocol==='https:'){a=document.createElement('img');a.src=u.href;a.alt='';a.loading='lazy'}}catch{}}
 if(!a){a=document.createElement('span');a.textContent=(metaData.username||'?')[0].toUpperCase()}
 a.className='msg-avatar';
 const b=document.createElement('div');b.className='msg-body';
 const meta=document.createElement('div');meta.className='msg-meta';
 const name=document.createElement('b');name.textContent=metaData.username||'Chatter';
 meta.append(name);
 if(['admin','owner','moderator','helper'].includes(metaData.role)){
  const badge=document.createElement('span');badge.className='role-tag '+(metaData.role==='admin'||metaData.role==='owner'?'admin':'helper');
  badge.textContent=metaData.role==='admin'?'ADMIN':metaData.role==='owner'?'OWNER':metaData.role.toUpperCase();meta.append(badge);
 }
 const time=document.createElement('time');time.textContent=new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});meta.append(time);
 const p=document.createElement('p');p.textContent=visible;if(raw.startsWith('* '))p.classList.add('chat-action-line');
 b.append(meta,p);n.append(a,b);return n;
}
function slugifyRoom(value){return String(value||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
async function sendRoomBody(body){
 if(!room||!body)return;
 const r=await db.from('messages').insert({room_id:room.id,user_id:user.id,body});
 if(r.error)showLiveNotice('Message could not be sent: '+r.error.message);
}
async function runSlashCommand(raw){
 const parts=raw.trim().split(/\s+/),command=(parts.shift()||'').toLowerCase(),argument=parts.join(' ');
 const commands=['/help','/commands','/me','/shrug','/roll','/flip','/8ball','/who','/time','/room','/clear','/announce','/admin','/hug','/love','/snowball','/slap','/fireworks','/matrix','/ghost','/confetti','/dragon','/party','/sparkle'];
 if(!command.startsWith('/'))return false;
 if(command==='/help'||command==='/commands'){
  addRoomNotice('CHAT COMMANDS');
  addRoomNotice('/me action · /shrug · /roll [sides] · /flip · /8ball question');
  addRoomNotice('/who · /time · /room room-name · /clear');
  addRoomNotice('/hug name · /love name · /snowball name · /slap name');
  addRoomNotice('/fireworks · /matrix · /ghost · /confetti · /dragon · /party · /sparkle');
  if(['admin','owner'].includes(profile?.role))addRoomNotice('/announce message · /admin');
  addRoomNotice('Right-click a member, message or room for quick actions.');return true;
 }
 if(!commands.includes(command)){addRoomNotice('Unknown command "'+command+'". Type /help to see the command list.');return true}
 if(command==='/admin'){
  if(!['admin','owner'].includes(profile?.role)){addRoomNotice('This command is available to harbour admins only.');return true}
  addRoomNotice('ADMINISTRATOR · '+profile.username+' · You can post room announcements with /announce message.');return true;
 }
 if(command==='/announce'){
  if(!['admin','owner'].includes(profile?.role)){addRoomNotice('Only a harbour admin can post announcements.');return true}
  if(!argument){addRoomNotice('Usage: /announce your announcement');return true}
  await sendRoomBody('⚓ HARBOUR ANNOUNCEMENT · '+profile.username+': '+argument);return true;
 }
 if(command==='/me'){
  if(!argument){addRoomNotice('Usage: /me waves to the crew');return true}
  await sendRoomBody('* '+profile.username+' '+argument);return true;
 }
 if(command==='/shrug'){await sendRoomBody(argument?'¯\\_(ツ)_/¯ '+argument:'¯\\_(ツ)_/¯');return true}
 if(command==='/roll'){
  const sides=parts.length?Number(parts[0]):6;
  if(!Number.isInteger(sides)||sides<2||sides>1000){addRoomNotice('Usage: /roll [2–1000]');return true}
  await sendRoomBody('🎲 '+profile.username+' rolled '+(1+Math.floor(Math.random()*sides))+' (1–'+sides+')');return true;
 }
 if(command==='/flip'){await sendRoomBody('🪙 '+profile.username+' flipped a coin: '+(Math.random()<.5?'Heads':'Tails'));return true}
 if(command==='/8ball'){
  if(!argument){addRoomNotice('Usage: /8ball will the ship reach the island?');return true}
  const answers=['Aye, most likely.','The sea says yes.','Not in this tide.','Ask again after the next watch.','The signs point to smooth sailing.','Very doubtful, matey.','It is looking promising.'];
  await sendRoomBody('🎱 '+profile.username+' asks "'+argument+'" — '+answers[Math.floor(Math.random()*answers.length)]);return true;
 }
 if(command==='/who'){
  const people=[...new Map(Object.values(presence?.presenceState?.()||{}).flat().map(x=>[x.username,x])).values()];
  addRoomNotice('ABOARD THIS ROOM ('+people.length+'): '+(people.map(x=>x.username).join(', ')||'No one else is currently visible.'));return true;
 }
 if(command==='/time'){addRoomNotice('Your local time: '+new Date().toLocaleString());return true}
 if(command==='/room'){
  const slug=slugifyRoom(argument);if(!slug){addRoomNotice('Usage: /room The Lobby');return true}
  const found=await db.from('rooms').select('slug').eq('slug',slug).maybeSingle();
  if(found.error||!found.data){addRoomNotice('Room not found or you do not have access to it.');return true}
  await loadRoom(found.data.slug);try{showView('chat')}catch{}return true;
 }
 if(command==='/clear'){el('#messages')?.replaceChildren();addRoomNotice('Chat view cleared on this device. Stored messages have not been deleted.');return true}
 const effect=command.slice(1);
 if(['hug','love','snowball','slap','fireworks','matrix','ghost','confetti','dragon','party','sparkle'].includes(effect)){
  const target=argument||'the room';
  await sendRoomBody('!fx|'+effect+'|'+encodeURIComponent(profile.username)+'|'+encodeURIComponent(target.slice(0,100)));
  return true;
 }
 return true;
}
async function loadRoom(slug){if(chat)await db.removeChannel(chat);if(presence)await db.removeChannel(presence);if(eventChannel)await db.removeChannel(eventChannel);harbourEvents?.clear();let r=await db.from('rooms').select('*').eq('slug',slug).single();if(r.error){el('#messages').textContent=r.error.message;return}room=r.data;document.querySelectorAll('.room-link').forEach(b=>b.classList.toggle('selected',b.dataset.room===room.name));state.room=room.name;txt('#chatRoomTitle',room.name);txt('#crumb',room.name);let box=el('#messages');box.replaceChildren();txt('#roomOnline','…');const members=el('.members-panel');members?.querySelectorAll('.member,.member-group').forEach(x=>x.remove());const memberCount=el('.members-head span');if(memberCount)memberCount.textContent='…';let h=await db.from('messages').select('id,body,user_id,created_at,profiles(username,avatar_url,role)').eq('room_id',room.id).order('created_at').limit(100);if(h.error){box.textContent=h.error.message;return}h.data.forEach(m=>box.append(drawMessage(m,false)));chat=db.channel('msgs-'+room.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'room_id=eq.'+room.id},async x=>{let p=await db.from('profiles').select('username,avatar_url,role').eq('id',x.new.user_id).single();box.append(drawMessage({...x.new,profiles:p.data}));box.scrollTop=box.scrollHeight}).on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},payload=>{const deletedId=String(payload.old?.id||'');document.querySelectorAll('.message').forEach(node=>{if(node.dataset.messageId===deletedId)node.remove()})}).subscribe();presence=db.channel('presence-'+room.id,{config:{presence:{key:user.id}}});presence.on('presence',{event:'sync'},()=>drawPresence(presence.presenceState()));presence.subscribe(s=>{if(s==='SUBSCRIBED')presence.track({id:user.id,username:profile.username,role:profile.role,avatar_url:profile.avatar_url||null})});eventChannel=db.channel('events-'+room.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'room_events',filter:'room_id=eq.'+room.id},payload=>showEvent(payload.new)).on('postgres_changes',{event:'UPDATE',schema:'public',table:'room_events',filter:'room_id=eq.'+room.id},payload=>harbourEvents?.handleUpdate(payload.new)).subscribe(status=>{if(status==='SUBSCRIBED')eventTick()});if(eventTimer)clearInterval(eventTimer);eventTick();eventTimer=setInterval(eventTick,60000)}
function drawPresence(state){
 const people=[...new Map(Object.values(state).flat().map(x=>[x.username,x])).values()];
 txt('#roomOnline',people.length);const memberCount=el('.members-head span');if(memberCount)memberCount.textContent=people.length;
 const panel=el('.members-panel');if(!panel)return;
 panel.querySelectorAll('.member,.member-group').forEach(x=>x.remove());
 const heading=document.createElement('div');heading.className='member-group';heading.textContent='ABOARD · '+people.length;panel.prepend(heading);
 people.forEach(p=>{
  const row=document.createElement('div');row.className='member';row.dataset.username=p.username;row.dataset.userId=p.id||'';
  let avatar;if(p.avatar_url){try{const u=new URL(p.avatar_url,location.href);if(u.protocol==='https:'){avatar=document.createElement('img');avatar.src=u.href;avatar.alt='';avatar.loading='lazy'}}catch{}}
  if(!avatar){avatar=document.createElement('span');avatar.textContent=(p.username||'?')[0].toUpperCase()}
  avatar.className='member-avatar';
  const copy=document.createElement('span'),name=document.createElement('b'),status=document.createElement('small');
  name.textContent=p.username;status.textContent=({admin:'Harbour administrator',owner:'Harbour owner',moderator:'Moderator',helper:'Helper'})[p.role]||'Crew member';
  copy.append(name,status);row.append(avatar,copy);
  if(p.role==='admin'||p.role==='owner'){const badge=document.createElement('span');badge.className='member-crown';badge.textContent='⚓';row.append(badge)}
  panel.insertBefore(row,el('.room-side-card'));
 });
}
el('#chatForm')?.addEventListener('submit',async e=>{e.preventDefault();e.stopImmediatePropagation();let input=el('#chatInput'),body=input.value.trim();if(!body||!room)return;input.value='';if(body.startsWith('/')){await runSlashCommand(body);return}await sendRoomBody(body)},{capture:true});
document.addEventListener('click',e=>{const b=e.target.closest('.room-link,[data-join],[data-card-room]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const name=b.dataset.room||b.dataset.join||b.dataset.cardRoom||'The Lobby';const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');loadRoom(slug);try{showView('chat')}catch{}},true);
async function eventTick(){if(!room)return;const r=await db.rpc('maybe_spawn_room_event',{p_room:room.id});if(r.error){showLiveNotice('Harbour event could not load: '+r.error.message);return}if(r.data)showEvent(r.data)}
function showEvent(e){harbourEvents?.show(e)}
db.auth.getSession().then(({data})=>data.session?start(data.session.user):showGate());db.auth.onAuthStateChange((ev,s)=>{if(s?.user&&!user&&!authInProgress)start(s.user);if(!s){user=null;profile=null;currentProfile=null;showGate('Signed out. Sign in to return.')}});window.addEventListener('beforeunload',()=>{if(chat)db.removeChannel(chat);if(presence)db.removeChannel(presence);if(eventChannel)db.removeChannel(eventChannel);harbourEvents?.clear()});
})();