
(function(){
 const sky=document.getElementById('winter-sky');
 if(!sky||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const fragment=document.createDocumentFragment();
 for(let i=0;i<38;i++){
  const flake=document.createElement('span');
  const symbol=i%8===0;
  flake.className='flake'+(symbol?' symbol':'');
  if(symbol)flake.textContent='❄';
  const duration=12+Math.random()*17;
  flake.style.setProperty('--x',(Math.random()*100).toFixed(2)+'%');
  flake.style.setProperty('--size',(symbol?12+Math.random()*9:2+Math.random()*4).toFixed(1)+'px');
  flake.style.setProperty('--opacity',(0.18+Math.random()*.4).toFixed(2));
  flake.style.setProperty('--drift',(-55+Math.random()*110).toFixed(0)+'px');
  flake.style.setProperty('--duration',duration.toFixed(1)+'s');
  flake.style.setProperty('--delay',(-Math.random()*duration).toFixed(1)+'s');
  fragment.appendChild(flake);
 }
 sky.appendChild(fragment);
 document.addEventListener('visibilitychange',()=>document.body.classList.toggle('motion-paused',document.hidden));
})();
