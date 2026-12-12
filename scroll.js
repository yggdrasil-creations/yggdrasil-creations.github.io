/* Each element builds in its real place. There is no scroll capture, pinning,
   synthetic scroll or duplicate text. The finished page is the default state. */
(() => {
  'use strict';
  if (!window.IntersectionObserver || !window.Path2D) return;
  const layer = document.createElement('canvas');
  layer.id='ink';
  layer.setAttribute('aria-hidden','true');
  layer.hidden=true;
  document.body.append(layer);
  const ctx=layer.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const progress = document.querySelector('#progress i');
  const colors=['#61f8da','#c9a3ff','#ffbf73','#7ebfff','#ff99c3'];
  const pointer = new Path2D('M0 0 5 19 9 13 14 20 17 18 12 11 20 10Z');
  const clamp = t=>Math.min(1,Math.max(t,0));
  const smooth = t=>(t=clamp(t),t*t*(3-2*t));
  const mix = (a,b,t)=>a+(b-a)*t;
  const disabled=()=>root.classList.contains('quiet');
  const active = new Set();
  const registered = new Map();
  const motions = new WeakMap();
  let width, height, raf=0;
  function size(){
    width=innerWidth; height=innerHeight;
    const dpr=Math.min(1.6,devicePixelRatio||1);
    layer.width=Math.ceil(width*dpr);
    layer.height=Math.ceil(height*dpr);
    layer.style.width=width+'px';
    layer.style.height=height+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function cursor(x,y,color,opacity=1,scale=1,angle=0) {
    if(opacity<.02)return;
    const factor=(width<650?.67:.86)*scale;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(factor,factor);
    ctx.globalAlpha=opacity;
    ctx.fillStyle=color;ctx.strokeStyle='#041126';ctx.lineWidth=2;
    ctx.stroke(pointer);ctx.fill(pointer);
    ctx.restore();
  }
  function line(x1,y1,x2,y2) {
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  // Measure each wrapped line using the actual font, including text inside links.
  function readLines(el,box){
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const range=document.createRange(), lines=[];
    while(walker.nextNode()){
      if(!walker.currentNode.data.trim())continue;
      range.selectNodeContents(walker.currentNode);
      for(const r of range.getClientRects()){
        if(!r.width || r.height<1) continue;
        const top=r.top-box.top, left=r.left-box.left;
        const prev=lines[lines.length-1];
        if(prev && Math.abs(top-prev.top)<3) prev.right=left+r.width;
        else lines.push({left,top,right:left+r.width,bottom:top+r.height});
      }
    }
    return lines;
  }
  function wire(r,p,c,alpha,photo){
    const x=r.left-2, y=r.top-2, w=r.width+4, h=r.height+4;
    const ww=w*p, hh=h*p;
    if (alpha<.02)return;
    ctx.save();
    ctx.fillStyle=ctx.strokeStyle=c;
    ctx.globalAlpha=.31*alpha;
    ctx.setLineDash([4,6]);
    line(x-35,y,x+ww+35,y);
    line(x,y-27,x,y+hh+27);
    line(x+ww,y-22,x+ww,y+hh+22);
    line(x-18,y+hh,x+ww+18,y+hh);
    ctx.setLineDash([]);
    ctx.globalAlpha=.7*alpha;
    ctx.strokeRect(x,y,ww,hh);
    ctx.globalAlpha=.08*alpha;
    ctx.fillRect(x,y,ww,hh);
    if(photo) {
      ctx.globalAlpha=.32*alpha;
      line(x,y,x+ww,y+hh);
      line(x+ww,y,x,y+hh);
      ctx.globalAlpha=.14*alpha;
      for(let u=30;u<ww;u+=30)line(x+u,y,x+u,y+hh);
      for(let u=30;u<hh;u+=30)line(x,y+u,x+ww,y+u);
    }
    ctx.globalAlpha=alpha;
    for(const a of [x,x+ww])for(const b of [y,y+hh])ctx.fillRect(a-2,b-2,4,4);
    ctx.restore();
  }
  function finish(m){
    active.delete(m);
    const el=m.el;
    el.classList.remove('assembling','pencil');
    el.style.removeProperty('clip-path');
    el.style.removeProperty('filter');
    motions.delete(el);
  }
  function render(m,r,now){
    const {el,kind,duration,start,seed,lines}=m;
    const t=clamp((now-start)/duration);
    if(t>=1 || r.bottom<0 || r.top>height+30 || !r.width || document.hidden) {
      finish(m);return;
    }
    const color=colors[seed%colors.length], alt=colors[(seed+2)%colors.length];
    const x=r.left,y=r.top,w=r.width,h=r.height;
    const step=smooth((t-.08)/.31);
    const ink=smooth((t-.31)/.54);
    const opacity=smooth(t/.11)*(1-smooth((t-.79)/.2));
    const fly=smooth(t/.2);
    let px=x+w*ink,py=y+h*.57;
    if(kind==='type' && lines.length) {
      const a=clamp((t-.14)/.74);
      const offset=Math.min(lines.length-.0001,a*lines.length);
      const n=Math.floor(offset), row=lines[n];
      const fraction=Math.floor((offset-n)*65)/65;
      const cut= mix(row.left,row.right+3,fraction);
      const top=n?(row.top+lines[n-1].bottom)/2:-3;
      const bottom=n+1<lines.length?(row.bottom+lines[n+1].top)/2:h+3;
      el.style.clipPath=a>=1?'none':
        'polygon(-3px -3px, 102% -3px,102% '+top+'px,'+cut+'px '+top+'px,'+cut+'px '+bottom+'px,-3px '+bottom+'px)';
      px=x+cut;py=y+row.bottom;
      ctx.save();ctx.globalAlpha=opacity*.42;ctx.strokeStyle=color;
      for(let i=n;i<lines.length;i++){
        const l=lines[i];line(x+(i===n?cut:l.left),y+l.bottom,x+l.right,y+l.bottom);
      }
      ctx.globalAlpha=opacity;ctx.fillStyle=color;
      ctx.fillRect(px,y+row.top,1.5,row.bottom-row.top);
      ctx.restore();
    } else if(kind==='picture'){
      wire(r,step,color,smooth(t/.18)*(1-smooth((t-.41)/.35)),true);
      // A pixel-stepped paint front fills the frame in eight strips.
      const vertices=['-2px -2px'];
      for(let n=0;n<8;n++){
        const slice=clamp((t-.3-(n%3)*.035)/.43);
        const edge=(Math.ceil(slice*32)/32)*101;
        vertices.push(edge+'% '+(n*12.5)+'%', edge+'% '+((n+1)*12.5)+'%');
        if(n===1 || n===6){
          cursor(x+w*edge/100,y+h*(n+.5)/8,colors[(seed+n+1)%5],opacity*smooth((t-.31)/.1),.9);
        }
      }
      el.style.clipPath='polygon('+vertices.join(',')+',-2px 101%)';
      el.style.filter='grayscale('+(1-smooth((t-.60)/.28))+')';
      px=x+w*step;py=y+h*step;
      cursor(x+w*step,y,alt,opacity*(1-smooth((t-.42)/.27)),.95);
    } else {
      const heading=kind==='heading';
      const card=kind==='card';
      const reveal=heading?Math.floor(ink*30)/30:ink;
      wire(r,step,color,smooth(t/.14)*(1-smooth((t-.48)/.32)),false);
      if(heading) el.classList.toggle('pencil',t<.74);
      el.style.clipPath='inset(-7px '+((1-reveal)*102-1)+'% -8px -3px)';
      px=x+w*mix(step,reveal,smooth((t-.26)/.1));
      py=y+h*(t<.3?step:.66);
      cursor(x,y+h*step,alt,opacity*(1-smooth((t-.46)/.23)),.86);
      if(card){
        ctx.save();ctx.strokeStyle=alt;ctx.globalAlpha=.75*opacity;
        line(x+4,y+h*step,x+4+w*ink,y+h*step);ctx.restore();
        cursor(x+w*step,y+h*step,alt,opacity,.84);
      }
    }
    cursor(mix(x+w*.45,px,fly),mix(y-28,py,fly)-Math.sin(fly*Math.PI)*24,color,opacity);
  }
  function tick(now){
    raf=0;
    ctx.clearRect(0,0,width,height);
    const frames=Array.from(active,m=>[m,m.el.getBoundingClientRect()]);
    for(const [m,box] of frames) {
      try { render(m,box,now); } catch {finish(m);}
    }
    if(active.size)raf=requestAnimationFrame(tick);
    else layer.hidden=true;
  }
  function start(el){
    const m=registered.get(el);
    if(!m || m.seen || disabled() || !el.isConnected || document.hidden) return;
    const r=el.getBoundingClientRect();
    if(!r.width || r.bottom<0)return;
    m.seen=true;
    if(m.kind==='logo'){window.dispatchEvent(new Event('studio-tree'));return;}
    if (el.contains(document.activeElement)) return;
    const duration=m.kind==='type'?Math.min(1860,950+el.textContent.length*4):
      m.kind==='picture'?1620:m.kind==='heading'?1260:1090;
    const state={...m,el,start:performance.now()+m.wait,duration,
      lines:m.kind==='type'?readLines(el,r):[]};
    el.classList.add('assembling');
    el.style.clipPath='inset(0 100% 0 0)';
    motions.set(el,state);active.add(state);
    layer.hidden=false;
    if(!raf)raf=requestAnimationFrame(tick);
  }
  let scrolled=scrollY>12;
  function track(el,kind,wait=0){
    if(!el || registered.has(el))return;
    registered.set(el,{kind,wait,seed:registered.size,seen:false});
    observer.observe(el);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target, isIntersecting, boundingClientRect:r} of entries){
      if(!target.isConnected) {observer.unobserve(target);registered.delete(target);continue;}
      if(isIntersecting){
        if(scrolled)start(target);
      }else if(r.top>=innerHeight-1){
        registered.get(target).seen=false;
      }
    }
  },{rootMargin:'0px',threshold:0});
  function gallery(game){
    track(game.querySelector('.cover'),'picture');
    game.querySelectorAll('.thumbs button').forEach((b,i)=>track(b,'card',65*i));
    track(game.querySelector('.kicker'),'label',70);
    track(game.querySelector('h3'),'heading',145);
    game.querySelectorAll('p').forEach((p,i)=>track(p,'type',240+i*140));
    game.querySelectorAll('a').forEach((a,i)=>track(a,'label',250+i*105));
  }
  function register(){
    track(document.getElementById('featured'),'heading');
    document.querySelectorAll('.game').forEach(gallery);
    track(document.querySelector('.gate'),'picture');
    for (const area of ['.news','.story']){
      const box=document.querySelector(area);
      track(box.querySelector('.kicker'),'label');
      track(box.querySelector('h2,h3'),'heading',125);
      box.querySelectorAll('p').forEach((p,i)=>track(p,'type',210+i*145));
      track(box.querySelector('.button'),'label',370);
    }
    track(document.getElementById('about-title'),'heading');
    track(document.querySelector('.studio'),'picture');
    track(document.querySelector('.craft h3'),'heading');
    document.querySelectorAll('.skills article').forEach((b,i)=>track(b,'card',100*(i%4)));
    track(document.querySelector('.constellation'),'logo');
    track(document.querySelector('#contact h2'),'heading',150);
    track(document.querySelector('#contact p'),'type',260);
    track(document.querySelector('.email'),'label',360);
    document.querySelectorAll('footer>*').forEach((el,i)=>track(el,'label',80*i));
  }
  function settle(){
    for(const m of active)finish(m);
    layer.hidden=true;
  }
  function revealVisible(){
    for(const [el,m] of registered){
      if(m.seen)continue;
      const box=el.getBoundingClientRect();
      if(box.top<height && box.bottom>0)start(el);
    }
  }
  function onScroll(){
    progress.style.transform='scaleX('+clamp(scrollY/Math.max(1,root.scrollHeight-innerHeight))+')';
    if(!scrolled && scrollY>12){ scrolled=true;revealVisible(); }
  }
  function skipGroup(e){
    if(!e.target.closest('a,button,input'))return;
    const group=e.target.closest('.game,.profile,.news,.skills,#contact,footer');
    if(!group)return;
    for(const [el,m] of registered){
      if(!group.contains(el))continue;
      if(motions.has(el))finish(motions.get(el));
      m.seen=true;
    }
  }
  register();
  size();onScroll();
  document.addEventListener('games-ready',event=>{
    for(const [el] of registered)if(!el.isConnected){
      observer.unobserve(el);registered.delete(el);
    }
    event.detail.forEach(gallery);
  });
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',()=>{
    if(innerWidth!==width)settle();
    size();onScroll();
  });
  addEventListener('studio-motion',settle);
  addEventListener('studio-replay',()=>{
    settle();scrolled=false;registered.forEach(m=>m.seen=false);
  });
  document.addEventListener('focusin',skipGroup);
  document.addEventListener('pointerdown',skipGroup,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settle()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')settle()});
  document.querySelectorAll('.skills article').forEach(card=>{
    card.addEventListener('pointermove',e=>{
      if(disabled() || e.pointerType!=='mouse')return;
      const box=card.getBoundingClientRect();
      card.style.setProperty('--x',(e.clientX-box.left)+'px');
      card.style.setProperty('--y',(e.clientY-box.top)+'px');
    });
  });
})();
