(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const albums = window.albums;
  const photos = albums.flatMap(album => album.photos.map((p, i) => ({...p, album, i})));
  // A five-chapter exhibition, in the photographer’s chosen order. Keep archive IDs and series ordering intact.
  const exhibition = [
    { name:'海湾微光', files:['photo-001','photo-002','photo-008','photo-003'] },
    { name:'日常与香火', files:['photo-015','photo-023','photo-076'] },
    { name:'海上来信', files:['photo-034','photo-040','photo-094'] },
    { name:'秋色与远山', files:['photo-032','photo-044','photo-055','photo-045','photo-047','photo-099','photo-109'] },
    { name:'灯火洛阳', files:['photo-086','photo-087'] }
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
    if (selectedMode) return false;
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
    strip.setAttribute('aria-label', selectedMode ? '首页精选 · ' + selected.length + ' 帧' : current.album.name + '系列');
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
    $('back-to-series').hidden = selectedMode;
    $('capture-line').hidden = selectedMode;
    $('capture-line').textContent = p.settings.filter(value => value && value !== '—').join(' · ');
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
      showAboutPlate(aboutPlateIndex);
      $('about').scrollTop = 0;
    }
  }
  const aboutPlates = [
    {file:'photo-099', label:'山野'},
    {file:'photo-045', label:'日常'},
    {file:'photo-001', label:'灯火'}
  ];
  let aboutPlateIndex = 0;
  function showAboutPlate(index) {
    aboutPlateIndex = index;
    const item = aboutPlates[index];
    const photo = photos.find(p => p.file === item.file);
    const image = $('about-photo');
    image.src = src(photo);
    image.alt = photo.alt;
    image.width = photo.width; image.height = photo.height;
    $('about-image-title').textContent = photo.title;
    $('about-caption').textContent = photo.album.place + ' / ' + photo.album.date;
    $('about-plate-number').textContent = padded(index+1) + ' / ' + padded(aboutPlates.length);
    label($('about-open'), '查看《' + photo.title + '》完整构图');
    $('about-open').onclick = () => { choose(photo,false,false); cleanView(true); };
    [...$('about-choices').children].forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  function updateURL(push = false) {
    const hash = page === 'book' ? (selectedMode ? 'selected/' + current.file : current.file) : page === 'index' && category ? 'index/'+category : page;
    document.title = (page === 'book' ? current.title : page === 'index' ? (albums.find(a => a.id === category)?.name || '影像目录') : '关于画册') + ' · nhzhu.photography';
    if (location.hash === '#'+hash) return;
    try {
      history[push ? 'pushState' : 'replaceState'](null,'','#'+hash);
    } catch { /* Local file viewers may restrict URL updates. */ }
  }
  function route() {
    if ($('information').open) $('information').close();
    const [id,filter] = location.hash.slice(1).split('/');
    category = filter === 'all' || albums.some(a => a.id===filter) ? filter : '';
    const secondary = id === 'index' || id === 'about';
    if (!secondary) selectedMode = !id || id === 'selected';
    const photo = secondary ? current || selected[0] : selectedMode ? selected.find(p => p.file === filter) || selected[0] : photos.find(p => p.file === id);
    showPhoto(photo || (selectedMode ? selected[0] : photos[0]));
    switchPage(id === 'index' || id === 'about' ? id : 'book');
    updateURL();
  }
  function openSeries(album, push = true) {
    category = album.id;
    switchPage('index');
    updateURL(push);
    $('index-title').focus({preventScroll:true});
  }
  function renderIndex() {
    const album = albums.find(a => a.id === category);
    const covers = !category;
    $('index').classList.toggle('series-overview', covers);
    for (const b of $('filters').children) b.setAttribute('aria-pressed',String(b.dataset.album===category));
    $('index-title').textContent = covers ? '系列目录' : album ? album.name : '全部照片';
    $('result-count').textContent = covers ? albums.length : album ? album.photos.length : photos.length;
    $('index-summary').textContent = covers ? '从一张封面开始，走进一组照片。' : album ? '保留画面的原始比例，按拍摄系列慢慢翻看。' : '110 张照片，沿着系列顺序展开。';
    $('series-intro').hidden = !album;
    if (album) {
      $('series-title').textContent = album.title;
      $('series-meta').textContent = album.place + ' / ' + album.date;
      $('series-note').textContent = album.note;
      $('series-start').onclick = () => choose(photos.find(p => p.album === album),false,false);
    }
    const catalog = $('catalog');
    catalog.classList.toggle('series-catalog', covers);
    catalog.classList.toggle('photo-catalog', !covers);
    if (covers) {
      catalog.replaceChildren(...albums.map((album, i) => {
        const photo = photos.find(p => p.album === album && p.file === album.cover) || photos.find(p => p.album === album);
        const tile = make('button','','series-card');
        tile.setAttribute('aria-label', album.name + ' · ' + album.title + ' · ' + album.photos.length + ' 张');
        const mat = make('span','','series-cover');
        const img = new Image();
        img.src = src(photo,true); img.alt = photo.alt;
        img.style.objectPosition = album.coverFocus || photo.focus || '50% 50%';
        img.width = photo.width; img.height = photo.height;
        img.loading = 'lazy'; img.decoding = 'async';
        mat.append(img);
        const label = make('span','','series-card-meta');
        label.append(make('small',padded(i+1) + ' / ' + album.name),make('small',album.photos.length+' 张'));
        tile.append(mat,label,make('span',album.title,'series-card-title'),make('span',album.note,'series-card-note'),make('span','进入系列 ↗','series-card-enter'));
        tile.onclick = () => openSeries(album);
        return tile;
      }));
    } else {
      const items = photos.filter(p => !album || p.album === album);
      catalog.replaceChildren(...items.map(p => {
        const tile = make('button','','tile');
        setCurrent(tile,p.file===current?.file);
        const img = new Image();
        img.loading = 'lazy'; img.decoding = 'async'; img.alt = p.alt;
        img.width = p.width; img.height = p.height; img.src = src(p,true);
        const mat = make('span','','mat'); mat.append(img);
        const legend = make('span',p.title,'legend');
        legend.append(make('small',p.album.place + ' / ' + p.album.date));
        tile.append(mat,legend);
        tile.onclick = () => { choose(p,false,false); $('stage').focus({preventScroll:true}); };
        return tile;
      }));
    }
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
  aboutPlates.forEach((item, i) => {
    const photo = photos.find(p => p.file === item.file);
    const button = make('button','','plate-choice');
    label(button,item.label + ' · ' + photo.title);
    const image = new Image(); image.src = src(photo,true); image.alt = ''; image.decoding = 'async';
    image.width = photo.width; image.height = photo.height;
    button.append(image,make('span',item.label),make('small',padded(i+1)));
    button.onclick = () => showAboutPlate(i);
    $('about-choices').append(button);
  });
  $('archive-note').textContent = albums.length + ' 个系列 / ' + photos.length + ' 张照片';
  for (const album of [{id:'',name:'系列'},{id:'all',name:'全部照片'},...albums]) {
    const filter = make('button',album.name);
    filter.dataset.album = album.id;
    filter.onclick = () => { category = album.id; renderIndex(); updateURL(true); };
    $('filters').append(filter);
    if (!album.id || album.id === 'all') continue;
    const chapter = make('button');
    chapter.append(make('span',album.title),make('small',album.name),make('small',album.photos.length+' 张'));
    chapter.onclick = () => openSeries(album);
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
  $('back-to-series').onclick = () => openSeries(current.album);
  $('index-title').tabIndex = -1;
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
