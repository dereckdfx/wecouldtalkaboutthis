const one = selector => document.querySelector(selector);
const menu = one('#menu');
const toggle = one('#menuBtn');
const language = one('#language');
const cards = one('.cards');
const [prev,next] = document.querySelectorAll('.controls button');

function setMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => setMenu(menu.hidden);
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) {
    setMenu(false);
    toggle.focus();
  }
});

function arrows() {
  prev.disabled = cards.scrollLeft < 2;
  next.disabled = cards.scrollLeft + cards.clientWidth >= cards.scrollWidth - 2;
}
function move(direction) {
  const [first,second] = cards.children;
  cards.scrollBy({left:direction * (second.offsetLeft-first.offsetLeft),
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
prev.onclick = () => move(-1);
next.onclick = () => move(1);
cards.addEventListener('scroll',arrows);
window.addEventListener('resize',arrows);
arrows();

const labels = ['Sexual violence and relationship abuse','Mental health and well-being','Self-harm and suicide','Bullying and harassment','LGBT'];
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
document.querySelectorAll('.cards strong').forEach((el,i)=>translate(el,['Talking helps','You’re not alone','Ask for support'][i]));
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
  menu.innerHTML = one('.cats').innerHTML + '<a href="#apoyo">'+one('#apoyo h2').textContent+'</a>';
  language.title = en?'Español':'English';
  language.setAttribute('aria-label',en?'Cambiar a español':'Switch to English');
  toggle.setAttribute('aria-label',en?'Menu':'Menú');
  prev.setAttribute('aria-label',en?'Previous':'Anterior');
  next.setAttribute('aria-label',en?'Next':'Siguiente');
}
language.onclick = () => localize(document.documentElement.lang==='es');
localize(false);
