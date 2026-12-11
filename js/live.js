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
  if(profile.role&&profile.role!=='member'){const badge=document.createElement('span');badge.className='role-tag '+(profile.role==='owner'?'admin':profile.role);badge.textContent=profile.role.toUpperCase();el('.profile-name-row')?.append(badge)}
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
  txt('#openProfile .profile-mini-copy b',profile.username);txt('#openProfile .avatar',profile.username[0].toUpperCase());const profileRole=el('#openProfile .profile-mini-copy small');if(profileRole){profileRole.replaceChildren();const dot=document.createElement('i');dot.className='online-dot';profileRole.append(dot,document.createTextNode(' '+(profile.role||'member')))}txt('#topProfile',profile.username[0].toUpperCase());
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
function drawMessage(m){let n=document.createElement('div');n.className='message';let a;if(m.profiles?.avatar_url){try{const u=new URL(m.profiles.avatar_url,location.href);if(u.protocol==='https:'){a=document.createElement('img');a.src=u.href;a.alt='';a.loading='lazy'} }catch{}}if(!a){a=document.createElement('span');a.textContent=(m.profiles?.username||'?')[0].toUpperCase()}a.className='msg-avatar';let b=document.createElement('div');b.className='msg-body';let meta=document.createElement('div');meta.className='msg-meta';let name=document.createElement('b');name.textContent=m.profiles?.username||'Chatter';let time=document.createElement('time');time.textContent=new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});meta.append(name,time);let p=document.createElement('p');p.textContent=m.body;b.append(meta,p);n.append(a,b);return n}
async function loadRoom(slug){if(chat)await db.removeChannel(chat);if(presence)await db.removeChannel(presence);if(eventChannel)await db.removeChannel(eventChannel);harbourEvents?.clear();let r=await db.from('rooms').select('*').eq('slug',slug).single();if(r.error){el('#messages').textContent=r.error.message;return}room=r.data;document.querySelectorAll('.room-link').forEach(b=>b.classList.toggle('selected',b.dataset.room===room.name));state.room=room.name;txt('#chatRoomTitle',room.name);txt('#crumb',room.name);let box=el('#messages');box.replaceChildren();txt('#roomOnline','…');const members=el('.members-panel');members?.querySelectorAll('.member,.member-group').forEach(x=>x.remove());const memberCount=el('.members-head span');if(memberCount)memberCount.textContent='…';let h=await db.from('messages').select('id,body,user_id,created_at,profiles(username,avatar_url)').eq('room_id',room.id).order('created_at').limit(100);if(h.error){box.textContent=h.error.message;return}h.data.forEach(m=>box.append(drawMessage(m)));chat=db.channel('msgs-'+room.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'room_id=eq.'+room.id},async x=>{let p=await db.from('profiles').select('username,avatar_url').eq('id',x.new.user_id).single();box.append(drawMessage({...x.new,profiles:p.data}));box.scrollTop=box.scrollHeight}).subscribe();presence=db.channel('presence-'+room.id,{config:{presence:{key:user.id}}});presence.on('presence',{event:'sync'},()=>drawPresence(presence.presenceState()));presence.subscribe(s=>{if(s==='SUBSCRIBED')presence.track({username:profile.username,role:profile.role,avatar_url:profile.avatar_url||null})});eventChannel=db.channel('events-'+room.id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'room_events',filter:'room_id=eq.'+room.id},payload=>harbourEvents?.handleUpdate(payload.new)).subscribe();if(eventTimer)clearInterval(eventTimer);eventTimer=setInterval(eventTick,6500);eventTick()}
function drawPresence(state){let people=[...new Map(Object.values(state).flat().map(x=>[x.username,x])).values()];txt('#roomOnline',people.length);const memberCount=el('.members-head span');if(memberCount)memberCount.textContent=people.length;let panel=el('.members-panel');if(!panel)return;panel.querySelectorAll('.member,.member-group').forEach(x=>x.remove());let h=document.createElement('div');h.className='member-group';h.textContent='ABOARD · '+people.length;panel.prepend(h);people.forEach(p=>{let row=document.createElement('div');row.className='member';let a;if(p.avatar_url){try{const u=new URL(p.avatar_url,location.href);if(u.protocol==='https:'){a=document.createElement('img');a.src=u.href;a.alt='';a.loading='lazy'}}catch{}}if(!a){a=document.createElement('span');a.textContent=p.username[0].toUpperCase()}a.className='member-avatar';let s=document.createElement('span'),b=document.createElement('b'),sm=document.createElement('small');b.textContent=p.username;sm.textContent=p.role;s.append(b,sm);row.append(a,s);panel.insertBefore(row,el('.room-side-card'))})}
el('#chatForm')?.addEventListener('submit',async e=>{e.preventDefault();e.stopImmediatePropagation();let input=el('#chatInput'),body=input.value.trim();if(!body||!room)return;input.value='';let r=await db.from('messages').insert({room_id:room.id,user_id:user.id,body});if(r.error)alert(r.error.message)},{capture:true});
document.addEventListener('click',e=>{const b=e.target.closest('.room-link,[data-join],[data-card-room]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const name=b.dataset.room||b.dataset.join||b.dataset.cardRoom||'The Lobby';const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');loadRoom(slug);try{showView('chat')}catch{}},true);
async function eventTick(){if(!room)return;const r=await db.rpc('maybe_spawn_room_event',{p_room:room.id});if(r.error){showLiveNotice('Harbour event could not load: '+r.error.message);return}if(r.data)showEvent(r.data)}
function showEvent(e){harbourEvents?.show(e)}
db.auth.getSession().then(({data})=>data.session?start(data.session.user):showGate());db.auth.onAuthStateChange((ev,s)=>{if(s?.user&&!user&&!authInProgress)start(s.user);if(!s){user=null;profile=null;currentProfile=null;showGate('Signed out. Sign in to return.')}});window.addEventListener('beforeunload',()=>{if(chat)db.removeChannel(chat);if(presence)db.removeChannel(presence);if(eventChannel)db.removeChannel(eventChannel);harbourEvents?.clear()});
})();