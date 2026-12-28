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
translate(one('.contact h3'),'Website contact');
translate(one('.contact p'),'For feedback about wecouldtalkaboutthis, call <a href="tel:+527442443030">+52 744 244 3030</a> or message us on <a href="https://wa.me/527442443030" rel="noreferrer">WhatsApp</a>.');
translate(one('.contact p:last-child'),'This contact does not handle emergencies. In Mexico, call <a href="tel:911">911</a> in immediate danger.');
document.querySelectorAll('summary').forEach((el,i)=>translate(el,['Privacy and terms of use','Legal notices','Cookie preferences'][i]));
document.querySelectorAll('details p').forEach((el,i)=>translate(el,[
  'This information site has no registration or messaging forms. External services have their own privacy policies.',
  'Independent project. The listed organizations provide the services. This site cannot replace professional care or respond to emergencies. In Mexico, call <a href="tel:911">911</a> in an emergency.',
  'This page sets no cookies and uses no trackers. There are no optional cookies to configure.'
][i]));
translate(one('small'),'© 2026 Starlight. ALL RIGHTS RESERVED.');

function localize(en) {
  document.documentElement.lang = en?'en':'es';
  for (const [node,values] of translations) node.innerHTML = values[Number(en)];
  toggle.setAttribute('aria-label',en?'Menu':'Menú');
  prev.setAttribute('aria-label',en?'Previous':'Anterior');
  next.setAttribute('aria-label',en?'Next':'Siguiente');
}
const pageLabel=page==='countries'?'País e idioma':one('.cats').children[slugs.indexOf(page)]?.textContent || 'Inicio';
document.title='Recursos de Starlight: '+pageLabel+' | Starlight';
localize(en);
privacyNotice(en);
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
one('#reading-nav')?.remove();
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
const disclaimer = en
  ? 'The organizations and resources listed here are only some of the options available. Starlight does not endorse any particular organization or health professional. '
  : 'Esta lista incluye solo algunas de las organizaciones y recursos disponibles. Starlight no recomienda a ninguna organización ni profesional de la salud en particular. ';
one('footer').insertAdjacentHTML('beforeend','<small class="notice">'+disclaimer+notice+'</small>');
if(!mexico){
  one('details:nth-of-type(2) p').textContent = notice;
  one('#apoyo').innerHTML = '<h2>'+one('#apoyo h2').textContent+'</h2><h3>'+countries[code]+'</h3><p>'+notice+'</p><p>'+(en?'Talk to a trusted person or a local health professional.':'Habla con alguien de confianza o con un profesional de salud de tu localidad.')+'</p>';
}
topics.forEach(el=>el.remove());
if(pick){
  main.innerHTML = '<div class="countries">'+Object.entries(countries).map(([id,name])=>
    '<a dir="auto" href="/'+id+'/'+(slugs.includes(parts[1])?parts[1]+'/':'') + '" '+(id===(code||'mx')?'aria-current="true"':'')+'>'+name+'</a>').join('')+'</div>';
} else if(index>=0){
  const topic = topics[index];
  const heading = links[index].textContent;
  const support = one('#apoyo');
  const poster = ['path.jpg','health.jpg','support.jpg','1529156069898-49953e39b3ac.jpg','1517486808906-6ca8b3f04846.jpg'][index];
  const play = en?'Play short guide':'Reproducir guía breve';
  main.innerHTML = '<section class="hero detail"><h1>'+heading+'</h1><p>'+intro[index][+en]+'</p></section>'+
    '<a class="down" href="#guide" aria-label="'+play+'"></a>'+
    '<button id="guide" aria-label="'+play+'" class="'+(index<3?'clip':'')+'"><i></i><span aria-live="polite"></span></button>';
  if(mexico) main.append(topic);
  main.append(support);
  if(index===0)violenceReading(en,support,mexico?topic:null,events.signal);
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
const closeButton=one('#close');
const menuPanel=one('#menu nav');
closeButton.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M3 16H29"/><path d="M3 16H29"/><path d="M3 16H29"/></svg>';
function positionClose(){
  if(!menu.open)return;
  const rect=toggle.getBoundingClientRect();
  closeButton.style.left=(rect.left+rect.width/2-22)+'px';
  closeButton.style.top=(rect.top+rect.height/2-22)+'px';
}
window.addEventListener('resize',positionClose);
let menuMotion=[];
let closing;
toggle.onclick=()=>{
  if(menu.open)return;
  menu.showModal();
  menuPanel.scrollTop=0;
  positionClose();
  toggle.setAttribute('aria-expanded','true');
  if(reduced.matches)return;
  const timing={duration:590,easing:'cubic-bezier(.37,0,.18,1)',fill:'both'};
  const [upper,middle,lower]=closeButton.querySelectorAll('path');
  const turn=sign=>[
    {transform:'translateY('+(-10*sign)+'px) rotate(0deg)'},
    {transform:'translateY(0) rotate(0deg)',offset:.42},
    {transform:'translateY(0) rotate('+(45*sign)+'deg)',offset:.94},
    {transform:'translateY(0) rotate('+(45*sign)+'deg)'}
  ];
  menuMotion=[
    menuPanel.animate([{transform:'translateY(-100%)'},{transform:'translateY(0)'}],timing),
    closeButton.animate([{color:'#1d1d1c'},{color:'#fff',offset:.12},{color:'#fff'}],timing),
    upper.animate(turn(1),timing),
    middle.animate([{transform:'scaleX(1)',opacity:1},{transform:'scaleX(0)',opacity:0,offset:.42},{opacity:0,transform:'scaleX(0)'}],timing),
    lower.animate(turn(-1),timing)
  ];
};
function dismiss(){
  if(!menu.open)return;
  if(closing)return closing;
  if(reduced.matches||!menuMotion.length)return resetMenu();
  const current=menuMotion;
  for(const animation of current)animation.reverse();
  closing=Promise.allSettled(current.map(animation=>animation.finished)).then(()=>{
    if(menuMotion===current)resetMenu();
  });
  return closing;
}
function resetMenu(){
  menu.close();
  menuMotion.forEach(animation=>animation.cancel());
  menuMotion=[];
  closing=undefined;
  toggle.setAttribute('aria-expanded','false');
}
closeButton.onclick=dismiss;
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
  if(menu.open)resetMenu();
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

// Extra reading and media for the sexual violence page only.
function violenceReading(en, support, topic, signal){
  const t=(es,english)=>en?english:es;
  const film='https://www.youtube.com/watch?v=nBzIFQY95DE';
  const title=t('Sex Education: Temporada 2 | Un poema sobre la escena del autobús','Sex Education: Season 2 | A Poem About the Bus Scene');
  const heading=t('Cosas que debes tener en cuenta','Things to keep in mind');
  const resources=t('Recursos','Resources');
  const cards=[
    [
      t('¿Qué hacer si alguien sufrió una agresión?','What can someone do after an assault?'),
      t('Recuperarse de una agresión o abuso sexual es un proceso diferente para cada persona. No hay un plazo para recuperarse, pero sí recursos que pueden ayudarte a ti o a un ser querido a lidiar con los efectos.','Recovery from sexual assault or abuse is different for everyone. There is no set timeline, but support is available for you or someone you care about.'),
      t('Si puedes, ve a un lugar seguro y busca a alguien de confianza. Puedes pedirle que te acompañe a recibir atención médica. No necesitas contarle todos los detalles para pedir ayuda.','If you can, get to a safe place and reach out to someone you trust. You can ask them to go with you to get medical care. You do not have to share every detail to ask for support.')
    ],[
      t('¿Qué hacer si alguien sufrió un asalto sexual?','How can I respond when someone tells me about a sexual assault?'),
      t('Hablar sobre una agresión sexual es difícil. Para muchas víctimas, la reacción de la primera persona a quien se lo cuentan, a menudo una amistad o un pariente, puede tener un efecto enorme en su recuperación. Aprende cómo puedes ayudar.','Talking about sexual assault is difficult. The response of the first person someone tells, often a friend or relative, can make a big difference to their recovery. Learn how you can help.'),
      t('Puedes decir “Te creo. No fue tu culpa. Gracias por confiar en mí”. Escucha sin pedir explicaciones. Pregunta qué necesita y respeta su ritmo.','Try saying “I believe you. It was not your fault. Thank you for trusting me.” Listen without pressing for details. Ask what they need and let them set the pace.')
    ],[
      t('Cómo entender el abuso en una relación','Understanding relationship abuse'),
      t('El abuso en una relación puede manifestarse de distintas formas. Entender cómo ocurre y reconocer sus señales puede ayudarte a obtener apoyo.','Abuse in a relationship can take many forms. Understanding how it happens and recognizing the signs can help you find support.'),
      t('El abuso puede incluir amenazas, aislamiento, presión sexual o vigilancia de tus mensajes. Tienes derecho a poner límites, mantener tus amistades y pedir apoyo.','Abuse can include threats, isolation, sexual pressure or monitoring your messages. You have the right to set boundaries, keep your friendships and ask for support.')
    ],[
      t('Cómo apoyar a alguien que experimenta abuso en una relación','Supporting someone experiencing relationship abuse'),
      t('Es difícil ver que una amistad o un familiar está sufriendo abuso en su relación. Aquí tienes algunas sugerencias para acompañar a esa persona.','It can be difficult to see a friend or relative experiencing abuse in a relationship. Here are ways to support them.'),
      t('Busca un momento en que puedan hablar en privado. Pregunta qué forma de contacto es segura. Ofrece ayuda concreta, como acompañarle a una cita, sin presionarle para que tome una decisión.','Find a time to speak privately. Ask how to stay in touch safely. Offer practical help, like going to an appointment together, without pushing them to make a decision.')
    ]
  ];
  const links=[
    [t('Sobrevivientes LGBTQ de violencia sexual','LGBTQ survivors of sexual violence'), 'https://rainn.org/sites/default/files/Spanish_RAINN_Trevor%20_How%20to%20Support%20LGBTQ%20Survivors%20of%20Sexual%20Violence%202%20(1).pdf'],
    [t('Señales de alerta en adolescentes','Warning signs in teens'),'https://rainn.org/warning-signs-of-sexual-violence-in-teens/'],
    [t('Qué es el consentimiento','What is consent?'),'https://rainn.org/share-the-facts/consent-101-respect-boundaries-and-building-trust/'],
    [t('Cómo protegerte','Ways to stay safe'),'https://rainn.org/get-informed/prevention/strategies-to-reduce-risk-increase-safety/']
  ];
  const article=([name,body,extra],i)=>`<article><h3 id="read-${i}">${name}</h3><p>${body}</p>
    <details><summary aria-describedby="read-${i}">${t('Más info','More info')}</summary><p>${extra}</p></details></article>`;
  support.insertAdjacentHTML('beforebegin',`<div class="reading">
    <div id="film"><h3><a href="${film}" rel="noreferrer" target="_blank">${title}</a></h3>
      <button id="share-film"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M7 10H4v12h16V10h-3"/></svg>${t('Compartir','Share')}</button>
      <output aria-live="polite"></output></div>
    <section id="considerations"><h2>${heading}</h2>
    <p>${t('Después de una agresión sexual, es difícil saber cómo reaccionar. Puedes tener lesiones físicas o agotamiento emocional, o no saber qué hacer en ese momento. Es posible que necesites atención médica o ayuda emocional, o que estés considerando informar a la policía, pero no sepas por dónde empezar. Aprender más sobre qué acciones tomar después de experimentar violencia sexual puede ayudarte a mantener la calma en un momento difícil.','After a sexual assault, it can be hard to know how to respond. You might feel hurt, exhausted or unsure of what to do. You may need medical care or emotional support, or be thinking about reporting to the police but unsure where to start. Knowing your options can help you take things one step at a time.')}</p>
    ${cards.slice(0,2).map(article).join('')}
    <div id="relationship" hidden>${cards.slice(2).map((c,i)=>article(c,i+2)).join('')}</div>
    <button id="read-more" aria-expanded="false" aria-controls="relationship">${t('Leer más','Read more')}</button></section></div>`);
  if(topic){
    support.querySelector('p').textContent=t('Si tú o alguien que conoces ha experimentado violencia sexual o abuso en una relación, recuerda que no estás a solas. No fue tu culpa. Hay apoyo disponible todos los días, a cualquier hora.','If you or someone you know has experienced sexual violence or relationship abuse, remember you are not alone. It was not your fault. Support is available around the clock.');
    support.querySelector('.contact').before(topic.querySelector('ul'));
    topic.remove();
  }
  support.insertAdjacentHTML('afterend',`<section id="resources" class="reading"><h2>${resources}</h2><p>${t('Busca material adicional de apoyo en los siguientes recursos','Explore these resources for additional support')}</p>
    <ul>${links.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noreferrer">${label}</a></li>`).join('')}</ul></section>`);
  const more=one('#read-more');
  more.onclick=()=>{
    const extra=one('#relationship');
    extra.hidden=!extra.hidden;
    more.setAttribute('aria-expanded',String(!extra.hidden));
    more.textContent=extra.hidden?t('Leer más','Read more'):t('Leer menos','Read less');
    (extra.hidden?more:extra).scrollIntoView({block:extra.hidden?'center':'start',behavior:reduced.matches?'instant':'smooth'});
  };
  one('#share-film').onclick=async()=>{
    const status=one('#film output');
    try{
      if(navigator.share) return await navigator.share({title,url:film});
      await navigator.clipboard.writeText(film);
      status.textContent=t('Enlace copiado','Link copied');
    }catch(error){
      if(error.name!=='AbortError')status.textContent=film;
    }
  };
  const select=document.createElement('select');
  select.id='reading-nav';
  select.setAttribute('aria-label',t('Secciones','Sections'));
  for(const [id,label] of [['guide',t('Guía','Guide')],['film','Sex Education'],['considerations',heading],['apoyo',one('#apoyo h2').textContent],['resources',resources]]){
    select.add(new Option(label,id));
  }
  one('#jump').replaceWith(select);
  select.onchange=()=>go('#'+select.value);
  const sync=()=>{
    const active=[...select.options].reverse().find(o=>document.getElementById(o.value).getBoundingClientRect().top<=innerHeight*.32);
    select.value=active?.value||'guide';
  };
  window.addEventListener('scroll',sync,{signal,passive:true});
  sync();
}

function privacyNotice(en){
  const key='starlight.privacy.closed.v1';
  const t=(es,english)=>en?english:es;
  const title=t('Privacidad y preferencias','Privacy and preferences');
  let bar=one('#privacy-bar');
  if(!bar){
    bar=document.createElement('aside');
    bar.id='privacy-bar';
    try{bar.hidden=localStorage.getItem(key)==='1'}catch{}
    document.body.append(bar);
  }
  bar.setAttribute('aria-label',title);
  bar.innerHTML=`<p>${t('Starlight usa la región aproximada de tu conexión para mostrarte recursos locales. Al cerrar este aviso, guardamos tu elección en este navegador. Puedes cambiarla en','Starlight uses the approximate region of your connection to show local resources. When you close this notice, we save your choice in this browser. You can change it in')} <button class="preferences">${t('Preferencias de cookies','Cookie preferences')}</button>.</p>
    <button class="learn">${t('Más información','Learn more')}</button>
    <button class="dismiss" aria-label="${t('Cerrar aviso','Close notice')}">×</button>`;
  const panel=one('#privacy-panel')||document.createElement('dialog');
  panel.id='privacy-panel';
  panel.setAttribute('aria-labelledby','privacy-title');
  if(!panel.isConnected)document.body.append(panel);
  panel.innerHTML=`<h2 id="privacy-title">${title}</h2>
    <p>${t('El sitio consulta el país aproximado de tu conexión o la configuración regional de tu navegador. No solicita tu ubicación exacta. Puedes elegir otra región con el globo.','The site uses your approximate connection country or browser region. It does not request your precise location. Use the globe to choose another region.')}</p>
    <p>${t('No usamos cookies de publicidad ni de análisis. Guardamos solo la preferencia de este aviso en el almacenamiento local del navegador. Los sitios externos tienen sus propias políticas.','We use no advertising or analytics cookies. We store only your choice for this notice in browser local storage. External sites have their own policies.')}</p>
    <label><input type="checkbox"> ${t('Ocultar el aviso en este navegador','Hide this notice in this browser')}</label>
    <div><button class="cancel">${t('Cancelar','Cancel')}</button><button class="save">${t('Guardar','Save')}</button></div>`;
  function open(){
    panel.querySelector('input').checked=bar.hidden;
    panel.showModal();
  }
  function save(hidden){
    bar.hidden=hidden;
    try{
      if(hidden)localStorage.setItem(key,'1');
      else localStorage.removeItem(key);
    }catch{/* Still honor the choice for this visit. */}
    reserveSpace();
  }
  function reserveSpace(){
    document.documentElement.style.setProperty('--privacy-height',bar.offsetHeight+'px');
  }
  if(!bar.observer){
    bar.observer=new ResizeObserver(reserveSpace);
    bar.observer.observe(bar);
  }
  reserveSpace();
  bar.querySelector('.dismiss').onclick=()=>save(true);
  bar.querySelector('.learn').onclick=bar.querySelector('.preferences').onclick=open;
  panel.querySelector('.cancel').onclick=()=>panel.close();
  panel.querySelector('.save').onclick=()=>{
    panel.close();
    save(panel.querySelector('input').checked);
  };
  one('footer details:last-of-type summary').onclick=e=>{e.preventDefault();open()};
}
