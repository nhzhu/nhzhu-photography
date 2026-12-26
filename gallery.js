(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const albums = window.albums;
  const photos = albums.flatMap(album => album.photos.map((p, i) => ({...p, album, i})));
  // A four-chapter exhibition. Keep archive IDs and series ordering intact.
  const exhibition = [
    { name:'山海之间', files:['photo-099','photo-106','photo-038','photo-094'] },
    { name:'人间片刻', files:['photo-057','photo-062','photo-065','photo-051'] },
    { name:'光落檐间', files:['photo-045','photo-048','photo-023','photo-012'] },
    { name:'灯火归途', files:['photo-034','photo-077','photo-079','photo-001'] }
  ];
  const selected = exhibition.flatMap((chapter, chapterIndex) => chapter.files.map(file => {
    const photo = photos.find(p => p.file === file);
    if (!photo) throw new Error('Missing selected photograph: ' + file);
    return {...photo, chapter:chapter.name, chapterIndex};
  }));
  let selectedMode = true;
  let stripKey = '';
  const sequence = () => selectedMode ? selected : photos.filter(p => p.album === current.album);
  const padded = n => String(n).padStart(2,'0');
  const src = (p, small = false) => 'images/' + p.file + (small ? '-sm' : '') + '.jpg';
  const tabs = ['book','index','about'];
  const label = (b, value) => { b.title = value; b.setAttribute('aria-label', value); };
  const icon = (b, id) => b.querySelector('use').setAttribute('href','#'+id);
  const setCurrent = (b, current, type = 'true') => current ? b.setAttribute('aria-current',type) : b.removeAttribute('aria-current');
  const make = (tag, text, style) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (style) node.className = style;
    return node;
  };
  let current = null;
  let page = 'book', category = '', clean = false;
  let serial = 0, timer = 0, idleTimer = 0, displayed;
  const prefetch = new Image();
  prefetch.fetchPriority = 'low';

  function needsFrame(p) {
    const ratio = innerWidth / innerHeight;
    // Only crop across similar aspect ratios. The coastal cover has a separate phone crop.
    const factor = ratio * p.height / p.width;
    return factor > 1.51 || factor < .66;
  }
  function sizePhoto() {
    if (!current) return;
    const framed = needsFrame(current);
    $('book').classList.toggle('framed',framed);
    if (displayed) displayed.classList.toggle('framed', framed);
  }
  function load(p) { const ticket = ++serial; const canvas = $('canvas'); let thumbFailed = false, fullFailed = false, fullReady = false; $('load-error').hidden = true; const makeSlide = () => { const img = new Image(); img.className = 'slide'; img.alt = p.alt; img.decoding = 'async'; img.style.objectPosition = p.focus || '50% 50%'; return img; }; const fail = () => { if (ticket !== serial || !thumbFailed || !fullFailed) return; canvas.replaceChildren(); $('load-error').hidden = false; play(false); }; const show = img => { if (ticket !== serial) return; displayed = img; sizePhoto(); const old = [...canvas.children]; canvas.append(img); requestAnimationFrame(() => { if (ticket !== serial) { img.remove(); return; } img.classList.add('visible'); old.forEach(node => node.classList.remove('visible')); setTimeout(() => old.forEach(node => node.remove()), 250); }); }; const thumb = makeSlide(); thumb.onload = () => { if (!fullReady) show(thumb); }; thumb.onerror = () => { thumbFailed = true; fail(); }; thumb.src = src(p, true); const full = makeSlide(); full.fetchPriority = 'high'; full.onload = async () => { try { await full.decode(); } catch {} if (ticket !== serial) return; fullReady = true; show(full); if (!navigator.connection?.saveData) { const items = sequence(); prefetch.src = src(items[(items.indexOf(p) + 1) % items.length]); } }; full.onerror = () => { fullFailed = true; fail(); }; full.src = src(p); }   function buildStrip() {
    const strip = $('strip');
    strip.setAttribute('aria-label', selectedMode ? '首页精选 · 十六帧' : current.album.name + '系列');
    strip.replaceChildren();
    for (const p of sequence()) {
      const button = make('button');
      label(button, p.title);
      const thumb = new Image();
      thumb.alt = '';
      thumb.decoding = 'async';
      thumb.src = src(p,true);
      thumb.style.objectPosition = p.focus || 'center';
      button.append(thumb);
      button.onclick = () => choose(p);
      strip.append(button);
    }
    $('count').textContent = padded(sequence().length);
  }
  function showPhoto(p) {
    const key = selectedMode ? 'selected' : p.album.id;
    if (p === current && stripKey === key) return;
    current = p;
    if (stripKey !== key) { stripKey = key; buildStrip(); }
    const position = sequence().indexOf(p);
    $('book').classList.toggle('exhibition', selectedMode);
    $('caption').dataset.kicker = selectedMode ? padded(p.chapterIndex + 1) + ' / ' + p.chapter + ' · SELECTED' : 'FIELD NOTES / ' + p.album.name;
    $('exhibition-note').hidden = !selectedMode;
    $('explore-archive').hidden = !selectedMode;
    $('place').textContent = p.album.place;
    $('date').dateTime = p.album.date.split(' — ')[0].replace('.','-');
    $('date').textContent = p.album.date;
    $('title').textContent = p.title;
    $('now').textContent = padded(position+1);
    $('announce').textContent = (selectedMode ? '首页精选，' + p.chapter : p.album.name) + '，第' + (position+1) + '张，共' + sequence().length + '张。' + p.title + '。' + p.alt;
    [...$('strip').children].forEach((b,i) => setCurrent(b, i===position));
    const activeThumb = $('strip').children[position];
    if (activeThumb) $('strip').scrollTo({left:activeThumb.offsetLeft - $('strip').clientWidth / 2 + activeThumb.offsetWidth / 2, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    $('book').style.setProperty('--tint', ({qingdao:'#182a38',tiantan:'#322721',yonghe:'#293029'})[p.album.id] || '#222');
    load(p);
  }

  function cleanView(value) {
    clean = value;
    $('book').classList.toggle('clean',value);
    $('masthead').hidden = value;
    $('return').hidden = !value;
    label($('stage'), value ? '返回画册' : '查看完整构图');
    if (value) {
      $('stage').focus({preventScroll:true});
      wake();
    } else {
      $('book').classList.remove('idle');
      clearTimeout(idleTimer);
    }
  }
  function wake() {
    if (!clean) return;
    $('book').classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => $('book').classList.add('idle'),2000);
  }
  function play(on) {
    clearInterval(timer);
    timer = on ? setInterval(() => step(1,true), 5500) : 0;
    icon($('autoplay'), on ? 'pause' : 'play');
    label($('autoplay'),on ? '暂停播放' : '自动播放');
    $('autoplay').setAttribute('aria-pressed',String(on));
    $('announce').setAttribute('aria-live',on ? 'off' : 'polite');
  }
  function step(amount, auto = false) {
    if (page !== 'book' || $('information').open) return;
    const items = sequence();
    if (auto && selectedMode && items.indexOf(current) === items.length - 1) { play(false); return; }
    const index = (items.indexOf(current) + amount + items.length) % items.length;
    choose(items[index], auto);
  }
  function choose(p, auto = false, curated = selectedMode) {
    selectedMode = curated;
    if (!auto) play(false);
    if (page !== 'book') switchPage('book');
    showPhoto(p);
    updateURL();
  }
  function switchPage(next) {
    play(false);
    cleanView(false);
    page = next;
    for (const name of tabs) {
      $(name).hidden = name !== page;
      setCurrent($('show-'+name), name===page, 'page');
    }
    document.body.classList.toggle('secondary',page !== 'book');
    if (page === 'index') renderIndex();
    if (page === 'about') {
      const photo = photos.find(p => p.file === 'photo-099') || photos[0];
      $('about-photo').src = src(photo);
      $('about-photo').alt = photo.alt;
      $('about-caption').textContent = photo.title + '  /  ' + photo.album.place + '  /  ' + photo.album.date;
      $('about').scrollTop = 0;
    }
  }
  function updateURL(push = false) {
    const hash = page === 'book' ? (selectedMode ? 'selected/' + current.file : current.file) : page === 'index' && category ? 'index/'+category : page;
    document.title = (page === 'book' ? current.title : page === 'index' ? '作品索引' : '关于画册') + ' · nhzhu.photography';
    if (location.hash === '#'+hash) return;
    try {
      history[push ? 'pushState' : 'replaceState'](null,'','#'+hash);
    } catch { /* Local file viewers may restrict URL updates. */ }
  }
  function route() {
    if ($('information').open) $('information').close();
    const [id,filter] = location.hash.slice(1).split('/');
    category = albums.some(a => a.id===filter) ? filter : '';
    const secondary = id === 'index' || id === 'about';
    if (!secondary) selectedMode = !id || id === 'selected';
    const photo = secondary ? current || selected[0] : selectedMode ? selected.find(p => p.file === filter) || selected[0] : photos.find(p => p.file === id);
    showPhoto(photo || (selectedMode ? selected[0] : photos[0]));
    switchPage(id === 'index' || id === 'about' ? id : 'book');
    updateURL();
  }
  function renderIndex() {
    for (const b of $('filters').children) b.setAttribute('aria-pressed',String(b.dataset.album===category));
    const items = photos.filter(p => !category || p.album.id===category);
    $('result-count').textContent = items.length;
    $('catalog').replaceChildren(...items.map(p => {
      const tile = make('button','','tile');
      setCurrent(tile,p===current);
      const img = new Image();
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = p.alt;
      img.style.objectPosition = p.focus || 'center';
      img.src = src(p,true);
      const mat = make('span','','mat');
      mat.append(img);
      const legend = make('span',p.title,'legend');
      legend.append(make('small',p.album.name));
      tile.append(mat,legend);
      tile.onclick = () => { choose(p, false, false); $('stage').focus({preventScroll:true}); };
      return tile;
    }));
    $('index').scrollTop = 0;
  }
  function showInfo() {
    play(false);
    $('info-title').textContent = current.title;
    $('info-date').textContent = current.album.place + '　/　' + current.album.date;
    document.querySelectorAll('dd').forEach((d,i) => d.textContent = current.settings[i]);
    $('information').showModal();
  }
  function toggleScreen() {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      exit.call(document);
    } else {
      const request = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (request) {
        try { Promise.resolve(request.call(document.documentElement)).catch(() => cleanView(true)); }
        catch { cleanView(true); }
      } else cleanView(!clean);
    }
  }
  function screenChanged() {
    const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
    icon($('fullscreen'),full ? 'collapse' : 'expand');
    label($('fullscreen'),full ? '退出全屏' : '全屏');
    sizePhoto();
  }
  $('archive-note').textContent = albums.length + ' 个系列 / ' + photos.length + ' 张照片';
  for (const album of [{id:'',name:'全部'},...albums]) {
    const filter = make('button',album.name);
    filter.dataset.album = album.id;
    filter.onclick = () => { category = album.id; renderIndex(); updateURL(); };
    $('filters').append(filter);
    if (!album.id) continue;
    const chapter = make('button');
    chapter.append(make('span',album.title),make('small',album.name),make('small',album.photos.length+' 张'));
    chapter.onclick = () => choose(photos.find(p => p.album === album), false, false);
    $('chapters').append(chapter);
  }
  for (const name of tabs) $('show-'+name).onclick = () => {
    if (name === 'book') { choose(selected[0], false, true); return; }
    if (name === page) return;
    if (name === 'index') category = '';
    switchPage(name);
    updateURL(name!=='book');
  };
  $('home').onclick = () => choose(selected[0], false, true);
  $('explore-archive').textContent = '浏览全部 ' + photos.length + ' 张 ↗';
  $('explore-archive').onclick = () => { category = ''; switchPage('index'); updateURL(true); };
  $('original').onclick = () => { $('information').close(); cleanView(true); };
  $('details').onclick = showInfo;
  $('dismiss').onclick = () => $('information').close();
  $('information').onclick = e => {
    if (e.target!==$('information')) return;
    const b=e.target.getBoundingClientRect();
    if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) e.target.close();
  };
  $('fullscreen').onclick = toggleScreen;
  $('autoplay').onclick = () => play(!timer);
  $('back').onclick = () => step(-1);
  $('forward').onclick = () => step(1);
  $('return').onclick = () => cleanView(false);
  $('book').addEventListener('pointermove',wake);
  let start, skipClickUntil=0;
  $('stage').addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button!==0) { start = null; return; }
    start = {x:e.clientX,y:e.clientY};
    $('stage').setPointerCapture(e.pointerId);
  });
  $('stage').addEventListener('pointercancel',() => { start=null; });
  $('stage').addEventListener('pointerup',e => {
    if (!start) return;
    const dx=e.clientX-start.x, dy=e.clientY-start.y;
    start=null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.5) {
      skipClickUntil=performance.now()+320;
      step(dx<0 ? 1 : -1);
    }
  });
  $('stage').onclick = e => {
    if (e.detail && performance.now()<skipClickUntil) return;
    cleanView(!clean);
  };
  document.addEventListener('keydown',e => {
    if (e.ctrlKey || e.altKey || e.metaKey || $('information').open) return;
    if (e.key==='Escape') {
      if (page!=='book') { switchPage('book'); updateURL(); }
      else if (clean) cleanView(false);
      else play(false);
    }
    if (page!=='book') return;
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault(); step(e.key==='ArrowLeft' ? -1 : 1);
    }
    if (e.key.toLowerCase()==='f' && !e.repeat) toggleScreen();
    if (e.key.toLowerCase()==='i' && !e.repeat) showInfo();
    if (e.code==='Space' && (e.target===document.body || e.target===$('stage'))) {
      e.preventDefault();
      if (!e.repeat) play(!timer);
    }
  });
  document.addEventListener('visibilitychange',() => { if(document.hidden) play(false); });
  document.addEventListener('fullscreenchange',screenChanged);
  document.addEventListener('webkitfullscreenchange',screenChanged);
  window.addEventListener('resize',sizePhoto);
  window.addEventListener('hashchange',route);
  route();
})();
