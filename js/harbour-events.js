(function(){
'use strict';
const EVENT_COPY={
 chandelier:{title:'THE CHANDELIER IS SWINGING',hint:'Click the chandelier to build its momentum. It will crash when the crew reaches the target.',tap:'More force! Keep clicking.'},
 ship_rat:{title:'A SHIP RAT!',hint:'Click the little stowaway before it escapes across the deck.',tap:'It is scrambling — click again!'},
 message_bottle:{title:'MESSAGE IN A BOTTLE',hint:'Click the bottle to pull it from the waves and crack it open.',tap:'The bottle is bobbing closer. Keep reaching!'},
 seagull:{title:'A GULL ON DECK!',hint:'Click to startle the gull. Keep at it until it takes off.',tap:'Squawk! It is flapping harder — one more click!'},
 treasure:{title:'TREASURE OVERBOARD!',hint:'Click the chest to prise it open and spill the treasure.',tap:'The lock is giving way. Keep clicking!'}
};
const ART={
chandelier:'<svg viewBox="0 0 240 410" role="img" aria-label="Ornate brass chandelier with hanging crystals"><defs><linearGradient id="chBrass" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff0a8"/><stop offset=".34" stop-color="#c58a38"/><stop offset=".68" stop-color="#f6d477"/><stop offset="1" stop-color="#795020"/></linearGradient><linearGradient id="chGlass" x1="0" x2="1"><stop stop-color="#efffff" stop-opacity=".95"/><stop offset=".5" stop-color="#7bc6d2" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient></defs><g fill="none" stroke="url(#chBrass)" stroke-width="4" stroke-linecap="round"><path d="M120 0v28m-9-16h18M120 28v70"/><path d="M120 93C93 102 69 113 49 133m71-40c27 9 51 20 71 40"/><path d="M49 133c-17 13-21 30-9 43 12 12 27 4 31-7m120-36c17 13 21 30 9 43-12 12-27 4-31-7"/><path d="M71 169c15-13 31-19 49-20m49 20c-15-13-31-19-49-20"/><path d="M120 149v42m-48-22v22m96-22v22"/><path d="M72 189c-12 8-13 19-3 25m99-25c12 8 13 19 3 25"/></g><g fill="url(#chBrass)" stroke="#765026" stroke-width="1.5"><ellipse cx="120" cy="97" rx="18" ry="9"/><circle cx="49" cy="134" r="9"/><circle cx="191" cy="134" r="9"/><circle cx="72" cy="169" r="7"/><circle cx="168" cy="169" r="7"/><path d="M112 183h16l-3 25h-10z"/><path d="M35 177h14l-2 22H37z"/><path d="M191 177h14l-2 22h-10z"/><path d="M64 207h16l-3 23H67z"/><path d="M160 207h16l-3 23h-10z"/></g><g fill="#ffe8a0"><path d="M107 183q-9-21 0-31 7 11 1 31z"/><path d="M30 176q-8-17 0-25 7 10 1 25z"/><path d="M191 176q-8-17 0-25 7 10 1 25z"/><path d="M60 205q-8-17 0-25 7 10 1 25z"/><path d="M178 205q-8-17 0-25 7 10 1 25z"/></g><g fill="url(#chGlass)" stroke="#b9e7e9" stroke-width="1.5"><path d="M38 199l8 0 8 33-12 18-12-18z"/><path d="M188 199l8 0 8 33-12 18-12-18z"/><path d="M66 229l8 0 8 38-12 18-12-18z"/><path d="M158 229l8 0 8 38-12 18-12-18z"/><path d="M112 208l8 0 9 45-13 20-13-20z"/></g><g fill="#d8f8ff"><circle cx="42" cy="235" r="3"/><circle cx="192" cy="235" r="3"/><circle cx="70" cy="267" r="3"/><circle cx="162" cy="267" r="3"/><circle cx="116" cy="252" r="3"/></g></svg>',
ship_rat:'<svg viewBox="0 0 250 150" role="img" aria-label="Little grey ship rat"><path d="M54 99C13 113 10 73 35 65c18-6 21 18 8 22-9 3-13-5-9-10" fill="none" stroke="#c98c83" stroke-width="5" stroke-linecap="round"/><ellipse cx="119" cy="94" rx="66" ry="38" fill="#80818a" stroke="#444250" stroke-width="4"/><ellipse cx="178" cy="76" rx="38" ry="34" fill="#999ba4" stroke="#444250" stroke-width="4"/><circle cx="160" cy="49" r="16" fill="#bb858c" stroke="#59545d" stroke-width="4"/><circle cx="160" cy="49" r="7" fill="#e8aab0"/><circle cx="194" cy="48" r="13" fill="#bd888f" stroke="#59545d" stroke-width="4"/><circle cx="194" cy="48" r="5" fill="#e8aab0"/><ellipse cx="205" cy="85" rx="12" ry="8" fill="#d18e9b"/><circle cx="188" cy="70" r="5" fill="#171724"/><circle cx="190" cy="68" r="1.8" fill="#fff"/><path d="M211 87l21 4m-21-1 19 7m-19-11 17-3" stroke="#e6d9d7" stroke-width="2" stroke-linecap="round"/><path d="M92 121l-9 15m49-12 7 13m34-34 14 10" stroke="#d69aa2" stroke-width="5" stroke-linecap="round"/><path d="M89 78q22-20 42-5" fill="none" stroke="#aeb0b7" stroke-width="5" stroke-linecap="round"/></svg>',
message_bottle:'<svg viewBox="0 0 210 230" role="img" aria-label="Green glass message bottle with a scroll inside"><defs><linearGradient id="botGlass" x1="0" x2="1"><stop stop-color="#b5e8c7" stop-opacity=".92"/><stop offset=".35" stop-color="#438d76" stop-opacity=".92"/><stop offset=".75" stop-color="#9fd8b2" stop-opacity=".82"/><stop offset="1" stop-color="#275d55"/></linearGradient></defs><path d="M85 18h40v34l17 22q9 12 9 28v87q0 21-20 21H79q-20 0-20-21v-87q0-16 10-28l16-22z" fill="url(#botGlass)" stroke="#d0e9c9" stroke-width="5"/><path d="M85 18h40v34H85z" fill="#6da98c" stroke="#d4e8c7" stroke-width="4"/><rect x="86" y="5" width="38" height="19" rx="5" fill="#aa7544" stroke="#e8c18a" stroke-width="3"/><path d="M70 92q34 10 70 0v40q-35 12-70 0z" fill="#f3e4b6" stroke="#cdbb91" stroke-width="3"/><path d="M84 107h41m-41 10h32" stroke="#ab9367" stroke-width="3" stroke-linecap="round"/><path d="M76 74q-9 42-2 111" fill="none" stroke="#eaffed" stroke-width="7" opacity=".4" stroke-linecap="round"/><path d="M18 202q26-15 52 0t52 0 52 0 36 0" fill="none" stroke="#82c9e5" stroke-width="5" stroke-linecap="round"/><path d="M28 218q27-14 55 0t55 0 52 0" fill="none" stroke="#a9e0ed" stroke-width="3" opacity=".75"/></svg>',
seagull:'<svg viewBox="0 0 250 170" role="img" aria-label="White seagull flapping its wings"><path d="M80 99Q39 57 15 71q31 34 63 48" fill="#dfe9ed" stroke="#647b89" stroke-width="4" stroke-linejoin="round"/><path class="bird-wing bird-wing-left" d="M101 78Q58 17 31 23q39 3 75 47Q62 30 54 54q30 7 52 34z" fill="#fff" stroke="#667b89" stroke-width="4" stroke-linejoin="round"/><path class="bird-wing bird-wing-right" d="M145 78Q188 17 215 23q-39 3-75 47 44-40 52-16-30 7-52 34z" fill="#fff" stroke="#667b89" stroke-width="4" stroke-linejoin="round"/><ellipse cx="124" cy="100" rx="48" ry="32" fill="#f5f7f7" stroke="#718391" stroke-width="4"/><circle cx="163" cy="72" r="27" fill="#fff" stroke="#718391" stroke-width="4"/><path d="M185 75l42 10-42 11z" fill="#e4a94c" stroke="#9e6b32" stroke-width="3"/><circle cx="171" cy="68" r="4" fill="#202b35"/><path d="M101 126l-8 25m36-24 7 25m-48-1h18m21 0h18" stroke="#d59a45" stroke-width="4" stroke-linecap="round"/></svg>',
treasure:'<svg viewBox="0 0 250 210" role="img" aria-label="Wooden treasure chest with a brass lock"><defs><linearGradient id="woodChest" x1="0" x2="1"><stop stop-color="#9f572c"/><stop offset=".5" stop-color="#69391f"/><stop offset="1" stop-color="#bd7740"/></linearGradient><linearGradient id="goldChest" x1="0" x2="1"><stop stop-color="#fff0a2"/><stop offset=".5" stop-color="#d49b36"/><stop offset="1" stop-color="#fff0a2"/></linearGradient></defs><g class="treasure-lid"><path d="M31 91V72q0-42 94-54 94 12 94 54v19z" fill="url(#woodChest)" stroke="#4b2a20" stroke-width="6"/><path d="M50 76q5-32 75-40 70 8 75 40" fill="none" stroke="url(#goldChest)" stroke-width="9"/><path d="M68 51v36m114-36v36" stroke="#d29b4c" stroke-width="7"/></g><path d="M25 88h200v86q0 17-18 17H43q-18 0-18-17z" fill="url(#woodChest)" stroke="#4b2a20" stroke-width="6"/><path d="M26 109h198m-170 0v82m115-82v82" stroke="url(#goldChest)" stroke-width="10"/><rect x="106" y="102" width="38" height="54" rx="8" fill="url(#goldChest)" stroke="#79521e" stroke-width="4"/><circle cx="125" cy="125" r="7" fill="#63401e"/><path d="M34 89h182" stroke="#f7d77f" stroke-width="4"/></svg>'
};
function create(options){
 const db=options.db, getUser=options.getUser, onReward=options.onReward||function(){}, onNotice=options.onNotice||function(){};
 const scenes=new Map();
 function remove(id){const s=scenes.get(id);if(!s)return;clearTimeout(s.expiryTimer);clearTimeout(s.removeTimer);s.root.remove();scenes.delete(id)}
 function progress(s){s.counter.textContent=s.count+' / '+s.required;s.counter.setAttribute('aria-label',s.count+' of '+s.required+' clicks');s.root.style.setProperty('--event-progress',(s.count/Math.max(1,s.required))*100+'%')}
 async function complete(id,status,result){
  const s=scenes.get(id);if(!s||s.done)return;
  s.done=true;clearTimeout(s.expiryTimer);s.button.disabled=true;
  const won=status==='won';s.root.classList.add(won?'is-won':'is-expired');
  if(s.type==='chandelier'&&won)s.root.classList.add('is-falling');
  if(s.type==='ship_rat'&&won)s.root.classList.add('is-escaping');
  if(s.type==='seagull'&&won)s.root.classList.add('is-flying');
  if(s.type==='message_bottle'&&won)s.root.classList.add('is-floating');
  if(s.type==='treasure'&&won)s.root.classList.add('is-opening');
  if(won){
   const xp=Number(result?.reward_xp||0),mine=result?.winner_id===getUser()?.id;
   s.title.textContent=s.type==='chandelier'?'CRASH! THE CHANDELIER FELL':s.type==='treasure'?'THE CHEST BURSTS OPEN!':s.type==='seagull'?'THE GULL TAKES FLIGHT!':s.type==='message_bottle'?'THE BOTTLE IS YOURS!':'THE RAT ESCAPES!';
   s.hint.textContent=mine?'You won '+xp+' XP!': 'A shipmate won '+xp+' XP!';
   if(mine){try{await onReward(xp)}catch(error){onNotice('The event reward was won, but your XP display could not refresh: '+error.message)}}
   burst(s.root,s.type);
  }else{
   s.title.textContent='THE TIDE HAS TAKEN IT';
   s.hint.textContent='The event ended before it was claimed.';
  }
  s.counter.textContent=won?'EVENT COMPLETE':'EVENT ENDED';
  s.removeTimer=setTimeout(()=>remove(id),won?6500:1800);
 }
 function burst(root,type){
  const symbols={chandelier:['✧','✦','◇'],ship_rat:['·','🐾','✦'],message_bottle:['💧','✧','◇'],seagull:['羽','✦','·'],treasure:['◈','✦','🪙']}[type]||['✦'];
  for(let i=0;i<12;i++){const p=document.createElement('span');p.className='event-burst-particle';p.textContent=symbols[i%symbols.length];p.style.setProperty('--particle-x',((i%6)-2.5)*48+'px');p.style.setProperty('--particle-y',(-35-Math.floor(i/6)*42)+'px');p.style.setProperty('--particle-r',(i%2?1:-1)*(35+i*9)+'deg');p.style.setProperty('--particle-delay',(i*25)+'ms');root.append(p)}
 }
 function handleUpdate(event){
  if(!event||!event.id)return;
  if(event.status==='won'||event.status==='expired'){complete(event.id,event.status,event);return}
  const s=scenes.get(String(event.id));
  if(!s||s.done)return;
  s.count=Number(event.tap_count??s.count);progress(s);
  if(s.type==='chandelier'){
   const angle=Math.min(48,14+s.count*7);s.motion.style.setProperty('--swing-angle',angle+'deg');
   s.root.classList.add('is-hit');
  }else{
   s.root.classList.remove('is-hit');void s.root.offsetWidth;s.root.classList.add('is-hit');
  }
 }
 async function tap(id){
  const s=scenes.get(id);if(!s||s.done||s.busy)return;
  s.busy=true;s.button.disabled=true;s.localTaps++;
  s.root.classList.remove('is-hit');void s.root.offsetWidth;s.root.classList.add('is-hit');
  if(s.type==='chandelier'){const angle=Math.min(48,14+s.localTaps*7);s.motion.style.setProperty('--swing-angle',angle+'deg')}
  s.hint.textContent=s.copy.tap;
  try{
   const {data,error}=await db.rpc('tap_room_event',{p_event:id});
   if(error)throw error;
   if(!data){throw new Error('The harbour did not return a tap result.')}
   if(data.status==='tapped'){
    s.count=Number(data.tap_count??(s.count+1));progress(s);
    s.hint.textContent=s.type==='chandelier'?'The chains are straining — keep clicking until it drops!':s.copy.tap;
    s.busy=false;s.button.disabled=false;return;
   }
   if(data.status==='won'||data.status==='expired'){await complete(id,data.status,data);return}
   throw new Error('Unexpected event result: '+String(data.status));
  }catch(error){
   s.busy=false;s.button.disabled=false;s.hint.textContent='Tap did not register: '+(error?.message||'connection error')+'. Try again.';
   onNotice('Harbour event tap failed: '+(error?.message||'connection error'));
  }
 }
 function show(event){
  if(!event||!event.id||event.status&&event.status!=='active')return;
  const id=String(event.id);if(scenes.has(id))return;
  const type=String(event.event_type||'');if(!EVENT_COPY[type]||!ART[type])return;
  const copy=EVENT_COPY[type],root=document.createElement('div');root.className='harbour-event-scene event-'+type;root.dataset.event=id;
  root.innerHTML='<button class="event-object event-object--'+type+'" type="button" aria-label="Click to interact with '+copy.title.toLowerCase()+'"><span class="event-motion">'+ART[type]+'</span><span class="event-touch-glow"></span></button><div class="event-caption"><strong></strong><span class="event-hint"></span><span class="event-counter"></span></div>';
  const button=root.querySelector('.event-object'),motion=root.querySelector('.event-motion'),title=root.querySelector('.event-caption strong'),hint=root.querySelector('.event-hint'),counter=root.querySelector('.event-counter');
  title.textContent=copy.title;hint.textContent=copy.hint;
  const s={id,type,root,button,motion,title,hint,counter,copy,count:Number(event.tap_count||0),required:Number(event.taps_required||1),localTaps:0,busy:false,done:false,expiryTimer:null,removeTimer:null};scenes.set(id,s);progress(s);
  button.addEventListener('click',()=>tap(id));(document.querySelector('#effectLayer')||document.body).append(root);
  const remaining=event.ends_at?Math.max(0,new Date(event.ends_at).getTime()-Date.now()):25000;
  s.expiryTimer=setTimeout(()=>complete(id,'expired',{}),remaining);
 }
 return {show,handleUpdate,clear:()=>Array.from(scenes.keys()).forEach(remove)};
}
window.ChatrHarbourEvents={create};
})();