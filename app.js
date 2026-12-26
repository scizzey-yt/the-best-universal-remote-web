const paths = {
 remote:'<rect x="7" y="2" width="10" height="20" rx="4"/><circle cx="12" cy="8" r="2.5"/><path d="M10 15h4m-4 3h4"/>',
 tv:'<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 22h8m-4-4v4"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 input:'<path d="M4 5h10v14H4zM10 12h11m-4-4 4 4-4 4"/>',
 keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h1m4 0h1m4 0h2M6 12h1m4 0h1m4 0h2M8 16h8"/>',
 settings:'<path d="M10 3h4l1 3 3 1 3 3-2 3 1 3-3 3-3-1-2 3-3-2-3 1-2-4 2-3-1-3 3-3z"/><circle cx="12" cy="12" r="3"/>',
 down:'<path d="m6 9 6 6 6-6"/>', up:'<path d="m6 15 6-6 6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 power:'<path d="M12 2v10m-5-7a9 9 0 1 0 10 0"/>',home:'<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/>',
 back:'<path d="m10 5-7 7 7 7M3 12h12a5 5 0 0 1 5 5"/>',
 play:'<path d="m8 4 12 8-12 8z"/>',rev:'<path d="m12 5-9 7 9 7zm9 0-9 7 9 7z"/>',fwd:'<path d="m3 5 9 7-9 7zm9 0 9 7-9 7z"/>',
 vol:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0 5 6m0-6-5 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
 cast:'<path d="M3 8V4h18v15h-7M3 13a6 6 0 0 1 6 6m-6-2a2 2 0 0 1 2 2"/>',
 replay:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>'
};
const icon = n => '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[n]||paths.info)+'</svg>';
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const read = (k, fallback) => { try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback} };
const save = (k,v) => localStorage.setItem(k,JSON.stringify(v));
let devices=read('devices',[]), selected=read('selected',''), prefs=read('prefs',{light:false,compact:false}), pins=read('pins',{}), page='remote', apps=[], connected=false;
let demo = false, toastTimer;
const desktop=!!window.desktopRemote, android=!!window.AndroidRemote;
let captureStream=null, captureTimer=null;
const pendingNative=new Map();let nativeId=0;
window.__nativeDone=(id,data)=>{const p=pendingNative.get(id);if(!p)return;pendingNative.delete(id);data.error?p.reject(Error(data.error)):p.resolve(data)};
function nativeCommand(host,op,value){return new Promise((resolve,reject)=>{const id=++nativeId;pendingNative.set(id,{resolve,reject});window.AndroidRemote.command(id,JSON.stringify({host,op,value:value==null?'':String(value)}))})}
const current=()=>devices.find(d=>d.host===selected);
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200)}
function decorate(root=document){root.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))}
function button(key,label,ic,cls='square'){return '<button class="'+cls+'" data-key="'+key+'" title="'+label+'" aria-label="'+label+'">'+(ic?icon(ic):label)+'</button>'}
function applyPrefs(){document.body.classList.toggle('snow-off',prefs.snow===false);document.body.classList.toggle('light',!!prefs.light);document.body.classList.toggle('compact',!!prefs.compact);document.body.classList.toggle('holiday',prefs.holiday!==false)}
let audioContext, logoTaps=0, lastLogoTap=0;
function chime(festive=false){
 if(prefs.sound===false)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  audioContext=audioContext||new Audio();if(audioContext.state==='suspended')audioContext.resume();
  const now=audioContext.currentTime;
  for(const [i,f] of (festive?[660,880,1046]:[620]).entries()){
   const osc=audioContext.createOscillator(),gain=audioContext.createGain(),t=now+i*.095;
   osc.type='sine';osc.frequency.value=f;gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(.035,t+.012);gain.gain.exponentialRampToValueAtTime(.001,t+.105);
   osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.11);
  }
 }catch{}
}
function snowfall(){
 chime(true);const layer=document.createElement('div');layer.className='snow-burst';layer.setAttribute('aria-hidden','true');
 for(let i=0;i<36;i++){const s=document.createElement('span');s.textContent='❄';s.style.cssText='left:'+Math.random()*100+'%;animation-delay:'+Math.random()*1.5+'s;font-size:'+(12+Math.random()*19)+'px';layer.appendChild(s)}
 document.body.appendChild(layer);setTimeout(()=>layer.remove(),4600);toast('Holiday surprise unlocked!');
}
function logoTap(){const now=Date.now();logoTaps=now-lastLogoTap<1600?logoTaps+1:1;lastLogoTap=now;if(logoTaps>=5){logoTaps=0;snowfall()}}
function updateHeader(){ $('#deviceName').textContent=connected?(current()?.name||'Roku connected'):'No Roku connected'; $('#deviceSwitch').classList.toggle('is-connected',connected); }
async function request(op,value,host=selected){
 if(!host) throw Error('Choose a Roku device first.');
 if(android)return nativeCommand(host,op,value);
 if(window.Capacitor?.isNativePlatform?.()){
   const bridge=window.Capacitor.Plugins?.RemoteBridge;
   if(!bridge) throw Error('Native remote bridge unavailable.');
   return await bridge.command({host,op,value:value==null?'':String(value)});
 }
 const hosted=location.hostname==='scizzey-yt.github.io';
 let r;try{r=await fetch((hosted?'http://127.0.0.1:4173':'')+'/api/roku',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host,op,value})})}
 catch(e){throw Error(hosted?'Open the Windows app on this PC and allow local network access in your browser.':e.message)}
 const data=await r.json();if(!r.ok)throw Error(data.error||'Connection failed');return data;
}
async function send(key){
 if(!selected){go('devices');return}
 try{await request('key',key);connected=true;}catch(e){connected=false;toast('Could not send: '+e.message)}
}
const head=(k,t,d)=>'<div class="intro"><div class="eyebrow">'+k+'</div><h1>'+t+'</h1><p>'+d+'</p></div>';
function remote(){
 return head('CONTROL CENTER','Your remote','A focused control surface for your living room.')+
 (prefs.holiday!==false?'<section class="holiday-hero"><div><span class="season-tag">✦ HOLIDAY EDITION</span><h2>Winter control room</h2><p>Real Roku controls, ready for your living room.</p><button class="hero-action" data-go="devices">Manage connection <span>→</span></button></div><img src="holiday-scene.svg" alt="Snowy Christmas tree and remote illustration"></section>':'')+
 '<div class="dashboard"><section class="card remote-card"><div class="cardhead"><h2>Remote control</h2><span class="tag">'+(connected?'LIVE':'OFFLINE')+'</span></div><div class="remote-face">'+
 '<div class="row">'+button('Home','Home','home')+button('Power','Power','power','square power')+'</div>'+
 '<div class="pad"><span></span>'+button('Up','Up','up','')+'<span></span>'+button('Left','Left','left','')+button('Select','OK',null,'ok')+button('Right','Right','right','')+'<span></span>'+button('Down','Down','down','')+'<span></span></div>'+
 '<div class="row">'+button('Back','Back','back')+button('InstantReplay','Replay','replay')+button('Info','Info','info')+button('Search','Search','search')+'</div>'+
 '<div class="media">'+button('Rev','Rewind','rev','')+button('Play','Play / pause','play','')+button('Fwd','Fast forward','fwd','')+'</div>'+
 '<div class="sectionline"></div><div class="volume">'+button('VolumeDown','Vol −',null,'')+button('VolumeMute','Mute','mute','')+button('VolumeUp','Vol +',null,'')+'</div>'+(prefs.game?'<div class="media">'+button('A','A',null,'')+button('B','B',null,'')+'</div>':'')+'</div></section>'+
 '<div class="stack"><section class="card"><div class="cardhead"><h2>Device status</h2>'+icon('tv')+'</div><div class="statusbox"><div class="tileicon">'+icon('tv')+'</div><div><h3>'+esc(connected?(current()?.name||'Roku'):'Not connected')+'</h3><div class="small">'+(connected?'Connected to Roku':selected?'Saved Roku · reconnect to control':'Add your Roku to enable controls')+'</div></div></div><button class="primary wide" data-go="devices">'+(connected?'Manage devices':'Connect a Roku')+'</button></section>'+
 '<section class="card"><h2>Quick access</h2><p>Jump straight to the controls you need.</p><div class="quickgrid">'+[['channels','grid','Channels'],['inputs','input','TV inputs'],['keyboard','keyboard','Keyboard'],['settings','settings','Settings']].map(([p,i,l])=>'<button data-go="'+p+'">'+icon(i)+l+'</button>').join('')+'</div>'+((pins[selected]||[]).length?'<div class="sectionline"></div><h3>Pinned channels</h3><div class="quickgrid">'+pins[selected].map(a=>'<button data-launch="'+esc(a.id)+'">'+icon('grid')+esc(a.name)+'</button>').join('')+'</div>':'')+'</section>'+
 '<section class="card"><div class="eyebrow">CONTROL TIPS</div><p>Use arrow keys to navigate, Enter to select, and Escape to go back. Your TV and this device should share a network.</p></section></div></div>';
}
function devicesPage(){return head('CONNECTIONS','Your devices','Connect a Roku on the same network to start controlling it.')+
 bridgeCard()+
 '<section class="card"><h2>Add a Roku</h2><p>On your Roku, open Settings → Network → About to find its IP address. Allow mobile control under Settings → System → Advanced system settings.</p>'+
 '<form id="addDevice" class="form"><label>Device name<input name="name" placeholder="Living room" maxlength="40" required></label><label>Local IPv4 address<input name="host" placeholder="192.168.1.50" inputmode="decimal" required></label><button class="primary">Connect & save</button></form></section>'+
 '<section class="card" style="margin-top:18px"><h2>Saved devices</h2><div class="list">'+(devices.length?devices.map(d=>'<div class="listitem"><div class="tileicon">'+icon('tv')+'</div><div class="grow"><h3>'+esc(d.name)+'</h3><div class="small">'+esc(d.host)+(d.host===selected?' · Selected':'')+'</div></div><button data-select="'+esc(d.host)+'">Use</button><button data-remove="'+esc(d.host)+'" aria-label="Remove device">×</button></div>').join(''):'<div class="empty">No saved devices yet.</div>')+'</div></section>'}
function inputsPage(){return head('SOURCE SELECT','TV inputs','Switch inputs on supported Roku TVs.')+'<section class="card"><div class="quickgrid">'+[['InputHDMI1','HDMI 1'],['InputHDMI2','HDMI 2'],['InputHDMI3','HDMI 3'],['InputHDMI4','HDMI 4'],['InputTuner','Live TV'],['InputAV1','AV']].map(([k,l])=>'<button data-key="'+k+'">'+icon('input')+l+'</button>').join('')+'</div><div class="sectionline"></div><h3>Live TV</h3><div class="media">'+button('ChannelDown','Channel −',null,'')+button('ChannelUp','Channel +',null,'')+button('Search','Search','search','')+'</div></section>'}
function keyboardPage(){return head('TEXT ENTRY','Keyboard','Send text to the active on-screen keyboard.')+'<section class="card"><form id="textForm" class="form"><label>Text to send<input name="text" maxlength="200" autocomplete="off" required></label><button class="primary">Send text</button></form><div class="quickgrid">'+button('Backspace','Backspace',null,'')+button('Enter','Enter',null,'')+'</div><p class="hint">Open a text field on your Roku first. Some apps do not accept text entry.</p></section>'}
function channelsPage(){return head('APP LIBRARY','Channels','Browse and launch installed Roku channels.')+'<section class="card"><div class="cardhead"><h2>Installed channels</h2><button data-refresh="1">Refresh</button></div><input class="search" id="filter" placeholder="Search channels" aria-label="Search channels"><div id="channelList" class="channelgrid"></div></section>'}
function channelArt(a){
 const colors=['#7943b7','#bc476d','#287c91','#a05a35','#485ac0'];let n=0;for(const c of a.name)n=(n+c.charCodeAt(0))%colors.length;
 const styles={'Netflix':['#141018','#e83b53','N'],'YouTube':['#df263c','#fff','▶'],'Disney+':['#163981','#d7eaff','D+'],'Hulu':['#15382e','#80f5b5','h'],'Plex':['#24202a','#f8ca63','▶'],'Roku Channel':['#6434a8','#ffe4a6','R']};
 const s=styles[a.name];return '<span class="channel-art" style="background:linear-gradient(145deg,'+(s?s[0]:colors[n])+',#30204a);color:'+(s?s[1]:'#fff')+'">'+(a.icon?'<img alt="" src="'+esc(a.icon)+'">':esc(s?s[2]:a.name.slice(0,2).toUpperCase()))+'</span>';
}
function renderApps(){const el=$('#channelList');if(!el)return;const q=$('#filter').value.toLowerCase();const filtered=apps.filter(a=>a.name.toLowerCase().includes(q));el.innerHTML=filtered.length?filtered.map(a=>'<div class="channel-tile"><button data-launch="'+esc(a.id)+'">'+channelArt(a)+'<br>'+esc(a.name)+'</button><button data-pin="'+esc(a.id)+'">'+((pins[selected]||[]).some(p=>p.id===a.id)?'Unpin':'Pin shortcut')+'</button></div>').join(''):'<div class="empty">No channels to display. Connect a Roku and refresh.</div>'}
async function loadApps(){if(!selected){apps=[];renderApps();return}try{const host=selected,r=await request('apps');const doc=new DOMParser().parseFromString(r.xml,'application/xml');apps=[...doc.querySelectorAll('app')].map(e=>({id:e.getAttribute('id'),name:e.textContent}));renderApps();const list=[...apps];let i=0;await Promise.all(Array.from({length:3},async()=>{while(i<list.length&&selected===host){const a=list[i++];try{const r=await request('icon',a.id,host);if(r.icon?.startsWith('data:image/'))a.icon=r.icon}catch{}}}));if(selected===host)renderApps()}catch(e){toast(e.message)}}
function settingsPage(){return head('PREFERENCES','Settings','Customize your remote workspace.')+'<section class="card"><h2>Appearance & sound</h2><div class="settingsrow"><div><h3>Christmas theme</h3><div class="small">Festive purple, gold and winter artwork.</div></div><input aria-label="Christmas theme" type="checkbox" data-pref="holiday" '+(prefs.holiday!==false?'checked':'')+'></div><div class="settingsrow"><div><h3>Falling snow</h3><div class="small">Animate snowfall in the holiday theme.</div></div><input aria-label="Falling snow" type="checkbox" data-pref="snow" '+(prefs.snow!==false?'checked':'')+'></div><div class="settingsrow"><div><h3>Sound effects</h3><div class="small">Play a soft sound when using controls.</div></div><input aria-label="Sound effects" type="checkbox" data-pref="sound" '+(prefs.sound!==false?'checked':'')+'></div><div class="settingsrow"><div><h3>Light theme</h3><div class="small">Use a brighter workspace.</div></div><input type="checkbox" data-pref="light" '+(prefs.light?'checked':'')+'></div><div class="settingsrow"><div><h3>Compact remote</h3><div class="small">Hide the side cards on the remote page.</div></div><input type="checkbox" data-pref="compact" '+(prefs.compact?'checked':'')+'></div><div class="settingsrow"><div><h3>Game controls</h3><div class="small">Show A and B on the remote.</div></div><input type="checkbox" data-pref="game" '+(prefs.game?'checked':'')+'></div><button class="wide" data-key="FindRemote">Find my remote</button><p class="hint">F8 toggles compact mode.</p></section><section class="card" style="margin-top:18px"><h2>Compatibility</h2><p>Roku devices are supported through the local control API. Volume, power and inputs depend on your hardware.</p></section>'}
function aboutPage(){return head('PROJECT','About','The Best Universal Remote · Holiday Edition')+'<section class="card about-card"><img src="icon.svg" alt="Remote logo"><h2>Created by Talha</h2><p>Made by a teen developer with a little help from AI.</p><p>Independent project. Roku is a trademark of Roku, Inc.</p><button class="wide" data-snow="1">Send a little snow</button></section>'}
function castPage(){return head('NATIVE TOOLS','Screen sharing','Choose a sharing option for this device.')+
 '<section class="card"><div class="cardhead"><h2>Cast to a TV</h2>'+icon('cast')+'</div><p>Open your system display controls to choose a compatible wireless display. Availability depends on your operating system and TV.</p><button class="primary wide" data-cast-settings="1">Open display controls</button></section>'+
 (desktop?'<section class="card" style="margin-top:18px"><h2>Share PC screen to a phone</h2><p>Choose a screen or window. Open the generated viewer link on a phone connected to the same network. Anyone with the link can view the shared screen until you stop.</p><button class="primary wide" data-sources="1">Choose screen or window</button><div id="sources" class="list"></div><div id="shareStatus"></div></section>':'');}
async function stopCapture(){if(captureTimer)clearInterval(captureTimer);captureTimer=null;if(captureStream)captureStream.getTracks().forEach(t=>t.stop());captureStream=null;if(desktop)await window.desktopRemote.stop();}
async function chooseSources(){try{const list=await window.desktopRemote.sources();const el=$('#sources');el.innerHTML=list.map(s=>'<button class="listitem" data-source="'+esc(s.id)+'"><img alt="" style="width:95px;border-radius:6px" src="'+esc(s.thumbnail)+'"><span>'+esc(s.name)+'</span></button>').join('')}catch(e){toast(e.message)}}
async function startCapture(id){try{
 await stopCapture();
 captureStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{mandatory:{chromeMediaSource:'desktop',chromeMediaSourceId:id,maxWidth:1280,maxHeight:720,maxFrameRate:8}}});
 const v=document.createElement('video');v.srcObject=captureStream;v.muted=true;await v.play();
 const urls=await window.desktopRemote.start();const c=document.createElement('canvas'),ctx=c.getContext('2d');
 captureTimer=setInterval(()=>{if(!v.videoWidth)return;c.width=Math.min(960,v.videoWidth);c.height=Math.round(c.width*v.videoHeight/v.videoWidth);ctx.drawImage(v,0,0,c.width,c.height);window.desktopRemote.frame(c.toDataURL('image/jpeg',.65))},180);
 captureStream.getVideoTracks()[0].onended=()=>stopCapture();
 $('#shareStatus').innerHTML='<div class="hint">Sharing live. Open on your phone:<div class="small" style="overflow-wrap:anywhere">'+urls.map(esc).join('<br>')+'</div></div><button class="wide" data-stop-share="1">Stop sharing</button>';
 $('#sources').innerHTML='';
 }catch(e){await stopCapture();toast('Sharing failed: '+e.message)}}
if(desktop||android){const nav=$('#nav');const b=document.createElement('button');b.dataset.page='cast';b.innerHTML=icon('cast')+' Screen sharing';nav.appendChild(b)}

let bridgeStatus='unknown';
const hostedWeb=location.hostname==='scizzey-yt.github.io';
async function checkBridge(){
 if(!hostedWeb||desktop||android){bridgeStatus='online';return true}
 bridgeStatus='checking';paintBridge();
 try{
  const r=await fetch('http://127.0.0.1:4173/health',{signal:AbortSignal.timeout(15000),cache:'no-store'});
  if(!r.ok)throw Error('Unavailable');
  bridgeStatus='online';paintBridge();return true;
 }catch{bridgeStatus='offline';paintBridge();return false}
}
function bridgeMessage(){
 if(!hostedWeb||desktop||android)return 'Local control is available.';
 return ({unknown:'Open the Windows app, then check the connection.',checking:'Checking the Windows companion…',online:'Windows companion is ready.',offline:'Companion not found. Open the Windows app on this PC and try again.'})[bridgeStatus];
}
function paintBridge(){
 document.querySelectorAll('[data-bridge-message]').forEach(e=>{e.textContent=bridgeMessage();e.dataset.state=bridgeStatus});
}
function bridgeCard(){
 if(!hostedWeb||desktop||android)return '';
 return '<section class="bridge-card"><div class="bridge-icon">'+icon('cast')+'</div><div class="bridge-copy"><div class="eyebrow">WEB CONNECTION</div><h2>Connect the Windows companion</h2><p data-bridge-message aria-live="polite" data-state="'+bridgeStatus+'">'+esc(bridgeMessage())+'</p><div class="bridge-actions"><a class="download-link" href="https://github.com/scizzey-yt/the-best-universal-remote-web/releases/latest/download/TheBestUniversalRemote.exe">Get Windows app ↗</a><button data-check-bridge="1">Check connection</button></div></div></section>';
}

const views={remote,devices:devicesPage,inputs:inputsPage,keyboard:keyboardPage,channels:channelsPage,settings:settingsPage,about:aboutPage,cast:castPage};
function go(p){if(!views[p])return;page=p;$('#content').innerHTML=views[p]();document.querySelectorAll('[data-page]').forEach(e=>e.classList.toggle('active',e.dataset.page===p));updateHeader();if(p==='channels')loadApps();window.scrollTo(0,0)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(prefs.sound!==false)chime();
 if(d.checkBridge){const ok=await checkBridge();toast(ok?'Connection ready':'Open the Windows app and try again.');return}
 if(d.snow)return snowfall();
 if(d.page||d.go)return go(d.page||d.go);
 if(b.id==='deviceSwitch')return go('devices');
 if(d.castSettings){try{if(desktop)await window.desktopRemote.castSettings();else if(android)window.AndroidRemote.castSettings()}catch(e){toast(e.message)}return}
 if(d.sources)return chooseSources();
 if(d.source)return startCapture(d.source);
 if(d.stopShare){await stopCapture();$('#shareStatus').innerHTML='<p>Sharing stopped.</p>';return}
 if(d.key)return send(d.key);
 
 if(d.select){selected=d.select;save('selected',selected);demo=false;connected=false;apps=[];go('remote');try{await request('info');connected=true;go('remote');toast('Connected')}catch(e){toast(e.message)}return}
 if(d.remove){devices=devices.filter(x=>x.host!==d.remove);save('devices',devices);if(selected===d.remove){selected='';save('selected','');demo=false;connected=false}return go('devices')}
 if(d.refresh)return loadApps();
 if(d.pin){const a=apps.find(x=>x.id===d.pin);if(!a||demo)return toast('Connect a Roku to pin channels.');let list=pins[selected]||[];pins[selected]=list.some(x=>x.id===a.id)?list.filter(x=>x.id!==a.id):[...list,a];save('pins',pins);renderApps();return}
 if(d.launch){if(!selected){go('devices');return}try{await request('launch',d.launch);toast('Channel launched')}catch(e){toast(e.message)}}
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='addDevice'){e.preventDefault();const f=new FormData(e.target),host=String(f.get('host')).trim(),name=String(f.get('name')).trim();try{if(hostedWeb&&!(await checkBridge()))throw Error(bridgeMessage());await request('info',null,host);devices=devices.filter(d=>d.host!==host);devices.push({host,name});selected=host;save('devices',devices);save('selected',selected);demo=false;connected=true;apps=[];go('remote');toast('Roku connected')}catch(err){toast(err.message)}}
 if(e.target.id==='textForm'){e.preventDefault();const t=String(new FormData(e.target).get('text'));if(!selected){go('devices');return}try{for(const c of t)await request('literal',c);toast('Text sent')}catch(err){toast(err.message)}}
});
document.addEventListener('input',e=>{if(e.target.id==='filter')renderApps()});
document.addEventListener('change',e=>{if(e.target.dataset.pref){prefs[e.target.dataset.pref]=e.target.checked;save('prefs',prefs);applyPrefs()}});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,textarea'))return;
 if(e.key==='F8'){e.preventDefault();prefs.compact=!prefs.compact;save('prefs',prefs);applyPrefs();go('remote');return}
 const map={ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right',Enter:'Select',Escape:'Back'};
 if(page==='remote'&&map[e.key]&&!(e.key==='Enter'&&e.target.tagName==='BUTTON')){e.preventDefault();send(map[e.key])}
});
const brand=$('.brand');brand.setAttribute('role','button');brand.tabIndex=0;brand.title='Holiday logo';brand.addEventListener('click',logoTap);brand.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();logoTap()}});
const requestedPage=new URLSearchParams(location.search).get('page');
decorate();applyPrefs();go(android?window.AndroidRemote.startPage():requestedPage&&views[requestedPage]&&requestedPage!=='cast'?requestedPage:'remote');
if(selected&&current()){(async()=>{try{if(!(await checkBridge()))return;await request('info');connected=true;if(page==='remote')go('remote');else updateHeader()}catch{connected=false;updateHeader()}})()}
