'use strict';
const select = selector => document.querySelector(selector);
const menu = select('#menu');
const nav = select('nav');
function openMenu(show) {
  nav.classList.toggle('open', show);
  menu.setAttribute('aria-expanded', show);
}
menu.onclick = () => openMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) openMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    openMenu(false);
    menu.focus();
  }
});
function updateNavigation() {
  nav.querySelectorAll('a').forEach(link => {
    if (link.hash === (location.hash || '#home')) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

// Gallery shares the same screenshot selection in the page and the full-size view.
const thumbs = [...document.querySelectorAll('.thumbs button')];
const viewer = select('dialog');
let position = 0;
function showScreen(index) {
  position = (index + thumbs.length) % thumbs.length;
  const current = thumbs[position].querySelector('img');
  for (const image of [select('.cover img'), select('dialog img')]) {
    image.src = current.src;
    image.alt = current.alt;
  }
  thumbs.forEach((item,i) => item.setAttribute('aria-pressed', i === position));
  select('.controls span').textContent = (position+1) + ' / ' + thumbs.length;
}
thumbs.forEach((item,i) => item.onclick = () => showScreen(i));
select('.cover').onclick = () => {
  showScreen(position);
  viewer.showModal();
};
select('.close').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
select('#next').onclick = () => showScreen(position+1);
select('#prev').onclick = () => showScreen(position-1);
viewer.onkeydown = event => {
  if (event.key === 'ArrowRight') showScreen(position+1);
  if (event.key === 'ArrowLeft') showScreen(position-1);
};
let touch;
viewer.ontouchstart = event => {touch = event.touches[0].clientX;};
viewer.ontouchend = event => {
  let dx = event.changedTouches[0].clientX - touch;
  if (Math.abs(dx) > 55) showScreen(position - Math.sign(dx));
};

let noticeTimer;
select('#copyEmail').onclick = async () => {
  const address = select('.email a');
  try {
    await navigator.clipboard.writeText(address.textContent);
    select('#notice').textContent = 'Email address copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    select('#notice').textContent = 'Address selected. Use Copy to save it.';
  }
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => select('#notice').textContent = '', 3200);
};

// Fireflies are decorative. Disable them for reduced-motion users.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (let i=0;i<42;i++) {
    const light = document.createElement('i');
    const size = 1 + Math.floor(Math.random()*3);
    Object.assign(light.style, {
      left: (43 + Math.random()*57) + '%', top: (20 + Math.random()*80) + '%',
      width: size+'px', height:size+'px', animationDelay: -Math.random()*10+'s',
      animationDuration: (4+Math.random()*6)+'s'
    });
    select('.lights').append(light);
  }
}

// Quiet, opt-in synthesized chords with a bell melody. No remote audio or autoplay.
const audioButton = select('#sound');
const Context = window.AudioContext || window.webkitAudioContext;
let audio, timer, bar = 0;
function playBar() {
  const notes = [[50,57,64,66,81,76],[45,52,59,61,76,73],[47,54,61,62,74,78],[43,50,57,59,71,69]][bar++ % 4];
  notes.forEach((note,i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + (i<4 ? i*0.1 : 1+(i-4)*1.5);
    osc.frequency.value = 440 * 2 ** ((note-69)/12);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.linearRampToValueAtTime(i<4 ? .033 : .019,start+(i<4 ? 1.25 : .06));
    gain.gain.exponentialRampToValueAtTime(.0001,start+6);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start+6);
  });
}
function stopMusic() {
  clearInterval(timer);
  if (audio) audio.close();
  audio = null;
  audioButton.setAttribute('aria-pressed','false');
  audioButton.lastElementChild.textContent = 'Sound off';
}
if (Context) {
  audioButton.hidden = false;
  audioButton.onclick = async () => {
    if (audio) return stopMusic();
    try {
      audio = new Context();
      await audio.resume();
      if (!audio) return;
      playBar();
      timer = setInterval(playBar, 4400);
      audioButton.setAttribute('aria-pressed','true');
      audioButton.lastElementChild.textContent = 'Sound on';
    } catch {
      stopMusic();
      audioButton.hidden = true;
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); });
  window.addEventListener('pagehide',stopMusic);
  document.querySelectorAll('a[target="_blank"]').forEach(link => link.addEventListener('click',stopMusic));
}
