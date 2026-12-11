const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const state={view:'lounge',room:'The Lobby',xp:Number(localStorage.getItem('chatr-xp')||2450),coins:Number(localStorage.getItem('chatr-coins')||1250),completed:JSON.parse(localStorage.getItem('chatr-quests')||'[]'),claimed:localStorage.getItem('chatr-daily')===new Date().toDateString(),owned:JSON.parse(localStorage.getItem('chatr-owned')||'[]')};
const quests=[{id:'visit',title:'Explore a new room',detail:'Visit any room in the Chatr universe',xp:100,coin:35},{id:'message',title:'Send a little hello',detail:'Send your first message today',xp:75,coin:25},{id:'effect',title:'Spread some sparkle',detail:'Use a fun screen effect on someone',xp:100,coin:35},{id:'react',title:'Leave a little love',detail:'React to a community message',xp:50,coin:15},{id:'hang',title:'Stay for a while',detail:'Spend 15 active minutes in a room',xp:150,coin:50}];
const products=[{id:'aurora',cat:'name',name:'Aurora name',desc:'A soft shifting sky of colour.',price:350,art:'🌈'},{id:'stardust',cat:'name',name:'Stardust glow',desc:'A subtle cosmic shimmer.',price:500,art:'✨'},{id:'neon',cat:'name',name:'Neon pulse',desc:'A bright retro neon outline.',price:650,art:'💜'},{id:'snow',cat:'effects',name:'Snowfall effect',desc:'Bring a little winter magic.',price:300,art:'❄️'},{id:'hearts',cat:'effects',name:'Heart storm',desc:'A screen full of warm fuzzies.',price:400,art:'💗'},{id:'fireworks',cat:'effects',name:'Pocket fireworks',desc:'A celebration on demand.',price:550,art:'🎆'},{id:'retro',cat:'emotes',name:'Retro pack vol. 1',desc:'Classic pixel-perfect reactions.',price:250,art:'👾'},{id:'cosmic',cat:'emotes',name:'Cosmic critters',desc:'Tiny friends from far away.',price:450,art:'🪐'},{id:'frame',cat:'profile',name:'Starlight frame',desc:'A little extra shine for your avatar.',price:700,art:'🌟'},{id:'nebula',cat:'profile',name:'Nebula cover',desc:'A dreamy profile backdrop.',price:900,art:'🌌'},{id:'pet',cat:'profile',name:'Pocket moon bunny',desc:'A tiny companion for your profile.',price:800,art:'🐇'},{id:'sparkle',cat:'effects',name:'Sparkle trail',desc:'Leave a shimmer wherever you go.',price:475,art:'💫'}];
function persist(){localStorage.setItem('chatr-xp',state.xp);localStorage.setItem('chatr-coins',state.coins);localStorage.setItem('chatr-quests',JSON.stringify(state.completed));localStorage.setItem('chatr-owned',JSON.stringify(state.owned))}
function level(){return Math.floor(state.xp/250)+3}function rank(l){return l>=100?'Immortal':l>=76?'Mythic':l>=51?'Legend':l>=31?'Superstar':l>=16?'Socialite':'Chatter'}
function toast(msg){const el=document.createElement('div');el.className='toast';el.textContent=msg;$('#toasts').append(el);setTimeout(()=>el.remove(),3200)}
function award(xp,coins=0,msg=''){state.xp+=xp;state.coins+=coins;persist();renderProgress();if(msg)toast(msg+' · +'+xp+' XP'+(coins?' · +'+coins+' ✧':''))}
function complete(id){if(state.completed.includes(id))return;const q=quests.find(x=>x.id===id);if(!q)return;state.completed.push(id);award(q.xp,q.coin,'Quest complete: '+q.title);renderQuests()}
function renderProgress(){const l=level(),floor=(l-3)*250,next=floor+250,pct=Math.min(100,(state.xp-floor)/250*100);$('#levelTitle').textContent='Level '+l+' · '+rank(l);$('#xpNumber').textContent=state.xp.toLocaleString();$('#nextXp').textContent=next.toLocaleString();$('#xpFill').style.width=pct+'%';$('#railLevel').textContent=l+' · '+rank(l);$('#railXp').textContent=state.xp.toLocaleString()+' XP';$('#railPercent').textContent=Math.round(pct)+'%';$('#railFill').style.width=pct+'%';$('#coinBalance').textContent=state.coins.toLocaleString();$('#railCoins').textContent=state.coins.toLocaleString();$('#profileLevel').textContent=l}
function questRow(q,compact=false){const done=state.completed.includes(q.id);return '<div class="'+(compact?'rail-quest':'quest-item')+(done?' completed':'')+'"><span class="'+(compact?'mini-check':'quest-check')+'">'+(done?'✓':'○')+'</span><span class="'+(compact?'':'quest-copy')+'"><b>'+q.title+'</b>'+(compact?'':'<small>'+q.detail+'</small>')+'</span><span class="'+(compact?'':'quest-reward')+'">+'+q.xp+' XP</span></div>'}
function renderQuests(){const daily=quests.slice(0,3);$('#questList').innerHTML=daily.map(q=>questRow(q)).join('');$('#allQuestList').innerHTML=quests.map(q=>questRow(q)).join('');$('#railQuests').innerHTML=daily.map(q=>questRow(q,true)).join('');const count=daily.filter(q=>state.completed.includes(q.id)).length;$('#questCounter').textContent=count+' / 3';$('#railQuestCount').textContent=count+'/3';$('#allQuestCounter').textContent=state.completed.length+' / '+quests.length+' complete'}
function showView(name){const map={lounge:'Discover',chat:state.room,game:'Your journey',shop:'The exchange',profile:'My profile',messages:'Messages',friends:'Friends',quests:'Your journey'};if(name==='quests')name='game';state.view=name;$$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+name));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));$('#crumb').textContent=map[name]||name;$('#sidebar').classList.remove('open');if(name==='shop')renderShop('all');window.scrollTo(0,0)}
function joinRoom(room){state.room=room;$('#chatRoomTitle').textContent=room;$('#chatInput').placeholder='Message #'+room.replaceAll(' ','-')+'… (try /help)';$('#roomOnline').textContent=room==='The Lobby'?'248':room==='Retro Arcade'?'18':'42';$$('.room-link').forEach(b=>b.classList.toggle('selected',b.dataset.room===room));showView('chat');complete('visit')}
function sendMessage(text){const box=$('#messages'),msg=document.createElement('div');msg.className='message';msg.innerHTML='<span class="msg-avatar avatar-dave">D</span><div class="msg-body"><div class="msg-meta"><b>Dave</b><span class="role-tag admin">OWNER</span><time>'+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</time></div><p></p></div>';msg.querySelector('p').textContent=text;box.append(msg);box.scrollTop=box.scrollHeight;complete('message')}
const effects={snowball:{emoji:'❄️',title:'SNOWBALL FIGHT!',sub:'A frosty surprise is headed your way…',particles:['❄️','⛄','🌨️']},hug:{emoji:'🫂',title:'SENDING A BIG HUG',sub:'You deserve a little warmth.',particles:['💗','🫂','✨']},love:{emoji:'💖',title:'LOVE IS IN THE AIR',sub:'A little love from the Chatr universe.',particles:['💖','💕','💗','💞']},slap:{emoji:'💥',title:'POW!',sub:'Cartoon chaos. No feelings harmed.',particles:['💥','⭐','💫']},fireworks:{emoji:'🎆',title:'LET’S CELEBRATE!',sub:'The sky is yours tonight.',particles:['🎆','✨','🎇','⭐']},matrix:{emoji:'💚',title:'ENTER THE MATRIX',sub:'Follow the digital rabbit hole.',particles:['0','1','✧','▣']},ghost:{emoji:'👻',title:'BOO!',sub:'A friendly ghost dropped by.',particles:['👻','🌙','🕸️']},confetti:{emoji:'🎉',title:'SURPRISE PARTY!',sub:'You make this place brighter.',particles:['🎉','🎊','✨','🎈']},dragon:{emoji:'🐉',title:'DRAGON ARRIVAL',sub:'A legendary visitor has landed.',particles:['🐉','🔥','✨']},party:{emoji:'🪩',title:'PARTY TIME!',sub:'Everybody to the dance floor.',particles:['🪩','🎶','💃','🕺']},sparkle:{emoji:'✨',title:'PURE MAGIC',sub:'A little sparkle goes a long way.',particles:['✨','🌟','💫']}};
function triggerEffect(type,target='the room'){const e=effects[type];if(!e)return;const layer=$('#effectLayer'),wrap=document.createElement('div');wrap.className='effect-message';const heading=document.createElement('strong');heading.textContent=e.emoji+' '+e.title;const caption=document.createElement('small');caption.textContent=target+' · '+e.sub;const copy=document.createElement('div');copy.append(heading,caption);wrap.append(copy);layer.append(wrap);for(let i=0;i<34;i++){const p=document.createElement('span');p.className='effect-particle';p.textContent=e.particles[Math.floor(Math.random()*e.particles.length)];p.style.left=Math.random()*100+'%';p.style.animationDelay=Math.random()*.9+'s';p.style.setProperty('--drift',(Math.random()*220-110)+'px');p.style.fontSize=(18+Math.random()*23)+'px';wrap.append(p)}setTimeout(()=>wrap.remove(),4100);complete('effect')}
function command(text){const parts=text.trim().split(/\s+/),cmd=parts[0].toLowerCase().slice(1),target=parts.slice(1).join(' ')||'the room';if(cmd==='help'){toast('Commands: /snowball /hug /love /slap /fireworks /matrix /ghost /confetti /dragon /party /me /room');return}if(effects[cmd]){triggerEffect(cmd,target);sendMessage('✨ Dave used /'+cmd+' on '+target);return}if(cmd==='me'){sendMessage('* Dave '+parts.slice(1).join(' '));return}if(cmd==='room'){if(parts.length>1)joinRoom(parts.slice(1).join(' '));return}if(cmd==='shrug'){sendMessage('¯\\_(ツ)_/¯');return}toast('Unknown command. Try /help')}
function renderShop(cat){$('#shopGrid').innerHTML=products.filter(p=>cat==='all'||p.cat===cat).map(p=>{const owned=state.owned.includes(p.id);return '<article class="shop-item"><div class="shop-art">'+p.art+'</div><div class="shop-item-copy"><b>'+p.name+'</b><p>'+p.desc+'</p><div class="shop-item-foot"><span class="shop-price">◈ '+p.price+'</span><button class="buy-button" data-buy="'+p.id+'" '+(owned?'disabled':'')+'>'+(owned?'Owned':'Unlock')+'</button></div></div></article>'}).join('')}
function openModal(html){$('#modalContent').innerHTML=html;$('#modalBackdrop').classList.add('open')}function closeModal(){$('#modalBackdrop').classList.remove('open')}
function bind(){$$('.nav-item').forEach(b=>b.onclick=()=>showView(b.dataset.view));$$('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));$$('.room-link').forEach(b=>b.onclick=()=>joinRoom(b.dataset.room));$$('[data-join]').forEach(b=>b.onclick=()=>joinRoom(b.dataset.join));$$('[data-card-room]').forEach(b=>b.onclick=()=>joinRoom(b.dataset.cardRoom));$('#allRooms').onclick=()=>joinRoom('The Lobby');$('#quickJoin').onclick=()=>joinRoom('The Lobby');$('#mobileMenu').onclick=()=>$('#sidebar').classList.toggle('open');$('#chatForm').onsubmit=e=>{e.preventDefault();const input=$('#chatInput'),text=input.value.trim();if(!text)return;if(text.startsWith('/'))command(text);else sendMessage(text);input.value=''};$('#emojiButton').onclick=()=>openModal('<div class="eyebrow">A LITTLE EXPRESSION</div><h2>Pick your mood.</h2><p>Drop an emote into the room.</p><div class="modal-emoji-grid">'+['😀','😂','🥹','😍','😎','🤗','✨','💜','💖','🔥','👾','🪩','🌈','❄️','🐉','👻','🎉','🌙'].map(e=>'<button data-emoji="'+e+'">'+e+'</button>').join('')+'</div>');$('#giftButton').onclick=()=>openModal('<div class="eyebrow">A LITTLE SOMETHING</div><h2>Send a gift ✧</h2><p>Member gifting will be available when accounts and the trusted economy service are connected.</p><button class="button button-primary" id="giftOkay">Sounds good</button>');$('#voiceButton').onclick=()=>toast('Voice rooms need a Chatr signalling service to be connected.');$('#claimDaily').onclick=()=>{if(state.claimed){toast('You have already claimed today’s check-in.');return}state.claimed=true;localStorage.setItem('chatr-daily',new Date().toDateString());award(50,25,'Daily check-in claimed');$('#claimDaily').textContent='✓ Reward claimed';$('#claimDaily').disabled=true};$('#editBio').onclick=()=>openModal('<div class="eyebrow">YOUR SPACE, YOUR STORY</div><h2>Edit your bio</h2><textarea id="bioInput">Building a little corner of the internet where everyone belongs. ✦</textarea><button class="button button-primary" id="saveBio">Save profile</button>');$('#addRoom').onclick=()=>openModal('<div class="eyebrow">GATHER YOUR PEOPLE</div><h2>Create a room</h2><p>Give your new hangout a name.</p><input id="roomName" placeholder="e.g. Cosmic Café" maxlength="24"><button class="button button-primary" id="createRoom">Create room</button>');$('#openProfile').onclick=$('#topProfile').onclick=()=>showView('profile');$('#modalClose').onclick=closeModal;$('#modalBackdrop').onclick=e=>{if(e.target.id==='modalBackdrop')closeModal()};$('#shopTabs').onclick=e=>{const b=e.target.closest('button[data-category]');if(!b)return;$$('#shopTabs button').forEach(x=>x.classList.toggle('active',x===b));renderShop(b.dataset.category)};$('#shopGrid').onclick=e=>{const b=e.target.closest('[data-buy]');if(!b)return;const p=products.find(x=>x.id===b.dataset.buy);if(state.owned.includes(p.id))return;if(state.coins<p.price){toast('Not enough stardust yet. Complete a few quests!');return}state.coins-=p.price;state.owned.push(p.id);persist();renderShop($('#shopTabs button.active').dataset.category);renderProgress();toast('Unlocked '+p.name+'! ✨')};$('#modalContent').onclick=e=>{const em=e.target.closest('[data-emoji]');if(em){sendMessage(em.dataset.emoji);closeModal()}if(e.target.id==='giftOkay')closeModal();if(e.target.id==='saveBio'){const t=$('#bioInput').value;$('.profile-bio').textContent=t;closeModal();toast('Profile updated locally.')}if(e.target.id==='createRoom'){const name=$('#roomName').value.trim();if(!name)return;const b=document.createElement('button');b.className='room-link';b.dataset.room=name;const hash=document.createElement('span');hash.className='room-hash';hash.textContent='#';b.append(hash,document.createTextNode(' '+name));b.onclick=()=>joinRoom(name);$('#roomList').append(b);closeModal();joinRoom(name);toast('Room created in this preview.')}};$('#soundToggle').onclick=()=>toast('Sound effects are not enabled in this preview.');$('#themeToggle').onclick=()=>toast('More themes are coming soon.');$('#messages').onclick=e=>{const b=e.target.closest('.reaction');if(b){const n=b.querySelector('span');n.textContent=Number(n.textContent)+1;complete('react')}if(e.target.closest('.add-reaction')){sendMessage('💜');complete('react')}}}
function init(){bind();renderProgress();renderQuests();renderShop('all');if(state.claimed){$('#claimDaily').textContent='✓ Reward claimed';$('#claimDaily').disabled=true}if(!localStorage.getItem('chatr-welcome')){localStorage.setItem('chatr-welcome','1');setTimeout(()=>toast('Welcome to Chatr, Dave. Your universe awaits. ✦'),600)}}init();
/* Accounts are device-local until a trusted identity backend is configured. */
const CHATR_PROFILES_KEY='chatr-local-profiles-v1';
const CHATR_SESSION_KEY='chatr-local-session-v1';
let currentProfile=null,jitsiApi=null,jitsiScriptPromise=null,callRoom='';
function safeProfiles(){try{return JSON.parse(localStorage.getItem(CHATR_PROFILES_KEY)||'{}')}catch{return {}}}
function saveProfiles(v){localStorage.setItem(CHATR_PROFILES_KEY,JSON.stringify(v))}
function cleanUsername(v){return String(v||'').trim().replace(/[^a-zA-Z0-9_-]/g,'').slice(0,20)}
function setText(selector,value){const el=$(selector);if(el)el.textContent=value}
function updateIdentity(){
 if(!currentProfile)return;
 const name=currentProfile.username,initial=name.charAt(0).toUpperCase();
 const mini=$('#openProfile');if(mini){mini.querySelector('.profile-mini-copy b').textContent=name;mini.querySelector('.avatar').textContent=initial;mini.querySelector('.profile-mini-copy small').innerHTML='<i class="online-dot"></i> Online'}
 const top=$('#topProfile');if(top)top.textContent=initial;
 const welcome=$('.welcome-row h1');if(welcome)welcome.innerHTML='Good to see you, <span></span>';
 if(welcome)welcome.querySelector('span').textContent=name+'.';
 const profileTitle=$('.profile-name-row h1');if(profileTitle)profileTitle.textContent=name;
 const large=$('.profile-large');if(large)large.textContent=initial;
 const profileBio=$('.profile-bio');if(profileBio)profileBio.textContent=currentProfile.bio||'Finding good conversations and friendly people.';
 const about=$('.about-text');if(about)about.textContent=currentProfile.bio||'Finding good conversations and friendly people.';
 const authorTags=$$('.role-tag.admin');authorTags.forEach(el=>el.remove());
 const daveMsgs=$$('#messages .message .msg-meta b');daveMsgs.forEach(el=>{if(el.textContent==='Dave')el.textContent=name});
 const day=$('#messages .day-divider');if(day)day.querySelector('span').textContent='ROOM CHAT · '+new Date().toLocaleDateString();
}
function showAuth(){
 const gate=$('#authGate');if(gate)gate.style.display='grid';
 const shell=$('.app-shell');if(shell)shell.style.display='none';
}
function showApp(){
 const gate=$('#authGate');if(gate)gate.style.display='none';
 const shell=$('.app-shell');if(shell)shell.style.display='';
 updateIdentity();
}
function renderAuthGate(){
 if(!$('#authGate')){
  const gate=document.createElement('div');gate.id='authGate';gate.className='auth-gate';
  gate.innerHTML='<div class="auth-card"><div class="auth-brand">chatr<span>.</span></div><h1>Find your people.</h1><p>Choose a username to enter the Chatr community. Your profile is saved on this browser for this preview.</p><form id="registerForm"><label for="registerUsername">Your username</label><input id="registerUsername" name="username" minlength="3" maxlength="20" pattern="[A-Za-z0-9_-]+" autocomplete="username" placeholder="e.g. stardust" required><button class="button button-primary" type="submit">Create profile & enter</button></form><div class="auth-note">Already registered on this browser? Enter the same username to continue. No password or secure account recovery is available in this preview.</div><div class="auth-note">Made by <strong>Dave-VR</strong></div></div>';
  document.body.append(gate);
  $('#registerForm').addEventListener('submit',e=>{
   e.preventDefault();const username=cleanUsername($('#registerUsername').value);
   if(username.length<3){toast('Use at least 3 letters or numbers.');return}
   const profiles=safeProfiles(),key=username.toLowerCase();
   currentProfile=profiles[key]||{username,bio:'',createdAt:new Date().toISOString()};
   currentProfile.username=username;profiles[key]=currentProfile;saveProfiles(profiles);
   localStorage.setItem(CHATR_SESSION_KEY,key);showApp();toast('Welcome to Chatr, '+username+'!');
  });
 }
}
function setupAccountControls(){
 renderAuthGate();
 const session=localStorage.getItem(CHATR_SESSION_KEY),profiles=safeProfiles();
 if(session&&profiles[session]){currentProfile=profiles[session];showApp()}else{localStorage.removeItem(CHATR_SESSION_KEY);showAuth()}
 const actions=$('.top-actions');
 if(actions&&!$('#logoutButton')){
  const b=document.createElement('button');b.id='logoutButton';b.className='logout-button';b.type='button';b.textContent='Log out';
  b.addEventListener('click',()=>{leaveVoiceCall();localStorage.removeItem(CHATR_SESSION_KEY);currentProfile=null;showAuth();$('#registerUsername').value='';});
  actions.append(b);
 }
 const bioSave=$('#modalContent');
 if(bioSave)bioSave.addEventListener('click',e=>{
  if(e.target.id==='saveBio'&&currentProfile){currentProfile.bio=$('#bioInput').value;const p=safeProfiles();p[currentProfile.username.toLowerCase()]=currentProfile;saveProfiles(p);updateIdentity()}
 });
}
function loadJitsiApi(){
 if(window.JitsiMeetExternalAPI)return Promise.resolve();
 if(jitsiScriptPromise)return jitsiScriptPromise;
 jitsiScriptPromise=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='https://meet.jit.si/external_api.js';s.async=true;
  s.onload=()=>resolve();s.onerror=()=>reject(new Error('Could not load the group-call service.'));
  document.head.append(s);
 });
 return jitsiScriptPromise;
}
function ensureVoicePanel(){
 let panel=$('#voicePanel');if(panel)return panel;
 panel=document.createElement('section');panel.id='voicePanel';panel.className='voice-panel';
 panel.innerHTML='<div class="voice-head"><strong>Room voice & video</strong><button type="button" id="closeVoicePanel" class="logout-button">Close</button></div><div class="voice-status" id="voiceStatus">Join this room’s shared call. Your microphone and camera start off.</div><div class="voice-controls"><button type="button" id="joinVoice" class="primary">Join room call</button><button type="button" id="toggleMic" disabled>Unmute microphone</button><button type="button" id="toggleCam" disabled>Enable camera</button><button type="button" id="leaveVoice" disabled>Leave call</button></div><div id="jitsiContainer"></div>';
 const messages=$('#messages');messages.parentNode.insertBefore(panel,messages.nextSibling);
 panel.querySelector('#closeVoicePanel').onclick=()=>panel.classList.remove('open');
 panel.querySelector('#joinVoice').onclick=joinVoiceCall;
 panel.querySelector('#toggleMic').onclick=()=>{if(jitsiApi)jitsiApi.executeCommand('toggleAudio')};
 panel.querySelector('#toggleCam').onclick=()=>{if(jitsiApi)jitsiApi.executeCommand('toggleVideo')};
 panel.querySelector('#leaveVoice').onclick=leaveVoiceCall;
 return panel;
}
function voiceStatus(s){setText('#voiceStatus',s)}
async function joinVoiceCall(){
 if(!currentProfile){toast('Register or log in first.');return}
 const panel=ensureVoicePanel();const join=$('#joinVoice');join.disabled=true;join.textContent='Connecting…';
 try{
  await loadJitsiApi();
  if(jitsiApi)leaveVoiceCall();
  const slug=state.room.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'lobby';
  callRoom='chatr-public-'+slug;
  $('#jitsiContainer').innerHTML='';
  const options={roomName:callRoom,parentNode:$('#jitsiContainer'),width:'100%',height:440, userInfo:{displayName:currentProfile.username}, configOverwrite:{prejoinConfig:{enabled:false},startWithAudioMuted:true,startWithVideoMuted:true,disableDeepLinking:true,enableWelcomePage:false},interfaceConfigOverwrite:{TOOLBAR_BUTTONS:['microphone','camera','chat','participants-pane','tileview','hangup'],SHOW_JITSI_WATERMARK:false,SHOW_WATERMARK_FOR_GUESTS:false,DEFAULT_REMOTE_DISPLAY_NAME:'Chatr member'}};
  jitsiApi=new window.JitsiMeetExternalAPI('meet.jit.si',options);
  jitsiApi.addListener('videoConferenceJoined',()=>{voiceStatus('Connected to '+state.room+'. Mic and camera are muted until you turn them on.');$('#toggleMic').disabled=false;$('#toggleCam').disabled=false;$('#leaveVoice').disabled=false;join.disabled=true;join.textContent='Connected'});
  jitsiApi.addListener('participantJoined',()=>voiceStatus('Connected to '+state.room+'. More people are in the room call.'));
  jitsiApi.addListener('participantLeft',()=>voiceStatus('A participant left the room call.'));
  jitsiApi.addListener('audioMuteStatusChanged',e=>setText('#toggleMic',e.muted?'Unmute microphone':'Mute microphone'));
  jitsiApi.addListener('videoMuteStatusChanged',e=>setText('#toggleCam',e.muted?'Enable camera':'Turn camera off'));
  jitsiApi.addListener('videoConferenceLeft',()=>{jitsiApi=null;voiceStatus('You left the room call.');$('#toggleMic').disabled=true;$('#toggleCam').disabled=true;$('#leaveVoice').disabled=true;join.disabled=false;join.textContent='Join room call'});
  jitsiApi.addListener('readyToClose',()=>{jitsiApi=null;voiceStatus('The call has ended.');join.disabled=false;join.textContent='Join room call'});
  voiceStatus('Opening the shared '+state.room+' call… allow microphone/camera access only when you choose to enable them.');
 }catch(err){voiceStatus(err.message||'Unable to connect to the call service.');join.disabled=false;join.textContent='Try again';toast('Voice/video could not connect.')}
}
function leaveVoiceCall(){
 if(jitsiApi){const api=jitsiApi;jitsiApi=null;try{api.executeCommand('hangup');api.dispose()}catch{}}
 const join=$('#joinVoice');if(join){join.disabled=false;join.textContent='Join room call'}
 ['#toggleMic','#toggleCam','#leaveVoice'].forEach(s=>{if($(s))$(s).disabled=true});
 if($('#jitsiContainer'))$('#jitsiContainer').innerHTML='';
 if($('#voiceStatus'))voiceStatus('You are not in a call. Join to talk with people in this room.');
}
function setupChatrEnhancements(){
 setupAccountControls();
 const voiceBtn=$('#voiceButton');if(voiceBtn)voiceBtn.onclick=()=>{const p=ensureVoicePanel();p.classList.toggle('open');if(p.classList.contains('open'))p.scrollIntoView({behavior:'smooth',block:'nearest'})};
 const oldSend=sendMessage;
 sendMessage=function(text){const before=$('#messages').children.length;oldSend(text);const rows=$$('#messages .message');const last=rows[rows.length-1];if(last){const b=last.querySelector('.msg-meta b');if(b)b.textContent=currentProfile?.username||'Guest';const tag=last.querySelector('.role-tag');if(tag)tag.remove()}};
 const addRoomOld=$('#addRoom');if(addRoomOld)addRoomOld.title='Create a room';
 const logout=$('#logoutButton');if(logout)logout.setAttribute('aria-label','Log out of Chatr');
}
setupChatrEnhancements();

/* Keep game progress separate for each local username on this device. */
const _persistChatr=persist;
persist=function(){
 if(!currentProfile){_persistChatr();return}
 const key=currentProfile.username.toLowerCase();
 localStorage.setItem('chatr-user-data:'+key,JSON.stringify({xp:state.xp,coins:state.coins,completed:state.completed,owned:state.owned,claimed:state.claimed}));
};
function loadUserProgress(){
 if(!currentProfile)return;
 const key=currentProfile.username.toLowerCase();let data=null;
 try{data=JSON.parse(localStorage.getItem('chatr-user-data:'+key)||'null')}catch{}
 state.xp=data?.xp??0;state.coins=data?.coins??0;state.completed=data?.completed||[];state.owned=data?.owned||[];state.claimed=!!data?.claimed;
 renderProgress();renderQuests();renderShop('all');
 const daily=$('#claimDaily');if(daily){daily.disabled=state.claimed;daily.textContent=state.claimed?'✓ Reward claimed':"Claim today's reward · +50 XP"}
}
const _showAppChatr=showApp;
showApp=function(){loadUserProgress();_showAppChatr()};
const _updateIdentityChatr=updateIdentity;
updateIdentity=function(){
 _updateIdentityChatr();
 if(!currentProfile)return;
 const name=currentProfile.username;
 $$('.member b').forEach(el=>{if(el.textContent==='Dave'||el.textContent==='Dave-VR')el.textContent=name});
 $$('.profile-columns .panel-heading h2').forEach(el=>{if(el.textContent==='About Dave')el.textContent='About '+name});
 const memberGroup=$$('.member-group').find(el=>el.textContent.trim()==='YOU');
 if(memberGroup){const you=memberGroup.nextElementSibling;if(you?.classList.contains('member')){const small=you.querySelector('small');if(small)small.textContent='Online now'}}
};
updateIdentity();
$('#claimDaily').onclick=()=>{
 if(state.claimed){toast('You have already claimed today’s check-in.');return}
 state.claimed=true;award(50,25,'Daily check-in claimed');
 $('#claimDaily').textContent='✓ Reward claimed';$('#claimDaily').disabled=true;
};
if(currentProfile){loadUserProgress();updateIdentity()}

/* Finish the controls that previously only displayed placeholder toasts. */
let chSoundEnabled=false,activeRoomSeconds=0;
const _joinRoomChatr=joinRoom;
joinRoom=function(room){if(jitsiApi&&room!==state.room)leaveVoiceCall();_joinRoomChatr(room)};
const voiceClose=$('#closeVoicePanel');
if(voiceClose)voiceClose.onclick=()=>{leaveVoiceCall();$('#voicePanel').classList.remove('open')};
$('#themeToggle').onclick=()=>{
 document.body.classList.toggle('soft-dark');
 const dark=document.body.classList.contains('soft-dark');
 localStorage.setItem('chatr-theme',dark?'soft-dark':'soft-light');
 toast(dark?'Soft dark theme enabled.':'Soft light theme enabled.');
};
if(localStorage.getItem('chatr-theme')==='soft-dark')document.body.classList.add('soft-dark');
$('#soundToggle').onclick=()=>{
 chSoundEnabled=!chSoundEnabled;$('#soundToggle').setAttribute('aria-pressed',String(chSoundEnabled));
 $('#soundToggle').textContent=chSoundEnabled?'♫':'♪';toast(chSoundEnabled?'Interface sounds enabled.':'Interface sounds muted.');
};
function playChatrTone(){
 if(!chSoundEnabled)return;
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=660;g.gain.setValueAtTime(.025,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.09);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.1);o.onended=()=>c.close()}catch{}
}
const _awardChatr=award;
award=function(xp,coins=0,msg=''){_awardChatr(xp,coins,msg);playChatrTone()};
const notif=$('.notification');
if(notif)notif.onclick=()=>openModal('<div class="eyebrow">YOUR INBOX</div><h2>You are all caught up.</h2><p>New friend requests, mentions and room alerts will appear here when the shared community service is connected.</p><button class="button button-primary" id="closeNotices">Got it</button>');
const roomInfo=$('.chat-title-actions button[title="Room info"]');
if(roomInfo)roomInfo.onclick=()=>openModal('<div class="eyebrow">ROOM DETAILS</div><h2>'+state.room.replace(/[<>]/g,'')+'</h2><p>This is a public Chatr preview room. Anyone who knows its name can enter the shared Jitsi call. Do not share private information in this room.</p><p><strong>Voice/video:</strong> optional; microphone and camera start muted.</p><button class="button button-primary" id="closeNotices">Close</button>');
const cover=$('.cover-edit');
if(cover)cover.onclick=()=>{
 const styles=['linear-gradient(120deg,#e7e9f4,#dce9ee)','linear-gradient(120deg,#e8f0e8,#dce8e1)','linear-gradient(120deg,#f2e9ed,#e8e4f2)','linear-gradient(120deg,#e9edf5,#e6e8ef)'];
 const i=Number(localStorage.getItem('chatr-cover-index')||0)%styles.length;
 $('.profile-cover').style.background=styles[i];localStorage.setItem('chatr-cover-index',String(i+1));toast('Profile cover updated.');
};
const settings=$('.more-button');
if(settings)settings.onclick=()=>openModal('<div class="eyebrow">CHATR SETTINGS</div><h2>Your preferences</h2><p>Use the top-bar controls to switch between soft light and soft dark themes and to toggle interface sounds. Camera and microphone remain off until you enable them inside a room call.</p><button class="button button-primary" id="closeNotices">Done</button>');
$('#modalContent').addEventListener('click',e=>{if(e.target.id==='closeNotices')closeModal()});
setInterval(()=>{
 if(!currentProfile||document.visibilityState!=='visible'||state.view!=='chat')return;
 activeRoomSeconds++;
 if(activeRoomSeconds%60===0){
  const key='chatr-active-minutes:'+currentProfile.username.toLowerCase();
  const mins=Number(localStorage.getItem(key)||0)+1;localStorage.setItem(key,String(mins));
  if(mins>=15)complete('hang');
 }
},1000);
const _ensureVoicePanelChatr=ensureVoicePanel;
ensureVoicePanel=function(){const p=_ensureVoicePanelChatr();p.querySelector('#closeVoicePanel').onclick=()=>{leaveVoiceCall();p.classList.remove('open')};return p};

/* Give users a clear response if the public meeting service holds the room for a host. */
let chatrCallJoined=false;
const _joinVoiceCallChatr=joinVoiceCall;
joinVoiceCall=async function(){
 chatrCallJoined=false;
 await _joinVoiceCallChatr();
 if(jitsiApi){
  const activeApi=jitsiApi;
  setTimeout(()=>{
   if(jitsiApi===activeApi&&!chatrCallJoined){
    voiceStatus('Waiting for the meeting host. On meet.jit.si, the first person creating a room may need to sign in; later participants can join as guests.');
    const b=$('#joinVoice');if(b){b.disabled=false;b.textContent='Retry / join room call'}
   }
  },20000);
 }
};

const _voiceStatusChatr=voiceStatus;
voiceStatus=function(message){_voiceStatusChatr(message);if(String(message).startsWith('Connected to '))chatrCallJoined=true;if(String(message).startsWith('You left')||String(message).startsWith('The call has ended'))chatrCallJoined=false};
const _ensureVoicePanelInfo=ensureVoicePanel;
ensureVoicePanel=function(){const p=_ensureVoicePanelInfo();const status=p.querySelector('#voiceStatus');if(status)status.textContent='Join this room’s shared call. Your microphone and camera start off. The first person creating a new public meeting may be asked to sign in to Jitsi; later guests can join.';return p};

const _updateIdentityNoFakeRole=updateIdentity;
updateIdentity=function(){
 _updateIdentityNoFakeRole();
 if(!currentProfile)return;
 const name=currentProfile.username,initial=name.charAt(0).toUpperCase();
 const youGroup=$$('.member-group').find(el=>el.textContent.trim()==='YOU');
 const you=youGroup?.nextElementSibling;
 if(you?.classList.contains('member')){
  const avatar=you.querySelector('.member-avatar');if(avatar)avatar.firstChild.textContent=initial;
  you.querySelector('.member-crown')?.remove();
 }
 const rank=$('.your-rank span:last-child');if(rank)rank.textContent='Keep going, '+name+' ✦';
};
updateIdentity();

const _ensureVoicePanelHost=ensureVoicePanel;
ensureVoicePanel=function(){
 const p=_ensureVoicePanelHost();
 if(!p.querySelector('#openJitsiHost')){
  const b=document.createElement('button');b.id='openJitsiHost';b.type='button';b.textContent='Start room on Jitsi (host)';
  b.onclick=()=>{
   const slug=state.room.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'lobby';
   const room='chatr-public-'+slug;
   window.open('https://meet.jit.si/'+room,'_blank','noopener,noreferrer');
   voiceStatus('Jitsi opened in a new tab. The first host must sign in and start the room there. Return here and choose Join room call; other Chatr members can then join as guests.');
  };
  p.querySelector('.voice-controls').prepend(b);
 }
 return p;
};


/* Chatr Harbour update: classic chat styling, companion, friends and navy progression. */
(function(){
 const styleNav=document.querySelector('.side-nav');
 if(styleNav&&!document.querySelector('[data-view="game"].nav-item')){
  const entries=[['game','⚓','Harbour & quests'],['shop','🛍','Captain’s shop']];
  entries.forEach(([view,icon,label])=>{const b=document.createElement('button');b.className='nav-item';b.dataset.view=view;b.innerHTML='<span>'+icon+'</span> '+label;styleNav.append(b);b.addEventListener('click',()=>showView(view))});
 }
 const friendView=$('#view-friends');
 if(friendView){
  friendView.innerHTML='<div class="page-heading"><div class="eyebrow">YOUR CREW</div><h1>Friends & <span>shipmates.</span></h1><p>Add people you meet and keep your favourite chatters close.</p></div><section class="panel friend-tools"><div class="panel-heading"><div><div class="eyebrow">YOUR FRIEND LIST</div><h2>Shipmates</h2></div><span id="friendTotal" class="quest-counter">0 friends</span></div><div id="friendList" class="friend-list"></div><p class="friend-note">Friend requests and cross-device friends need the shared Chatr account service. This preview saves your list in this browser.</p></section>';
 }
 const game=$('#view-game');
 if(game&&!$('#petHarbour')){
  const pet=document.createElement('section');pet.id='petHarbour';pet.className='pet-harbour';
  pet.innerHTML='<div class="pet-scene"><div class="pet-sky">✦　☁　✧</div><div class="pet-boat">⛵</div><div class="pet-character" id="petCharacter">🐉</div><div class="pet-nameplate"><b id="petName">Bubbles</b><small id="petMood">Your loyal harbour dragon</small></div></div><div class="pet-details"><div class="eyebrow">YOUR POCKET CREW-MATE</div><h2>Meet your virtual pet</h2><p id="petSpeech">Ahoy! I saved you a seat on deck. What shall we do today?</p><div class="pet-bars"><label>Hunger <span id="petHungerText">75%</span><i><b id="petHungerBar" style="width:75%"></b></i></label><label>Energy <span id="petEnergyText">80%</span><i><b id="petEnergyBar" style="width:80%"></b></i></label><label>Happiness <span id="petHappyText">80%</span><i><b id="petHappyBar" style="width:80%"></b></i></label></div><div class="pet-actions"><button class="button button-primary" id="petFeed">🍎 Feed · 10 coins</button><button class="button button-outline" id="petPlay">🎾 Play</button><button class="button button-outline" id="petChat">💬 Chat</button></div><small class="pet-footnote">Your pet rests and gets hungry over time. Care rewards are local to this browser preview.</small></div>';
  const first=game.querySelector('.level-card');first?.after(pet);
 }
 const questsPanel=game?.querySelector('.all-quests');
 if(questsPanel&&!$('#navyRanks')){
  const ranks=document.createElement('section');ranks.id='navyRanks';ranks.className='panel navy-ranks';
  ranks.innerHTML='<div class="panel-heading"><div><div class="eyebrow">THE CHATR FLEET</div><h2>Naval rank insignia</h2></div><span class="trophy">⚓</span></div><p>Earn experience through active community play and rise through the fleet. Higher ranks unlock rare cosmetics in the Captain’s Shop.</p><div id="navyRankList" class="navy-rank-list"></div>';
  questsPanel.before(ranks);
 }
 const friendsKey=()=> 'chatr-friends:'+((currentProfile?.username||'guest').toLowerCase());
 function readFriends(){try{return JSON.parse(localStorage.getItem(friendsKey())||'[]')}catch{return []}}
 function writeFriends(a){localStorage.setItem(friendsKey(),JSON.stringify(a));renderFriends()}
 function renderFriends(){
  const host=$('#friendList');if(!host)return;const a=readFriends();$('#friendTotal').textContent=a.length+' friends';
  host.innerHTML=a.length?a.map((n,i)=>'<div class="friend-row"><span class="friend-avatar">'+n.slice(0,1).toUpperCase()+'</span><span><b>'+n.replace(/[<>&"]/g,'')+'</b><small>Shipmate · added locally</small></span><button data-remove-friend="'+i+'" class="buy-button">Remove</button></div>').join(''):'<div class="friend-empty">⚓ Your crew list is waiting. Add someone from the room member list.</div>';
 }
 function addFriend(name){name=String(name||'').trim();if(!name||name.toLowerCase()===(currentProfile?.username||'').toLowerCase())return;const a=readFriends();if(a.some(x=>x.toLowerCase()===name.toLowerCase())){toast(name+' is already in your crew.');return}a.push(name);writeFriends(a);toast(name+' added to your shipmates! ⚓')}
 document.addEventListener('click',e=>{
  const member=e.target.closest('.member');if(member){const n=member.querySelector('b')?.textContent;if(n&&n!==(currentProfile?.username||'')){openModal('<div class="eyebrow">CHATTER CARD</div><h2>'+n.replace(/[<>&"]/g,'')+'</h2><p>Invite this chatter into your Chatr crew?</p><button class="button button-primary" id="addThisFriend">＋ Add shipmate</button>');$('#addThisFriend').onclick=()=>{addFriend(n);closeModal()}}}
  const rm=e.target.closest('[data-remove-friend]');if(rm){const a=readFriends();a.splice(Number(rm.dataset.removeFriend),1);writeFriends(a)}
 });
 const oldRenderShop=renderShop;
 const rankLevels=[['Deckhand',3],['Able Seafarer',6],['Boatswain',10],['Petty Officer',15],['Chief Petty Officer',22],['Ensign',30],['Lieutenant',40],['Commander',55],['Captain',70],['Commodore',90],['Rear Admiral',115],['Vice Admiral',145],['Admiral',180],['Fleet Admiral',220]];
 function navy(l){let r=rankLevels[0][0];for(const [name,lv] of rankLevels)if(l>=lv)r=name;return r}
 rank=function(l){return navy(l)};
 const unlocks={aurora:3,stardust:6,neon:10,snow:3,hearts:6,fireworks:15,retro:3,cosmic:10,frame:15,nebula:22,pet:10,sparkle:6};
 renderShop=function(cat){
  const host=$('#shopGrid');if(!host)return;
  host.innerHTML=products.filter(p=>cat==='all'||p.cat===cat).map(p=>{
   const owned=state.owned.includes(p.id),need=unlocks[p.id]||3,locked=level()<need;
   return '<article class="shop-item"><div class="shop-art">'+p.art+'</div><div class="shop-item-copy"><b>'+p.name+'</b><p>'+p.desc+'</p><div class="shop-item-foot"><span class="shop-price">◈ '+p.price+'</span><button class="buy-button" data-buy="'+p.id+'" '+(owned||locked?'disabled':'')+'>'+(owned?'Owned':locked?'Rank '+need+' required':'Unlock')+'</button></div></div></article>'
  }).join('');
 };
 const baseProgress=renderProgress;
 renderProgress=function(){
  baseProgress();const l=level();const rankName=navy(l);
  const levelTitle=$('#levelTitle');if(levelTitle)levelTitle.textContent='Level '+l+' · '+rankName;
  const rail=$('#railLevel');if(rail)rail.textContent=l+' · '+rankName;
  const rankBox=$('#navyRankList');
  if(rankBox)rankBox.innerHTML=rankLevels.map(([n,lv])=>'<div class="navy-rank '+(l>=lv?'earned':'locked')+'"><span>'+(l>=lv?'⚓':'🔒')+'</span><b>'+n+'</b><small>Level '+lv+'</small></div>').join('');
  const nameplate=$('#levelTitle');if(nameplate)nameplate.title='Fleet rank: '+rankName;
  renderShop($('#shopTabs .active')?.dataset.category||'all');
 };
 let pet={hunger:75,energy:80,happy:80,last:Date.now(),name:'Bubbles'};
 try{pet={...pet,...JSON.parse(localStorage.getItem('chatr-pet:'+((currentProfile?.username||'guest').toLowerCase()))||'{}')}}catch{}
 const petKey=()=> 'chatr-pet:'+((currentProfile?.username||'guest').toLowerCase());
 function savePet(){pet.last=Date.now();localStorage.setItem(petKey(),JSON.stringify(pet))}
 function petRender(){
  const elapsed=Math.max(0,Math.floor((Date.now()-(pet.last||Date.now()))/60000));
  pet.hunger=Math.max(0,pet.hunger-elapsed*.7);pet.energy=Math.min(100,pet.energy+elapsed*.35);pet.happy=Math.max(0,pet.happy-elapsed*.25);pet.last=Date.now();
  ['Hunger','Energy','Happy'].forEach((k,i)=>{const v=Math.round([pet.hunger,pet.energy,pet.happy][i]);const id=['Hunger','Energy','Happy'][i];$('#pet'+id+'Text').textContent=v+'%';$('#pet'+id+'Bar').style.width=v+'%'});
  $('#petCharacter').textContent=pet.happy>65?'🐉':pet.happy>30?'🐲':'🥺';$('#petName').textContent=pet.name;
  $('#petMood').textContent=pet.hunger<20?'A bit peckish':pet.happy>75?'Happy little dragon':'Waiting for some attention';
  savePet();
 }
 function petSay(s){$('#petSpeech').textContent=s}
 $('#petFeed')?.addEventListener('click',()=>{if(state.coins<10){toast('You need 10 stardust to buy pet food.');return}state.coins-=10;pet.hunger=Math.min(100,pet.hunger+28);pet.happy=Math.min(100,pet.happy+5);savePet();petRender();award(5,0,'Your pet enjoyed a snack');});
 $('#petPlay')?.addEventListener('click',()=>{if(pet.energy<12){petSay('I need a little nap before another game!');return}pet.energy-=12;pet.happy=Math.min(100,pet.happy+18);savePet();petRender();award(10,8,'Playtime with Bubbles');petSay('That was brilliant! Race you around the deck again?')});
 const petLines=['Ahoy! I spotted a seagull stealing someone’s chips.','Do you think dragons can learn /dance?','I like it when you hang out here.','I found a shiny shell. It is definitely treasure.','What is your favourite room? Mine is wherever you are.','Captain’s log: today is a very good day.'];
 $('#petChat')?.addEventListener('click',()=>{const line=petLines[Math.floor(Math.random()*petLines.length)];petSay(line);award(2,0,'A little chat with Bubbles')});
 petRender();renderFriends();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)petRender()});
 setInterval(()=>{if(!document.hidden&&currentProfile){pet.hunger=Math.max(0,pet.hunger-.15);pet.energy=Math.min(100,pet.energy+.08);pet.happy=Math.max(0,pet.happy-.05);petRender()}},60000);
 // Rank milestones add a few durable achievements without replacing the existing quest engine.
 const achievementHost=$('.achievement-grid');
 if(achievementHost){
  const extra=[['⚓','Deckhand','Reach level 3',level()>=3],['🐉','Pet parent','Care for your companion',pet.hunger>0],['🧭','Sea legs','Reach level 10',level()>=10],['🏅','Fleet captain','Reach level 70',level()>=70]];
  extra.forEach(([ico,n,d,ok])=>{const el=document.createElement('div');el.className='achievement '+(ok?'unlocked':'locked');el.innerHTML='<span>'+ico+'</span><b>'+n+'</b><small>'+d+'</small>';achievementHost.append(el)});
 }
 // Repaint progression after the account's saved local data has loaded.
 setTimeout(()=>{petRender();renderProgress();renderFriends()},0);
})();

/* Chatr Fleet & Logbook feature pack — original implementation inspired by classic social chat. */
(function(){
 const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const user=()=>((currentProfile?.username)||'guest').toLowerCase();
 const store=(k,d)=>{try{return JSON.parse(localStorage.getItem('chatr-'+k+':'+user())||JSON.stringify(d))}catch{return d}};
 const save=(k,v)=>localStorage.setItem('chatr-'+k+':'+user(),JSON.stringify(v));
 const nav=$('.side-nav');
 const links=[['crew','♧','Crew list'],['logbook','▤','Logbook'],['shipmail','✉','ShipMail'],['portholes','◉','Portholes'],['bridge','⚓','The Bridge']];
 links.forEach(([v,ic,label])=>{if(!nav||nav.querySelector('[data-view="'+v+'"]'))return;const b=document.createElement('button');b.className='nav-item';b.dataset.view=v;b.innerHTML='<span>'+ic+'</span> '+label;nav.append(b);b.addEventListener('click',()=>showView(v))});
 const main=$('.main-area');
 const addView=(id,html)=>{if($('#view-'+id))return;const s=document.createElement('section');s.className='view';s.id='view-'+id;s.innerHTML=html;main.append(s)};
 addView('crew','<div class="page-heading"><div class="eyebrow">THE SHIP’S COMPANY</div><h1>Your <span>crew.</span></h1><p>Keep your favourite people close, just like the old days.</p></div><section class="panel fleet-panel"><div class="panel-heading"><div><div class="eyebrow">YOUR FRIENDS</div><h2>Shipmates aboard</h2></div><span id="crewCount" class="quest-counter">0 aboard</span></div><div id="crewRoster" class="fleet-roster"></div><div class="fleet-add"><input id="crewAddName" maxlength="20" placeholder="Chatter username"><button class="button button-primary" id="crewAddBtn">＋ Add shipmate</button></div><small class="local-note">Local preview: friend lists are saved on this device. Shared requests need the Chatr backend.</small></section>');
 addView('logbook','<div class="page-heading"><div class="eyebrow">PERSONAL LOGBOOK</div><h1>Your <span>little corner.</span></h1><p>A profile, a status and a guestbook for messages from your crew.</p></div><section class="panel logbook-panel"><div class="logbook-cover"><span>⚓ CHATR LOGBOOK</span><b id="logbookUser"></b></div><div class="logbook-profile"><span class="logbook-avatar">⚓</span><div><h2 id="logbookName"></h2><p id="logbookBio"></p><small id="logbookRank"></small></div></div><div class="logbook-compose"><label for="logbookStatus">Your current status</label><div class="inline-compose"><input id="logbookStatus" maxlength="90" placeholder="What are you up to?"><button class="button button-primary" id="saveLogbookStatus">Update</button></div></div><div class="panel-heading"><div><div class="eyebrow">VISITOR MESSAGES</div><h2>Guestbook</h2></div><span id="guestbookCount" class="quest-counter">0 notes</span></div><div class="inline-compose guestbook-compose"><input id="guestbookText" maxlength="240" placeholder="Leave a friendly note…"><button class="button button-primary" id="signGuestbook">Sign guestbook</button></div><div id="guestbookEntries" class="guestbook-entries"></div></section>');
 addView('shipmail','<div class="page-heading"><div class="eyebrow">PRIVATE CORRESPONDENCE</div><h1>Ship<span>Mail.</span></h1><p>Send a note to someone in your crew.</p></div><div class="shipmail-layout"><section class="panel"><div class="panel-heading"><div><div class="eyebrow">NEW MESSAGE</div><h2>Write aboard</h2></div><span>✉</span></div><label class="field-label" for="mailTo">To</label><input id="mailTo" class="field-input" placeholder="Username"><label class="field-label" for="mailSubject">Subject</label><input id="mailSubject" class="field-input" maxlength="70" placeholder="A note from the harbour"><label class="field-label" for="mailBody">Message</label><textarea id="mailBody" class="field-input" rows="5" maxlength="1200" placeholder="Ahoy there…"></textarea><button class="button button-primary" id="sendShipmail">Send ShipMail ✉</button><small class="local-note">Private messages are only stored in this browser preview. They are not delivered to another user yet.</small></section><section class="panel"><div class="panel-heading"><div><div class="eyebrow">YOUR MAIL BAG</div><h2>Sent notes</h2></div><span id="mailCount" class="quest-counter">0</span></div><div id="mailOutbox" class="mail-outbox"></div></section></div>');
 addView('portholes','<div class="page-heading"><div class="eyebrow">LOOK OUT TO SEA</div><h1>Community <span>portholes.</span></h1><p>Browse public spaces and discover what’s happening around the ship.</p></div><div class="porthole-grid"><article class="porthole-card"><span>📜</span><h2>Notice board</h2><p>Community news, announcements and upcoming events.</p><button class="button button-outline" data-porthole="notice">Open notice board</button></article><article class="porthole-card"><span>🏆</span><h2>Fleet rankings</h2><p>See the navy ladder and your current place in the fleet.</p><button class="button button-outline" data-view="bridge">View rankings</button></article><article class="porthole-card"><span>🎲</span><h2>Mess deck games</h2><p>Try a quick daily dice roll for a little XP and stardust.</p><button class="button button-primary" id="rollShipDice">Roll the dice</button><p id="diceResult" class="dice-result">A little luck awaits.</p></article><article class="porthole-card"><span>🧭</span><h2>Room navigator</h2><p>Find a room for conversation, games or a quiet moment.</p><button class="button button-outline" data-view="lounge">Browse rooms</button></article></div>');
 addView('bridge','<div class="page-heading"><div class="eyebrow">OFFICER’S DECK</div><h1>Welcome to the <span>Bridge.</span></h1><p>Your experience, naval standing and milestones across the Chatr fleet.</p></div><section class="bridge-hero"><div><div class="eyebrow">CURRENT COMMISSION</div><h2 id="bridgeRank">Deckhand</h2><p id="bridgeSummary">Every hello helps your reputation grow.</p></div><div class="bridge-wheel">⚓</div></section><div class="bridge-grid"><section class="panel"><div class="panel-heading"><div><div class="eyebrow">RANK PROGRESSION</div><h2>Climb the ladder</h2></div></div><div id="bridgeRankList" class="bridge-ranks"></div></section><section class="panel"><div class="panel-heading"><div><div class="eyebrow">CAREER RECORD</div><h2>Your service record</h2></div></div><div class="service-record" id="serviceRecord"></div></section></div>');
 function getFriends(){return store('friends',[])}
 function setFriends(a){save('friends',a);renderCrew()}
 function renderCrew(){const a=getFriends(),host=$('#crewRoster');if(!host)return;$('#crewCount').textContent=a.length+' aboard';host.innerHTML=a.length?a.map((n,i)=>'<div class="fleet-row"><span class="fleet-avatar">'+esc(n[0].toUpperCase())+'</span><span><b>'+esc(n)+'</b><small>Shipmate · saved locally</small></span><button class="buy-button" data-crew-remove="'+i+'">Remove</button></div>').join(''):'<div class="friend-empty">Your crew quarters are empty. Add a shipmate by username.</div>'}
 $('#crewAddBtn')?.addEventListener('click',()=>{const inp=$('#crewAddName'),n=inp.value.trim().replace(/[^a-zA-Z0-9_-]/g,'').slice(0,20);if(n.length<3){toast('Enter a username of at least 3 characters.');return}const a=getFriends();if(a.some(x=>x.toLowerCase()===n.toLowerCase())){toast('Already in your crew.');return}if(n.toLowerCase()===user()){toast('You cannot add yourself.');return}a.push(n);setFriends(a);inp.value='';toast(n+' joined your local crew.')});
 $('#crewRoster')?.addEventListener('click',e=>{const b=e.target.closest('[data-crew-remove]');if(!b)return;const a=getFriends();a.splice(+b.dataset.crewRemove,1);setFriends(a)});
 function renderLogbook(){if(!$('#logbookName'))return;const name=currentProfile?.username||'Guest',bio=currentProfile?.bio||'A friendly face around Chatr.';$('#logbookUser').textContent=name;$('#logbookName').textContent=name;$('#logbookBio').textContent=bio;$('#logbookRank').textContent='⚓ '+rank(level())+' · Level '+level();$('#logbookStatus').value=store('logstatus','Exploring the harbour ✨');const entries=store('guestbook',[]);$('#guestbookCount').textContent=entries.length+' notes';$('#guestbookEntries').innerHTML=entries.length?entries.slice().reverse().map(x=>'<article class="guestbook-entry"><b>'+esc(x.from)+'</b><time>'+esc(x.date)+'</time><p>'+esc(x.text)+'</p></article>').join(''):'<div class="friend-empty">No notes yet. Leave yourself a little welcome message or invite friends to sign.</div>'}
 $('#saveLogbookStatus')?.addEventListener('click',()=>{save('logstatus',$('#logbookStatus').value.trim().slice(0,90));toast('Your status has been updated.');});
 $('#signGuestbook')?.addEventListener('click',()=>{const t=$('#guestbookText').value.trim();if(!t)return;const a=store('guestbook',[]);a.push({from:currentProfile?.username||'Guest',text:t,date:new Date().toLocaleDateString()});save('guestbook',a);$('#guestbookText').value='';renderLogbook();toast('Your guestbook note was added.')});
 function renderMail(){if(!$('#mailOutbox'))return;const a=store('mail',[]);$('#mailCount').textContent=a.length+' sent';$('#mailOutbox').innerHTML=a.length?a.slice().reverse().map(m=>'<article class="mail-item"><div><b>To: '+esc(m.to)+'</b><time>'+esc(m.date)+'</time></div><strong>'+esc(m.subject)+'</strong><p>'+esc(m.body)+'</p></article>').join(''):'<div class="friend-empty">Your mail bag is empty.</div>'}
 $('#sendShipmail')?.addEventListener('click',()=>{const to=$('#mailTo').value.trim(),subject=$('#mailSubject').value.trim(),body=$('#mailBody').value.trim();if(!to||!body){toast('Add a recipient and a message first.');return}const a=store('mail',[]);a.push({to,subject:subject||'(no subject)',body,date:new Date().toLocaleString()});save('mail',a);$('#mailTo').value='';$('#mailSubject').value='';$('#mailBody').value='';renderMail();toast('ShipMail saved to your local outbox.')});
 $$('[data-porthole="notice"]').forEach(b=>b.addEventListener('click',()=>openModal('<div class="eyebrow">CAPTAIN’S NOTICE BOARD</div><h2>All hands, ahoy!</h2><p>Welcome to the Chatr fleet. Explore rooms, meet your shipmates, care for your companion and earn your stripes.</p><p>New events and community announcements will appear here as Chatr grows.</p><button class="button button-primary" id="closeNotices">Aye, captain</button>')));
 $('#rollShipDice')?.addEventListener('click',()=>{const day=new Date().toDateString(),key='chatr-dice:'+user();if(localStorage.getItem(key)===day){toast('Your daily dice roll has already been used.');return}localStorage.setItem(key,day);const roll=1+Math.floor(Math.random()*6),xp=roll*5,coins=roll*3;$('#diceResult').textContent='You rolled '+roll+'! +'+xp+' XP and +'+coins+' stardust.';award(xp,coins,'Mess deck game complete')});
 const fleet=[['Deckhand',3],['Able Seafarer',6],['Boatswain',10],['Petty Officer',15],['Chief Petty Officer',22],['Ensign',30],['Lieutenant',40],['Commander',55],['Captain',70],['Commodore',90],['Rear Admiral',115],['Vice Admiral',145],['Admiral',180],['Fleet Admiral',220]];
 function renderBridge(){if(!$('#bridgeRank'))return;const l=level(),r=rank(l);$('#bridgeRank').textContent=r;$('#bridgeSummary').textContent='Level '+l+' · '+state.xp.toLocaleString()+' XP · Keep showing up to earn your next commission.';$('#bridgeRankList').innerHTML=fleet.map(([n,v])=>'<div class="bridge-rank '+(l>=v?'earned':'locked')+'"><span>'+(l>=v?'⚓':'🔒')+'</span><b>'+n+'</b><small>Level '+v+'</small></div>').join('');$('#serviceRecord').innerHTML='<div><b>'+l+'</b><small>Current level</small></div><div><b>'+state.xp.toLocaleString()+'</b><small>Total XP</small></div><div><b>'+getFriends().length+'</b><small>Shipmates</small></div><div><b>'+state.owned.length+'</b><small>Shop unlocks</small></div>'}
 document.addEventListener('click',e=>{const v=e.target.closest('[data-view]')?.dataset.view;if(v&&['crew','logbook','shipmail','portholes','bridge'].includes(v)){e.preventDefault();showView(v);if(v==='logbook')renderLogbook();if(v==='shipmail')renderMail();if(v==='crew')renderCrew();if(v==='bridge')renderBridge()}});
 const priorShow=showView;showView=function(v){priorShow(v);if(v==='crew')renderCrew();if(v==='logbook')renderLogbook();if(v==='shipmail')renderMail();if(v==='bridge')renderBridge()};
 const priorUpdate=updateIdentity;updateIdentity=function(){priorUpdate();renderLogbook()};
 const priorProgress=renderProgress;renderProgress=function(){priorProgress();renderBridge()};
 renderCrew();renderLogbook();renderMail();renderBridge();
})();

/* Owner console and community team roles (local preview only; enforce server-side before production). */
(function(){
 const OWNER='dave', OWNER_PIN='996221', ROLES={
  owner:{label:'FOUNDER',color:'#8b5cf6',weight:4},
  admin:{label:'ADMIN',color:'#dc4778',weight:3},
  moderator:{label:'MODERATOR',color:'#168c9b',weight:2},
  helper:{label:'COMMUNITY HELPER',color:'#b7791f',weight:1},
  member:{label:'MEMBER',color:'#718096',weight:0}
 };
 const profiles=()=>safeProfiles();
 const save=()=>saveProfiles(profiles());
 const me=()=>currentProfile?.username?.toLowerCase()||'';
 const isOwner=()=>me()===OWNER&&currentProfile?.role==='owner';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function roleOf(p){return ROLES[p?.role]||ROLES.member}
 function setRole(p,role,color){p.role=role;if(color)p.roleColor=color;else delete p.roleColor}
 function roleBadge(p){const r=roleOf(p),color=p?.roleColor||r.color;return '<span class="chatr-role-badge" style="--role-color:'+esc(color)+'">'+esc(r.label)+'</span>'}
 function applyIdentity(){
  if(!currentProfile)return;
  const role=roleOf(currentProfile),color=currentProfile.roleColor||role.color;
  document.documentElement.style.setProperty('--my-role-color',color);
  const name=$('.profile-name-row h1');if(name){name.dataset.role=role.label;name.style.color=color}
  const mini=$('#openProfile .profile-mini-copy b');if(mini)mini.style.color=color;
  $$('#messages .msg-meta b').forEach(el=>{if(el.textContent.trim().toLowerCase()===me()){el.style.color=color}});
  $$('.chatr-role-badge').forEach(el=>el.remove());
  $$('#messages .msg-meta').forEach(meta=>{const who=meta.querySelector('b');if(who&&who.textContent.trim().toLowerCase()===me())meta.append(document.createTextNode(' '),Object.assign(document.createElement('span'),{className:'chatr-role-badge',textContent:role.label,style:'--role-color:'+color}))});
 }
 function mount(){
  const nav=$('.side-nav'),main=$('.main-area');if(!nav||!main)return;
  if(!$('#view-admin')){
   const b=document.createElement('button');b.className='nav-item';b.dataset.view='admin';b.innerHTML='<span>🛡️</span> Crew control';nav.append(b);
   const view=document.createElement('section');view.className='view';view.id='view-admin';
   view.innerHTML='<div class="page-heading"><div class="eyebrow">FOUNDER’S DECK</div><h1>Crew <span>control.</span></h1><p>Manage trusted team roles, moderation access and standout profile colours.</p></div><section class="panel admin-panel"><div class="panel-heading"><div><div class="eyebrow">TEAM DIRECTORY</div><h2>People & permissions</h2></div><span class="quest-counter">OWNER ACCESS</span></div><div id="teamDirectory" class="team-directory"></div><small class="local-note">Changes are stored in this browser only. Real moderation permissions require a server-authoritative account system.</small></section><section class="panel admin-panel"><div class="eyebrow">APPOINT A TEAM MEMBER</div><h2>Grant a role</h2><label class="field-label" for="teamUsername">Exact username</label><input class="field-input" id="teamUsername" maxlength="20" placeholder="Username already registered here"><label class="field-label" for="teamRole">Role</label><select class="field-input" id="teamRole"><option value="helper">Community Helper</option><option value="moderator">Moderator</option><option value="admin">Administrator</option><option value="member">Remove elevated role</option></select><label class="field-label" for="teamColor">Standout name colour</label><input class="field-input" id="teamColor" type="color" value="#168c9b"><button class="button button-primary" id="saveTeamRole">Save team appointment</button><p class="local-note">Helpers receive a visible badge; moderators and admins receive their role marker. The production app must enforce each permission on the backend.</p></section>';
   main.append(view);
  }
 }
 function renderTeam(){
  const host=$('#teamDirectory');if(!host)return;
  const all=Object.values(profiles()).sort((a,b)=>(roleOf(b).weight-roleOf(a).weight)||a.username.localeCompare(b.username));
  host.innerHTML=all.length?all.map(p=>'<div class="team-row"><div class="team-person"><b style="color:'+esc(p.roleColor||roleOf(p).color)+'">'+esc(p.username)+'</b>'+roleBadge(p)+'</div><small>'+esc(roleOf(p).label)+'</small></div>').join(''):'<div class="friend-empty">No local profiles yet.</div>';
 }
 function canSee(){return isOwner()}
 function refreshAccess(){
  const nav=$('[data-view="admin"]');if(nav)nav.style.display=canSee()?'flex':'none';
  if(state.view==='admin'&&!canSee())showView('lounge');
  applyIdentity();
 }
 // Require the owner PIN before the existing registration handler can create/sign into Dave.
 document.addEventListener('submit',e=>{
  if(e.target.id!=='registerForm')return;
  const name=cleanUsername($('#registerUsername')?.value||'').toLowerCase();
  if(name!==OWNER)return;
  const pin=$('#ownerPin')?.value||'';
  if(pin!==OWNER_PIN){e.preventDefault();e.stopImmediatePropagation();toast('Owner PIN required to enter as Dave.');$('#ownerPin')?.focus();return}
  const p=profiles();const existing=p[OWNER]||{username:'Dave',bio:'Founder of Chatr. Made by Dave-VR.'};
  setRole(existing,'owner','#8b5cf6');p[OWNER]=existing;saveProfiles(p);
 },true);
 const addPin=()=>{
  const form=$('#registerForm');if(!form||$('#ownerPin'))return;
  const label=document.createElement('label');label.htmlFor='ownerPin';label.id='ownerPinLabel';label.textContent='Founder PIN (Dave only)';label.style.display='none';
  const input=document.createElement('input');input.id='ownerPin';input.type='password';input.inputMode='numeric';input.maxLength=6;input.placeholder='6-digit founder PIN';input.autocomplete='off';input.style.display='none';
  form.insertBefore(label,form.querySelector('button'));form.insertBefore(input,form.querySelector('button'));
  $('#registerUsername').addEventListener('input',()=>{const show=cleanUsername($('#registerUsername').value).toLowerCase()===OWNER;label.style.display=show?'block':'none';input.style.display=show?'block':'none';if(!show)input.value=''});
 };
 addPin();
 document.addEventListener('click',e=>{
  const v=e.target.closest('[data-view]')?.dataset.view;
  if(v==='admin'){if(!canSee()){toast('The Founder’s Deck is restricted.');return}setTimeout(renderTeam,0)}
  if(e.target.id==='saveTeamRole'){
   if(!canSee())return;
   const name=cleanUsername($('#teamUsername').value),key=name.toLowerCase(),p=profiles(),target=p[key],role=$('#teamRole').value,color=$('#teamColor').value;
   if(!name||!target){toast('That username is not registered on this browser yet.');return}
   if(key===OWNER){toast('The founder role cannot be changed.');return}
   setRole(target,role,color);p[key]=target;saveProfiles(p);renderTeam();toast(name+' is now '+roleOf(target).label+'.');
  }
 });
 const priorShow=showView;showView=function(v){if(v==='admin'&&!canSee()){toast('Founder access only.');return}priorShow(v);if(v==='admin')renderTeam()};
 const priorSetup=setupAccountControls;setupAccountControls=function(){priorSetup();const p=profiles();if(me()===OWNER&&currentProfile){setRole(currentProfile,'owner','#8b5cf6');p[OWNER]=currentProfile;saveProfiles(p)}refreshAccess()};
 const priorIdentity=updateIdentity;updateIdentity=function(){priorIdentity();refreshAccess()};
 mount();refreshAccess();
})();

/* Founder boot guard: ask for the PIN on every fresh page load as well. */
if(currentProfile&&currentProfile.username.toLowerCase()==='dave'){
 const p=profiles();setRole(currentProfile,'owner','#8b5cf6');p.dave=currentProfile;saveProfiles(p);
 showAuth();setTimeout(()=>{const u=$('#registerUsername');if(u){u.value='Dave';u.dispatchEvent(new Event('input',{bubbles:true}))}},0);
}

/* Harbour-wide presentation layer: original Chatr nautical interface. */
(function(){
 const main=document.querySelector('.main-area');
 if(main&&!document.querySelector('.chatr-harbour-banner')){
  const banner=document.createElement('section');banner.className='chatr-harbour-banner';
  banner.innerHTML='<div class="harbour-copy"><span class="harbour-kicker">⚓ THE CHATR FLEET · EST. BY DAVE-VR</span><h2>Welcome aboard, <em>'+String(currentProfile?.username||'sailor').replace(/[&<>"]/g,'')+'</em></h2><p>Your harbour for old friends, new faces and conversations worth keeping.</p><div class="harbour-links"><button data-view="crew">♧ Shipmates</button><button data-view="logbook">▤ Logbook</button><button data-view="portholes">◉ Harbour noticeboard</button></div></div><div class="harbour-illustration" aria-hidden="true"><div class="harbour-sun"></div><div class="harbour-cloud cloud-a"></div><div class="harbour-cloud cloud-b"></div><div class="harbour-sail sail-back"></div><div class="harbour-sail sail-front"></div><div class="harbour-mast"></div><div class="harbour-hull"></div><div class="harbour-water water-a"></div><div class="harbour-water water-b"></div></div>';
  const top=main.querySelector('.topbar');top?.after(banner);
 }
 const brand=document.querySelector('.brand');if(brand){brand.innerHTML='<span class="brand-mark">⚓</span><span>chatr<span class="brand-dot">.</span><small>THE FRIENDLY HARBOUR</small></span>'}
 const navLabels={'lounge':'Harbour','messages':'ShipMail','friends':'Shipmates','profile':'My logbook','game':'Captain’s deck','shop':'Harbour market','crew':'Crew list','logbook':'Logbook','shipmail':'ShipMail','portholes':'Portholes','bridge':'Fleet bridge','admin':'Captain’s office'};
 document.querySelectorAll('.side-nav [data-view]').forEach(b=>{const v=b.dataset.view;if(navLabels[v]){const icon=b.querySelector('span')?.textContent||'⚓';b.innerHTML='<span>'+icon+'</span> '+navLabels[v]+(b.querySelector('kbd')?.outerHTML||'')}});
 const labels=document.querySelectorAll('.side-label');if(labels[0])labels[0].textContent='YOUR CABIN';if(labels[1])labels[1].firstChild.textContent='HARBOUR ROOMS ';
 document.querySelectorAll('.room-link').forEach(b=>{const n=b.dataset.room;if(n==='The Lobby')b.title='The main harbour';});
 const welcome=document.querySelector('#view-lounge .welcome-row h1');if(welcome){welcome.innerHTML='The harbour is open, <span>'+String(currentProfile?.username||'sailor').replace(/[&<>"]/g,'')+'.</span>'}
 const bio=document.querySelector('#view-profile .profile-bio');if(bio&&!bio.dataset.harbour){bio.dataset.harbour='1';bio.textContent='A friendly face aboard the Chatr fleet. Leave a note in my logbook and stay awhile. ⚓'}
 const view=document.querySelector('#view-logbook');
 if(view){
  const guestHint=view.querySelector('.guestbook-compose');if(guestHint){const p=document.createElement('p');p.className='logbook-sign-hint';p.textContent='A logbook is a little piece of your cabin. Leave a kind note for the owner to find.';guestHint.before(p)}
 }
})();


/* Chatr signature identity: boat-and-conversation mark + illustrated harbour hero. */
(function(){
 const boatMark='<svg viewBox="0 0 64 64" role="img" aria-label="Chatr boat logo"><path d="M8 42h48l-7 11H18z" fill="#8a6042" stroke="#31586a" stroke-width="2.5" stroke-linejoin="round"/><path d="M31 8v33" stroke="#31586a" stroke-width="3" stroke-linecap="round"/><path d="M28 12 12 35h16z" fill="#fff8e9" stroke="#477f95" stroke-width="2"/><path d="M35 15 51 35H35z" fill="#79aaa4" stroke="#477f95" stroke-width="2"/><path d="M22 27h-9" stroke="#31586a" stroke-width="2"/><path d="M22 27c-5-7-13-3-12 3 1 5 8 6 12 1" fill="#fffdf6" stroke="#477f95" stroke-width="2"/><circle cx="16" cy="30" r="1.4" fill="#31586a"/><path d="M5 56c8-4 14 4 22 0s14 4 22 0 8 0 10 0" fill="none" stroke="#5d9b9a" stroke-width="2.5" stroke-linecap="round"/></svg>';
 const brand=document.querySelector('.brand');
 if(brand){const mark=brand.querySelector('.brand-mark');if(mark){mark.innerHTML=boatMark;mark.classList.add('boat-brand-mark')}const small=brand.querySelector('small');if(small)small.textContent='THE FRIENDLY FLEET'}
 const hero=document.querySelector('#view-lounge .hero-card');
 if(hero){
  const kicker=hero.querySelector('.hero-kicker');if(kicker)kicker.innerHTML='<span>⚓</span> SEASON 01 · THE WINTER SOCIAL';
  const heading=hero.querySelector('.hero-copy h2');if(heading)heading.innerHTML='Your next great<br><span>conversation</span> sets sail here.';
  const copy=hero.querySelector('.hero-copy p');if(copy)copy.textContent='Meet familiar faces, discover new shipmates and share a little harbour magic.';
  const art=hero.querySelector('.hero-art');
  if(art)art.innerHTML='<div class="boat-sky-glow"></div><div class="boat-chat-bubble bubble-a">hello! <i>•••</i></div><div class="boat-chat-bubble bubble-b">ahoy! <i>♡</i></div><svg class="hero-sailing-boat" viewBox="0 0 430 250" role="img" aria-label="A little sailing boat carrying friendly chat bubbles"><path class="boat-wave wave-one" d="M14 204q38-17 76 0t76 0 76 0 76 0 76 0"/><path class="boat-wave wave-two" d="M30 224q32-12 64 0t64 0 64 0 64 0 64 0"/><path d="M208 33v151" class="boat-mast"/><path d="M198 44 111 163h87z" class="boat-sail sail-cream"/><path d="M218 56 301 163h-83z" class="boat-sail sail-sea"/><path d="M107 176h203l-25 35H137z" class="boat-hull"/><path d="M208 22v-9m-5 4h10" class="boat-flag"/><circle cx="208" cy="8" r="5" class="boat-sun"/><path d="M164 189q45 12 90 0" class="boat-deck-line"/></svg><span class="boat-floating-xp">✦ +XP</span><span class="boat-floating-anchor">⚓</span>';
 }
})();
