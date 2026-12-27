const btn=document.getElementById('menuBtn');const menu=document.getElementById('menu');
btn.addEventListener('click',()=>menu.classList.toggle('open'));
menu.addEventListener('click',()=>menu.classList.remove('open'));
