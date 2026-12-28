const one = selector => document.querySelector(selector);
const menu = one('#menu');
const toggle = one('#menuBtn');
const language = one('#language');
const original = one('main').innerHTML;
const footer = one('footer').innerHTML;
const countries = {
  ar:'Argentina', au:'Australia', be:'België', 'be-fr':'Belgique', 'be-de':'Belgien',
  br:'Brasil', ca:'Canada', 'ca-fr':'Canada (Français)', cl:'Chile', co:'Colombia',
  dk:'Danmark', de:'Deutschland', es:'España', fi:'Finland', fr:'France', hk:'Hong Kong',
  in:'India', id:'Indonesia', ie:'Ireland', it:'Italia', my:'Malaysia', mx:'México',
  nl:'Nederland', 'nl-en':'Netherlands', nz:'New Zealand', no:'Norge',
  at:'Österreich', pe:'Perú', ph:'Pilipinas', pl:'Polska', pt:'Portugal', ro:'România',
  ch:'Schweiz', sg:'Singapore', za:'South Africa', 'fi-fi':'Suomi', 'ch-fr':'Suisse',
  'ch-it':'Svizzera', se:'Sverige', tr:'Türkiye', uk:'United Kingdom', us:'United States',
  'us-es':'Estados Unidos', vn:'Việt Nam', gr:'Ελλάδα', il:'ישראל', mena:'العالم العربي',
  th:'ประเทศไทย', kr:'대한민국', tw:'台灣', jp:'日本'
};
const slugs = ['sexual-violence','mental-health','self-harm','bullying','lgbt'];
const intro = [
  ['Si tú o alguien que conoces ha experimentado violencia sexual o abuso en una relación, no pienses que no tienes a nadie. Y no fue tu culpa. Existe ayuda disponible todos los días, a cualquier hora. A continuación puedes encontrar información sobre cómo obtener ayuda.', 'If you or someone you know has experienced sexual violence or relationship abuse, you are not alone. It was not your fault. Here are ways to get support.'],
  ['Si tú o alguien que conoces tiene problemas de salud mental y bienestar, hay más personas en esa situación y existe ayuda disponible.', 'If you or someone you know is struggling with mental health, others have been there too. Help is available.'],
  ['Si tú o alguien que conoces piensa en autolesionarse, existe ayuda disponible. Hay más personas en tu situación.', 'If you or someone you know is thinking of self-harm, you are not alone. Help is available.'],
  ['Si alguien te intimida, te humilla o te acosa en línea o en persona, mereces que te escuchen y te ayuden.', 'If someone intimidates, humiliates or harasses you online or in person, you deserve support.'],
  ['Tu identidad merece respeto. Si tienes dudas o te preocupa el rechazo, puedes hablar a tu ritmo y elegir en quién confiar.', 'Your identity deserves respect. If you have questions or fear rejection, you can choose who to trust and when to talk.']
];
// Keep decoded images alive across language and country changes.
const images = new Map();
function imageFor(src){
  if(!images.has(src)){
    const img=new Image();
    img.alt='';
    img.draggable=false;
    img.src=src;
    images.set(src,img);
  }
  return images.get(src);
}
const galleries=new Map();
function mountGallery(slot, paths, prev, next, signal, en){
  const key=JSON.stringify(paths);
  if(!galleries.has(key)){
    const strip=document.createElement('div');
    strip.className='cards';
    const nodes=paths.map(imageFor);
    strip.append(...nodes);
    galleries.set(key,{strip,nodes,position:0});
  }
  const gallery=galleries.get(key);
  const {strip,nodes}=gallery;
  slot.replaceWith(strip);
  strip.setAttribute('aria-label', en?'Posters':'Portadas');
  nodes.forEach((img,i)=>{
    img.alt=img.src.includes('36FD2035')?'El cuerpo':img.src.includes('0CD73E8E')?'The Body':(en?'Poster ':'Portada ')+(i+1);
  });
  prev.parentElement.hidden=!nodes.length;
  if(!nodes.length)return;

  // A buffer on each side makes swipes and arrow navigation circular.
  const buffer=Math.max(4,nodes.length);
  if(strip.children.length===nodes.length){
    const copy=i=>{
      const original=nodes[(i%nodes.length+nodes.length)%nodes.length];
      const img=original.cloneNode();
      img.alt='';
      img.setAttribute('aria-hidden','true');
      return img;
    };
    for(let i=1;i<=buffer;i++){
      strip.prepend(copy(-i));
      strip.append(copy(i-1));
    }
  }
  let step;
  let timer;
  let moving=false;
  const count=nodes.length;
  function align(){
    step=strip.children[1].getBoundingClientRect().left-strip.children[0].getBoundingClientRect().left;
    strip.scrollLeft=(buffer+gallery.position)*step;
  }
  function settle(){
    if(signal.aborted||!step)return;
    moving=false;
    const current=Math.round(strip.scrollLeft/step)-buffer;
    gallery.position=((current%count)+count)%count;
    if(current!==gallery.position)align();
  }
  function move(delta){
    if(!moving)settle();
    const destination=buffer+gallery.position+delta;
    gallery.position=(gallery.position+delta+count)%count;
    if(moving)align();
    else strip.scrollTo({left:destination*step,behavior:reduced.matches?'instant':'smooth'});
    moving=true;
    clearTimeout(timer);
    timer=setTimeout(settle,450);
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  strip.tabIndex=0;
  strip.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      move(e.key==='ArrowLeft'?-1:1);
    }
  };
  strip.addEventListener('scroll',()=>{
    clearTimeout(timer);
    timer=setTimeout(settle,120);
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer));
  window.addEventListener('resize',align,{signal});
  align();
}

const spanishRegions = new Set(['ar','cl','co','es','mx','pe','us-es']);
const defaultLanguage = region => spanishRegions.has(region) ? 'es' : 'en';
let detectedRegion;

function normalizeRegion(region){
  const id=region?.toLowerCase();
  if(id==='gb')return 'uk';
  if(Object.hasOwn(countries,id))return id;
  if(['ae','sa','qa','kw','eg','jo','bh','om','lb','ma','dz','tn','iq'].includes(id))return 'mena';
  return '';
}

async function detectRegion(){
  const abort=new AbortController();
  const timeout=setTimeout(()=>abort.abort(),1500);
  try{
    const response=await fetch('/api/region/',{signal:abort.signal,cache:'no-store'});
    if(response.ok){
      const country=normalizeRegion((await response.json()).country);
      if(country)return country;
    }
  }catch{
    // Static previews and offline visits can use browser regional settings.
  }finally{clearTimeout(timeout)}
  for(const locale of navigator.languages){
    try{
      const country=normalizeRegion(new Intl.Locale(locale).region);
      if(country)return country;
    }catch{}
  }
  return navigator.language.startsWith('es')?'mx':'us';
}

// This is a read-only status. Only the globe opens the language choices.
const indicator=document.createElement('div');
indicator.id='languages';
indicator.setAttribute('role','status');
indicator.setAttribute('translate','no');
indicator.hidden=true;
language.before(indicator);
function updateIndicator(active){
  const native=defaultLanguage(detectedRegion);
  if(native===active){
    indicator.classList.remove('visible');
    indicator.setAttribute('aria-hidden','true');
    if(reduced.matches)indicator.hidden=true;
    return;
  }
  if(indicator.dataset.active===active && indicator.classList.contains('visible'))return;
  indicator.dataset.active=active;
  indicator.innerHTML=[native,active].map((lang,i)=>
    '<span lang="'+lang+'"'+(i?' aria-current="true"':'')+'>'+(lang==='en'?'English':'Español')+'</span>'
  ).join('');
  indicator.hidden=false;
  indicator.removeAttribute('aria-hidden');
  indicator.getBoundingClientRect();
  indicator.classList.add('visible');
}
indicator.addEventListener('transitionend',e=>{
  if(e.propertyName==='opacity'&&!indicator.classList.contains('visible'))indicator.hidden=true;
});

function render() {
  const parts = location.pathname.split('/').filter(Boolean);
  const code = Object.hasOwn(countries,parts[0]) ? parts.shift() : '';
  const base = code ? '/'+code+'/' : '/';
  const page = parts[0] || '';
  const params = new URLSearchParams(location.search);
  const englishDefault = defaultLanguage(code||detectedRegion)==='en';
  const en = ['es','en'].includes(params.get('lang')) ? params.get('lang')==='en' : englishDefault;
  const suffix=en===englishDefault?'':'?lang='+(en?'en':'es');
  const mexico = !code || code==='mx';
  const main = one('main');
  main.innerHTML = original;
  one('footer').innerHTML = footer;
  const cards = one('.cards');
  const [prev,next] = document.querySelectorAll('.controls button');
  const events = {signal:controller.signal};
const labels = ['Sexual Violence & Relationship Abuse','Mental Health & Well-Being','Self-Harm & Suicide','Bullying & Harassment','LGBT'];
const descriptions = [
  'If you are in immediate danger, call 911. It is not your fault. Find a safe place and someone you trust.',
  'If you are facing anxiety, depression, grief or emotional distress, asking for support is a way to care for yourself.',
  'If you or someone nearby might get hurt right now, call 911. Stay with someone you trust.',
  'If safe, keep evidence, block online harassment and tell a trusted adult or your school. Call 911 in immediate danger.',
  'Your identity deserves respect. If you experience discrimination, you can ask for guidance and file a complaint.'
];
const translations = new Map();
function translate(node, english) {
  translations.set(node,[node.innerHTML, english]);
}
translate(one('.hero p'),'Want to talk? If you or someone you know is struggling, you’re not alone.');
document.querySelectorAll('.cats a').forEach((a,i)=>{
  translate(a,labels[i]);
  const section = one(a.hash);
  translate(section.querySelector('h2'),labels[i]);
  translate(section.querySelector('p'),descriptions[i].replace('911','<a href="tel:911">911</a>'));
  const list = section.querySelector('ul');
  translate(list,list.innerHTML.replaceAll('Emergencias','Emergencies').replace('orientación y violencia de género','counseling and gender-based violence').replace('gratis y confidencial','free and confidential').replace('gratis','free').replace(' o 55',' or 55').replace('discriminación','discrimination').replace('Correo','Email').replace('Apoyo emocional','Emotional support'));
});
translate(one('#apoyo h2'),'Find support');
translate(one('#apoyo p'),'If you or someone you know needs support, help is available. Others are facing similar situations. Here are some resources to help you get started.');
translate(one('.visit'),'Visit website');
translate(one('.council'),'Consejo Ciudadano provides free psychological and legal support in Mexico around the clock. Visit its website for official contact options.');
translate(one('.contact h3'),'Website contact');
translate(one('.contact p'),'For feedback about wecouldtalkaboutthis, call <a href="tel:+527442443030">+52 744 244 3030</a> or message us on <a href="https://wa.me/527442443030" rel="noreferrer">WhatsApp</a>.');
translate(one('.contact p:last-child'),'This contact is independent of Consejo Ciudadano and does not handle emergencies. In Mexico, call <a href="tel:911">911</a> in immediate danger.');
document.querySelectorAll('summary').forEach((el,i)=>translate(el,['Privacy and terms of use','Legal notices','Cookie preferences'][i]));
document.querySelectorAll('details p').forEach((el,i)=>translate(el,[
  'This information site has no registration or messaging forms. External services have their own privacy policies.',
  'Independent project. The listed organizations provide the services. This site cannot replace professional care or respond to emergencies. In Mexico, call <a href="tel:911">911</a> in an emergency.',
  'This page sets no cookies and uses no trackers. There are no optional cookies to configure.'
][i]));
translate(one('small'),'© 2026 wecouldtalkaboutthis. All rights reserved.');
translate(one('small:last-child'),'Photography · Unsplash');

function localize(en) {
  document.documentElement.lang = en?'en':'es';
  document.title = 'wecouldtalkaboutthis | '+(en?'Want to talk?':'¿Quieres hablar?');
  for (const [node,values] of translations) node.innerHTML = values[Number(en)];
  toggle.setAttribute('aria-label',en?'Menu':'Menú');
  prev.setAttribute('aria-label',en?'Previous':'Anterior');
  next.setAttribute('aria-label',en?'Next':'Siguiente');
}
localize(en);
const topics = [...document.querySelectorAll('.topic')];
const links = [...document.querySelectorAll('.cats a')];
const index = slugs.indexOf(page);
const home = base+suffix+'#hero';
updateIndicator(en?'en':'es');
document.querySelector('meta[name=description]').content=one('.hero p').textContent;
one('h1').translate=false;

const title = en?'Country and language':'País e idioma';
const pick = page==='countries';
if(pick){
  const requested=new URLSearchParams(location.search).get('topic');
  parts[1]=slugs.includes(requested)?requested:'';
}
one('#jump')?.remove();
if(slugs.includes(page)){
  const jump=document.createElement('a');
  jump.id='jump';
  jump.href='#apoyo';
  jump.setAttribute('aria-label',en?'Find support':'Busca apoyo');
  toggle.after(jump);
}
language.title = title;
language.setAttribute('aria-label',title);
language.onclick = () => {
  const url=new URL(pick ? base+(parts[1]?parts[1]+'/':'') : base+'countries/',location.href);
  if(!pick && page)url.searchParams.set('topic',page);
  if(suffix)url.searchParams.set('lang',en?'en':'es');
  go(url.href);
};
one('#close').setAttribute('aria-label',en?'Close':'Cerrar');
document.querySelectorAll('.logo').forEach(el=>el.href=home);
links.forEach((a,i)=>{
  a.href = base+slugs[i]+'/'+suffix;

});
if(!page){
  const catalog = window.posters || {};
  const paths = catalog[code] || catalog[englishDefault?'us':'mx'] || [];
  mountGallery(cards,paths,prev,next,events.signal,en);
}
one('#menu nav').innerHTML = one('header>.logo').outerHTML+
  '<a href="'+home+'">'+(en?'Home':'Inicio')+'</a>'+one('.cats').innerHTML+
  '<a href="#apoyo">'+one('#apoyo h2').textContent+'</a>';
const items = one('#menu nav').children;
if(!pick) items[index+2].setAttribute('aria-current','page');
else items[items.length-1].remove();
const notice = en?'This website offers information and does not replace professional care. In an emergency, contact local emergency services or visit the nearest emergency department.':'Esta página ofrece información y no sustituye la atención profesional. En una emergencia, comunícate con los servicios de emergencia locales o acude al hospital más cercano.';
one('footer').insertAdjacentHTML('beforeend','<small class="notice">'+notice+'</small>');
if(!mexico){
  one('details:nth-of-type(2) p').textContent = notice;
  one('#apoyo').innerHTML = '<h2>'+one('#apoyo h2').textContent+'</h2><h3>'+countries[code]+'</h3><p>'+notice+'</p><p>'+(en?'Talk to a trusted person or a local health professional.':'Habla con alguien de confianza o con un profesional de salud de tu localidad.')+'</p>';
}
topics.forEach(el=>el.remove());
if(pick){
  document.title = title+' | wecouldtalkaboutthis';
  const target=base+(parts[1]?parts[1]+'/':'');
  const choices=['es','en'].map(lang=>{
    const href=target+((lang==='en')===englishDefault?'':'?lang='+lang);
    return '<a lang="'+lang+'" href="'+href+'" '+((lang==='en')===en?'aria-current="true"':'')+'>'+(lang==='es'?'Español':'English')+'</a>';
  }).join('');
  main.innerHTML = '<div class="language-options">'+choices+'</div><div class="countries">'+Object.entries(countries).map(([id,name])=>
    '<a dir="auto" href="/'+id+'/'+(slugs.includes(parts[1])?parts[1]+'/':'') + '" '+(id===(code||'mx')?'aria-current="true"':'')+'>'+name+'</a>').join('')+'</div>';
} else if(index>=0){
  const topic = topics[index];
  const heading = links[index].textContent;
  document.title = heading+' | wecouldtalkaboutthis';
  const support = one('#apoyo');
  const poster = ['path.jpg','health.jpg','support.jpg','1529156069898-49953e39b3ac.jpg','1517486808906-6ca8b3f04846.jpg'][index];
  const play = en?'Play short guide':'Reproducir guía breve';
  main.innerHTML = '<section class="hero detail"><h1>'+heading+'</h1><p>'+intro[index][+en]+'</p></section>'+
    '<a class="down" href="#guide" aria-label="'+play+'"></a>'+
    '<button id="guide" aria-label="'+play+'" class="'+(index<3?'clip':'')+'"><i></i><span aria-live="polite"></span></button>';
  if(mexico) main.append(topic);
  main.append(support);
  const guide = one('#guide');
  guide.prepend(imageFor('/assets/images/'+poster));
  const lines = [
    intro[index][+en],
    (en?['You can tell someone you trust. What happened was not your fault.','Try saying “I have been struggling. Can we talk?”','Tell someone you trust how you feel and ask them to stay with you.','You can ask a trusted adult to help you report what happened.','You decide when to share your story and who to tell.']:
    ['Puedes contárselo a alguien de confianza. Lo que pasó no fue tu culpa.','Puedes empezar diciendo “Últimamente me cuesta mucho. ¿Podemos hablar?”','Cuéntale cómo te sientes a alguien de confianza y pídele que se quede contigo.','Puedes pedirle a una persona adulta de confianza que te ayude a reportar lo ocurrido.','Tú decides con quién compartir tu historia y cuándo hacerlo.'])[index],
    notice
  ];
  let timer;
  function stop(){
    clearTimeout(timer);
    guide.classList.remove('playing');
    guide.setAttribute('aria-label',play);
    one('#guide span').textContent='';
  }
  function show(n){
    if(n===lines.length) return stop();
    guide.classList.add('playing');
    guide.setAttribute('aria-label',en?'Stop':'Detener');
    one('#guide span').textContent=lines[n];
    timer=setTimeout(()=>show(n+1),Math.max(5500,lines[n].length*58));
  }
  events.signal.addEventListener('abort',()=>clearTimeout(timer));
  guide.onclick=()=>guide.classList.contains('playing')?stop():show(0);
}
}
let controller = new AbortController();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
toggle.onclick = () => {
  menu.showModal();
  toggle.setAttribute('aria-expanded','true');
};
async function dismiss(){
  if(!menu.open) return;
  if(!reduced.matches) await menu.animate([{opacity:1},{opacity:0,transform:'translateY(-12px)'}],{duration:175,fill:'none'}).finished;
  menu.close();
  toggle.setAttribute('aria-expanded','false');
}
one('#close').onclick=dismiss;
menu.oncancel=e=>{e.preventDefault();dismiss()};
function route(keep=false){
  document.body.classList.toggle('switching',keep);
  controller.abort();
  controller = new AbortController();
  render();
  if(keep)return;
  const target = document.getElementById(location.hash.slice(1));
  if(target && target!==document.body) target.scrollIntoView({behavior:'instant'});
  else scrollTo({top:0,behavior:'instant'});
}
async function go(url,keep=false){
  const next = new URL(url,location.href);
  if(menu.open) await dismiss();
  if(next.pathname===location.pathname && next.search===location.search){
    if(next.href!==location.href) history.pushState(null,'',next);
    document.getElementById(next.hash.slice(1)||'hero')?.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
    return;
  }
  history.pushState(null,'',next);
  if(keep){
    const y=scrollY;
    route(true);
    scrollTo(0,y);
    return;
  }
  if(document.startViewTransition && !reduced.matches) document.startViewTransition(()=>route());
  else route();
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.origin!==location.origin) return;
  e.preventDefault();
  go(a.href);
});
window.onpopstate=()=>{
  if(menu.open)menu.close();
  toggle.setAttribute('aria-expanded','false');
  route();
};
// Keep direct links equivalent to the folder routes.
if(location.pathname.endsWith('/index.html')){
  history.replaceState(null,'',location.pathname.slice(0,-10)+location.search+location.hash);
}
const legacy = ['#violencia','#salud','#autolesion','#acoso','#lgbt'].indexOf(location.hash);
if(legacy>=0) {
  const region=location.pathname.split('/')[1];
  const prefix=Object.hasOwn(countries,region)?'/'+region+'/':'/';
  history.replaceState(null,'',prefix+slugs[legacy]+'/'+location.search);
}
if(location.pathname==='/'&&!location.hash) history.replaceState(null,'','/'+location.search+'#hero');
async function initialize(){
  document.body.inert=true;
  document.documentElement.classList.add('detecting');
  try{
    detectedRegion=await detectRegion();
    const first=location.pathname.split('/')[1];
    if(!Object.hasOwn(countries,first) && (!first||slugs.includes(first)||first==='countries')){
      history.replaceState(null,'','/'+detectedRegion+location.pathname+location.search+location.hash);
    }
    render();
    if(location.hash && location.hash!=='#hero')document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }finally{
    document.body.inert=false;
    document.documentElement.classList.remove('detecting');
  }
}
initialize();
