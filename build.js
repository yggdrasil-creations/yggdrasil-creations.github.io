/* The page remains usable without animation. All drawings use the live layout. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const home = $('#home');
  const canvas = $('#drawing');
  const ctx = canvas.getContext('2d');
  const replay = $('#replay');
  const palette = $('.palette');
  const swatches = [...palette.children];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = x => (x=clamp(x), x*x*(3-2*x));
  const lerp = (a,b,t) => a+(b-a)*t;
  const colors = ['#60f6d7','#c1a1ff','#ffbf72','#83c5ff','#ff91af'];
  let cancel = null;
  let theme = 0;
  function read(key) {
    try { return sessionStorage.getItem(key); } catch { return null; }
  }
  function remember(key,value) {
    try { sessionStorage.setItem(key,value); } catch {}
  }
  const motion = $('#motion');
  const paused = () => document.documentElement.classList.contains('quiet');
  function setMotion(off) {
    document.documentElement.classList.toggle('quiet',off);
    motion.setAttribute('aria-pressed', String(!off));
    motion.title=off?'Turn page animations on':'Turn page animations off';
    motion.querySelector('span').textContent=off?'Motion off':'Motion on';
    if(off) cancel?.();
    window.dispatchEvent(new Event('studio-motion'));
  }
  setMotion(reduce.matches || read('studioQuiet') === 'yes');
  motion.hidden=false;
  motion.onclick=()=>{
    remember('studioQuiet',paused()?'no':'yes');
    setMotion(!paused());
  };
  function setTheme(i) {
    document.documentElement.dataset.palette = swatches[i].dataset.theme;
    swatches.forEach((el,n) => el.setAttribute('aria-pressed', i === n));
  }
  swatches.forEach((b,i) => {
    b.onclick = () => {
      cancel?.();
      theme=i;
      setTheme(i);
      remember('studioPalette',i);
      if (!paused()) b.animate([{transform:'scale(.7)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],240);
    };
  });
  palette.hidden = false;
  theme = Math.max(0,swatches.findIndex((_,i) => String(i) === read('studioPalette')));
  setTheme(theme);
  if (!ctx || !Element.prototype.animate) return;

  function fit(c,w,h) {
    const r = Math.min(2,devicePixelRatio || 1);
    c.width = Math.round(w*r);
    c.height = Math.round(h*r);
    c.getContext('2d').setTransform(r,0,0,r,0,0);
  }
  // Two staggered edges of each frame are traced by separate colored pointers.
  const arrow = new Path2D('M0 0 L5 19 L9 13 L14 20 L17 18 L12 11 L20 10 Z');
  function pointer(x,y,c,size=1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    ctx.strokeStyle='#071426';
    ctx.lineWidth=2;
    ctx.fillStyle=c;
    ctx.stroke(arrow);
    ctx.fill(arrow);
    ctx.restore();
  }
  function drawLine(x,y,a,b,color) {
    ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
  }
  function play() {
    if (cancel || document.hidden) return;
    const {width:w,height:h,top,left} = home.getBoundingClientRect();
    const compact = w <= 760;
    const scale = compact ? .78 : 1;
    const bounds = el => {
      const r=el.getBoundingClientRect();
      return {x:r.left-left,y:r.top-top,w:r.width,h:r.height};
    };
    const items = ['.brand','nav','.contactBtn','#menu','.intro .kicker','#title strong','#title span','.intro p','.hero .primary','.hero .button:last-child'].map((key,i)=>{
      const el=$(key);
      return {el,...bounds(el),delay:70+(i%4)*75,color:colors[i%colors.length],i};
    }).filter(r=>r.w>0);
    const scene=bounds($('.landscape'));
    const swatchPositions=swatches.map(bounds);
    const title=bounds($('#title'));
    const art=compact ? {x:w*.055,y:scene.y+scene.h*.17,w:w*.89,h:scene.h*.63} :
      {x:w*.535,y:h*.175,w:w*.394,h:h*.626};
    const objects = [...items,{...art,delay:40,color:colors[0],i:10}];
    fit(canvas,w,h);
    home.classList.add('building');
    canvas.hidden=false;
    replay.querySelector('span').textContent='Skip intro';
    const animations=[];
    function animate(el,keys,duration,delay,easing='ease-out') {
      animations.push(el.animate(keys,{fill:'both',duration,delay,easing}));
    }
    let id, timeout;
    const finish = () => {
      cancelAnimationFrame(id);
      clearTimeout(timeout);
      animations.forEach(anim=>anim.cancel());
      home.classList.remove('building','draft');
      replay.querySelector('span').textContent='Replay intro';
      canvas.hidden=true;
      setTheme(theme);
      cancel=null;
    };
    cancel=finish;
    timeout=setTimeout(finish,4800);
    items.forEach(({el,i,delay})=>{
      const heading=i===5 || i===6;
      const start=heading ? 780+(i-5)*150 : 745+delay+i*58;
      animate(el,[{clipPath:'inset(-16% 101% -22% -5%)'},{clipPath:'inset(-16% -5% -22% -5%)'}],
        heading ? 880 : i===7 ? 830 : 550, start,heading ? 'steps(15,end)' : 'ease-out');
    });
    home.classList.add('draft');
    animate($('.landscape'),[
      {opacity:.08,clipPath:'inset(0 0 0 100%)'},
      {opacity:.92,clipPath:'inset(0 0 0 0%)'}
    ],970,970);
    animate($('.landscape'),[
      {filter:'grayscale(1) brightness(.67)'},
      {filter:'grayscale(1) brightness(.86)', offset:.64},
      {filter:'grayscale(0) hue-rotate(0deg)'}
    ],1410,1000);
    animations[animations.length-1].effect.updateTiming({fill:'backwards'});
    animate($('.lights'),[{opacity:0},{opacity:1}],630,2080);
    const start=performance.now();
    let painted=-1;
    function frame(now) {
      const ms=now-start;
      if(ms>3600) return finish();
      if(ms>1810) home.classList.remove('draft');
      ctx.clearRect(0,0,w,h);
      const guides = 1-smooth((ms-1220)/830);
      ctx.globalAlpha=guides;
      ctx.setLineDash([4,6]);
      for (const x of [title.x,art.x+art.w/2,w-title.x]) drawLine(x,0,x,h*smooth(ms/790),'#82c8e170');
      for (const y of [title.y,title.y+title.h,art.y+art.h]) drawLine(0,y,w*smooth(ms/820),y,'#82c8e160');
      ctx.setLineDash([]);
      objects.forEach(({x,y,w:b,h:d,color,delay,i})=>{
        const t=ms-delay;
        if(t<0 || t>2060)return;
        const fly=smooth(t/440);
        const p=smooth((t-380)/580);
        const fade=1-smooth((t-970)/730);
        const ox=w/2+Math.sin(i*2.3)*w*.105,oy=h*.47+Math.cos(i*2.3)*h*.15;
        ctx.globalAlpha=fade*.68;
        ctx.strokeStyle=color;
        ctx.fillStyle=color;
        if(p>0) {
          ctx.strokeRect(x-4,y-3,(b+8)*p,(d+6)*p);
          for(const xx of [x-4,x-4+(b+8)*p]) for(const yy of [y-3,y-3+(d+6)*p]) ctx.fillRect(xx-2,yy-2,4,4);
          if(i===10) {
            drawLine(x,y,x+b*p,y+d*p,color);
            drawLine(x,y+d*p,x+b*p,y,color);
          }
        }
        ctx.globalAlpha=smooth(t/155)*(1-smooth((t-1350)/500));
        const tx=x-4+(b+8)*p,ty=y-3+(d+6)*p;
        const text=smooth((t-970)/610);
        pointer(lerp(ox,tx,fly),lerp(oy,ty,fly)-Math.sin(fly*Math.PI)*46,color,scale);
        if(i>=4)pointer(lerp(w-ox,x+b*((i===5||i===6)?clamp((ms-(780+(i-5)*150))/880):text),fly),lerp(h-oy,y+d*.45,fly)+28*Math.sin(fly*Math.PI),colors[(i+2)%5],scale*.93);
      });
      // One last cursor samples the palette and lands on the visitor's choice.
      const order=[(theme+1)%3,(theme+2)%3,theme];
      if(ms>=1880) {
        ctx.globalAlpha=smooth((ms-1880)/200)*(1-smooth((ms-3160)/360));
        const n=ms<2490?0:ms<2830?1:2;
        const prev=n?swatchPositions[order[n-1]]:{x:art.x+art.w*.46,y:art.y+art.h*.36,w:0,h:0};
        const next=swatchPositions[order[n]];
        const t=smooth(n===0?(ms-1910)/455:(ms-(n===1?2490:2830))/210);
        const x=lerp(prev.x+prev.w/2,next.x+next.w/2,t);
        const y=lerp(prev.y+prev.h/2,next.y+next.h/2,t)-Math.sin(t*Math.PI)*(n?14:72);
        if(t===1 && painted!==n) {
          painted=n;
          setTheme(order[n]);
          swatches[order[n]].animate([{transform:'scale(.75)'},{transform:'scale(1.3)'},{transform:'none'}],280);
        }
        pointer(x,y,'white',1.05);
      }
      ctx.globalAlpha=1;
      id=requestAnimationFrame(frame);
    }
    id=requestAnimationFrame(frame);
  }
  replay.hidden=false;
  replay.onclick=()=>{
    if(cancel) return cancel();
    window.dispatchEvent(new Event('studio-replay'));
    play();
  };
  document.addEventListener('keydown', e=>{if(e.key==='Escape'||e.key==='Tab')cancel?.()});
  home.addEventListener('pointerdown', e=>{if(!replay.contains(e.target))cancel?.()});
  addEventListener('scroll',()=>{if(scrollY>48) cancel?.()},{passive:true});
  let width=innerWidth;
  addEventListener('resize',()=>{if(width!==innerWidth)cancel?.();width=innerWidth;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel?.()});
  reduce.addEventListener('change',()=>setMotion(reduce.matches || read('studioQuiet')==='yes'));
  if(!paused() && !location.hash && !read('studioIntroV3') && scrollY<10){
    remember('studioIntroV3','seen');
    play();
  }

  let treePlaying=false;
  window.addEventListener('studio-tree',()=>{ if(!paused() && !treePlaying) drawTree(); });

  // Rebuild the studio mark from a flock of miniature cursor shapes.
  function drawTree(){
    const c=$('.constellation canvas');
    const context=c.getContext('2d');
    if(!context || !window.Path2D) return;
    const shapes=[...document.querySelectorAll('#tree path')].map(el=>new Path2D(el.getAttribute('d')));
    const pixels=[];
    for(let y=.5;y<34;y++)for(let x=.5;x<36;x++){
      if(!shapes.some(path=>context.isPointInPath(path,x,y)))continue;
      pixels.push({x:(x-18)*3,y:(y-17)*3,angle:Math.random()*Math.PI*2,delay:Math.random()*.48});
    }
    c.hidden=false;
    treePlaying=true;
    const w=c.clientWidth,h=c.clientHeight;
    fit(c,w,h);
    $('.constellation .emblem').style.display='none';
    const start=performance.now();
    function tick(now){
      const t=(now-start)/1700;
      context.clearRect(0,0,w,h);
      context.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--aqua').trim();
      pixels.forEach(({x,y,angle,delay})=>{
        const k=1-smooth((t-delay)/.51);
        const size=.15+k*.25;
        const theta=angle+k*1.3;
        context.save();
        context.translate(w/2+x+k*Math.cos(theta)*w*.5,h/2+y+k*Math.sin(theta)*h*.62);
        context.rotate(k*angle);
        context.scale(size,size);
        context.globalAlpha=1-k*.78;
        context.fill(arrow);
        context.restore();
      });
      if(t<1 && !paused()) requestAnimationFrame(tick);
      else {
        c.hidden=true;
        treePlaying=false;
        $('.constellation .emblem').style.display='';
      }
    }
    requestAnimationFrame(tick);
  }
})();
