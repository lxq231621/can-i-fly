/* The closet stays in IndexedDB; only an explicit weather click makes a network request. */
(() => {
  const $ = (id) => document.getElementById(id);
  const temperature = $('temperature'); const temperatureValue = $('temperature-value');
  const weatherSelect = $('weather-kind'); const status = $('clothing-status');
  const closet = $('closet-list'); const recommendation = $('outfit-result');
  const categoryNames = { top: '上装', outerwear: '外套', bottom: '下装', shoes: '鞋子' };
  const thicknessNames = { light: '薄款夏', regular: '常规春秋', warm: '厚款冬' };
  const samples = [
    { name: '白色基础 T 恤', category: 'top', thickness: 'light', color: '#e6e3dd' },
    { name: '蓝色衬衫', category: 'top', thickness: 'regular', color: '#8fa9c4' },
    { name: '深灰长裤', category: 'bottom', thickness: 'regular', color: '#555860' },
    { name: '橄榄绿夹克', category: 'outerwear', thickness: 'regular', color: '#7e8268' },
    { name: '海军蓝厚外套', category: 'outerwear', thickness: 'warm', color: '#33425c' },
    { name: '白色休闲鞋', category: 'shoes', thickness: 'regular', color: '#dfdfdf' }
  ];
  let clothes = []; let previousSignature = ''; const renderedUrls = [];
  const randomChoice = (items) => items[Math.floor(Math.random() * items.length)];
  const say = (message) => { status.textContent = message; };

  async function seedSamplesIfNeeded() {
    const cleared = await LocalData.db.get('settings', 'wardrobe-demo-cleared');
    const current = await LocalData.db.all('wardrobe');
    if (current.length === 0 && !cleared) {
      for (const item of samples) await LocalData.db.add('wardrobe', { ...item, demo: true, createdAt: Date.now(), image: null });
    }
  }

  function clearRenderedUrls() { while (renderedUrls.length) URL.revokeObjectURL(renderedUrls.pop()); }
  function createClothingVisual(item, className = 'clothing-swatch') {
    if (item.image instanceof Blob) {
      const image = document.createElement('img'); image.className = `${className} clothing-image`; image.alt = '';
      const url = URL.createObjectURL(item.image); renderedUrls.push(url); image.src = url; return image;
    }
    const swatch = document.createElement('div'); swatch.className = className; swatch.style.backgroundColor = /^#[0-9a-f]{6}$/i.test(item.color || '') ? item.color : '#dedee2';
    swatch.setAttribute('aria-hidden', 'true'); return swatch;
  }

  async function renderCloset() {
    clearRenderedUrls(); clothes = await LocalData.db.all('wardrobe');
    const visible = clothes.filter((item) => !item.meta).sort((a, b) => a.id - b.id);
    $('wardrobe-count').textContent = `${visible.length} 件`;
    closet.replaceChildren();
    for (const item of visible) {
      const card = document.createElement('article'); card.className = 'closet-item';
      card.append(createClothingVisual(item));
      const info = document.createElement('div'); info.className = 'closet-item-info';
      const name = document.createElement('strong'); name.textContent = item.name || categoryNames[item.category] || '我的衣服';
      const detail = document.createElement('span'); detail.textContent = `${categoryNames[item.category] || '衣物'} · ${thicknessNames[item.thickness] || '常规春秋'}${item.demo ? ' · 示例' : ''}`;
      info.append(name, detail);
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn btn-quiet'; remove.textContent = '删除'; remove.addEventListener('click', async () => { await LocalData.db.remove('wardrobe', item.id); await renderCloset(); LocalKit.announce('已从衣橱删除'); });
      card.append(info, remove); closet.append(card);
    }
    renderOutfit();
  }

  function preferredThickness(value) {
    if (value <= 8) return 'warm';
    if (value <= 17) return 'regular';
    if (value <= 25) return 'light';
    return 'light';
  }

  function buildOutfit() {
    const value = Number(temperature.value); const target = preferredThickness(value);
    const select = (category, thickness = target) => {
      const items = clothes.filter((item) => !item.meta && item.category === category);
      const matched = items.filter((item) => item.thickness === thickness);
      return randomChoice(matched.length ? matched : items) || null;
    };
    const chosen = [
      { category: 'top', item: select('top') },
      { category: 'bottom', item: select('bottom') },
      { category: 'shoes', item: select('shoes') }
    ];
    const needsOuter = value <= 18 || weatherSelect.value === 'windy' || weatherSelect.value === 'rainy';
    if (needsOuter) chosen.splice(1, 0, { category: 'outerwear', item: select('outerwear', value <= 8 ? 'warm' : target) });
    const items = chosen.filter((entry) => entry.item).map((entry) => entry.item);
    const missing = chosen.filter((entry) => !entry.item).map((entry) => categoryNames[entry.category]);
    return { items, missing, target };
  }

  function renderOutfit() {
    const result = buildOutfit();
    let signature = result.items.map((item) => item.id).join('-');
    if (signature && signature === previousSignature && result.items.length > 1) {
      for (let attempt = 0; attempt < 4 && signature === previousSignature; attempt += 1) {
        const candidate = buildOutfit(); signature = candidate.items.map((item) => item.id).join('-');
        if (signature !== previousSignature) { result.items = candidate.items; result.missing = candidate.missing; }
      }
    }
    if (signature) previousSignature = signature;
    recommendation.replaceChildren();
    if (!result.items.length) {
      const empty = document.createElement('p'); empty.className = 'empty-note'; empty.textContent = '衣橱还没有可搭配的衣物。先拍一件常穿单品，或者稍后再补齐。'; recommendation.append(empty);
    } else {
      const lead = document.createElement('p'); lead.className = 'outfit-lead';
      const weatherText = { sunny: '晴', cloudy: '多云', windy: '有风', rainy: '下雨' }[weatherSelect.value];
      lead.textContent = `${temperature.value}°C · ${weatherText}，今天可以这样穿`; recommendation.append(lead);
      const row = document.createElement('div'); row.className = 'outfit-items';
      for (const item of result.items) {
        const tile = document.createElement('div'); tile.className = 'outfit-item'; tile.append(createClothingVisual(item, 'outfit-swatch'));
        const label = document.createElement('span'); label.textContent = item.name || categoryNames[item.category];
        const type = document.createElement('small'); type.textContent = categoryNames[item.category]; tile.append(label, type); row.append(tile);
      }
      recommendation.append(row);
    }
    const notes = [];
    if (result.missing.length) notes.push(`衣橱暂缺${result.missing.join('、')}，可以先加进常穿单品。`);
    if (weatherSelect.value === 'rainy') notes.push('下雨天尽量避开易湿浅色，出门优先选防水鞋。');
    if (weatherSelect.value === 'windy') notes.push('有风时可加一件外套，注意保暖。');
    $('outfit-missing').textContent = notes.join(' ');
  }

  async function addClothing(file) {
    if (!file) return;
    say('正在压缩照片并保存在本机…');
    try {
      const image = await LocalData.compressImage(file, 480);
      const item = { category: $('clothing-category').value, thickness: $('clothing-thickness').value, name: $('clothing-name').value.trim(), color: image.color, image: image.blob, demo: false, createdAt: Date.now() };
      await LocalData.db.add('wardrobe', item); $('clothing-name').value = ''; $('clothing-photo').value = '';
      say(`已在本机保存 ${image.width} × ${image.height} 缩略图。`); await renderCloset(); LocalKit.announce('衣服已加入本机衣橱');
    } catch (error) { say(error.message || '照片处理失败，请重试。'); LocalKit.announce('衣服没有保存，请重试'); }
  }

  async function downloadBackup() {
    try {
      const current = (await LocalData.db.all('wardrobe')).filter((item) => !item.meta);
      const records = await Promise.all(current.map(async (item) => ({ ...item, image: undefined, imageDataUrl: await LocalData.blobToDataUrl(item.image) })));
      const blob = new Blob([JSON.stringify({ app: 'xqtalento-wardrobe', version: 1, items: records }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'wardrobe-backup.json'; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); LocalKit.announce('衣橱备份已导出');
    } catch (error) { LocalKit.announce('备份导出失败'); }
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (payload.app !== 'xqtalento-wardrobe' || !Array.isArray(payload.items)) throw new Error('这不是电子衣橱备份');
      await LocalData.db.clear('wardrobe');
      for (const item of payload.items) {
        const { id, imageDataUrl, ...rest } = item;
        await LocalData.db.add('wardrobe', { ...rest, image: LocalData.dataUrlToBlob(imageDataUrl), demo: Boolean(rest.demo) });
      }
      await LocalData.db.remove('settings', 'wardrobe-demo-cleared'); await renderCloset(); LocalKit.announce('衣橱备份已导入');
    } catch (error) { LocalKit.announce(error.message || '备份文件无法导入'); }
    finally { $('import-wardrobe').value = ''; }
  }

  function describeWeather(code, wind, precipitation) {
    if (precipitation > 0 || [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'rainy';
    if (wind >= 25) return 'windy';
    if ([1, 2, 3, 45, 48].includes(code)) return 'cloudy';
    return 'sunny';
  }

  async function getCoordinates() {
    const city = $('weather-city').value.trim();
    if (city) {
      const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
      url.search = new URLSearchParams({ name: city, count: '1', language: 'zh', format: 'json' });
      const response = await fetch(url); if (!response.ok) throw new Error('城市查询暂时失败，请改用手动设置。');
      const data = await response.json(); if (!data.results || !data.results.length) throw new Error('没找到这个城市，可检查名字后重试。');
      return { latitude: data.results[0].latitude, longitude: data.results[0].longitude, label: [data.results[0].name, data.results[0].admin1].filter(Boolean).join(' ') };
    }
    if (!navigator.geolocation) throw new Error('此浏览器不支持定位，可输入城市或使用手动模式。');
    const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error('没有取得定位，可输入城市或使用手动模式。')), { timeout: 9000, maximumAge: 300000 }));
    return { latitude: position.coords.latitude, longitude: position.coords.longitude, label: '当前位置' };
  }

  async function fetchWeather() {
    const button = $('fetch-weather'); button.disabled = true; $('weather-status').textContent = '正在查询天气…';
    try {
      const place = await getCoordinates();
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.search = new URLSearchParams({ latitude: String(place.latitude), longitude: String(place.longitude), current: 'temperature_2m,weather_code,wind_speed_10m,precipitation', timezone: 'auto' });
      const response = await fetch(url); if (!response.ok) throw new Error('天气服务暂时不可用，请手动设置温度与天气。');
      const data = await response.json(); if (!data.current || !Number.isFinite(Number(data.current.temperature_2m))) throw new Error('没有收到可用天气数据，请使用手动模式。');
      const rounded = Math.max(-5, Math.min(38, Math.round(data.current.temperature_2m)));
      temperature.value = String(rounded); temperatureValue.value = `${rounded}°C`; temperatureValue.textContent = `${rounded}°C`;
      weatherSelect.value = describeWeather(Number(data.current.weather_code), Number(data.current.wind_speed_10m), Number(data.current.precipitation));
      $('weather-status').textContent = `已更新 ${place.label} 天气；温度超出滑块范围时会限制在 -5°C 至 38°C。`;
      renderOutfit(); LocalKit.announce('天气已更新');
    } catch (error) { $('weather-status').textContent = `${error.message || '天气获取失败'} 手动模式仍可使用。`; }
    finally { button.disabled = false; }
  }

  temperature.addEventListener('input', () => { temperatureValue.value = `${temperature.value}°C`; temperatureValue.textContent = `${temperature.value}°C`; renderOutfit(); });
  weatherSelect.addEventListener('change', renderOutfit); $('refresh-outfit').addEventListener('click', () => { renderOutfit(); LocalKit.announce('已换一套搭配'); });
  $('clothing-photo').addEventListener('change', (event) => addClothing(event.target.files && event.target.files[0]));
  $('fetch-weather').addEventListener('click', fetchWeather); $('clothing-form').addEventListener('submit', (event) => { event.preventDefault(); $('clothing-photo').click(); });
  $('clear-demo').addEventListener('click', async () => {
    const current = await LocalData.db.all('wardrobe');
    for (const item of current.filter((record) => record.demo)) await LocalData.db.remove('wardrobe', item.id);
    await LocalData.db.put('settings', { id: 'wardrobe-demo-cleared', value: true }); await renderCloset(); LocalKit.announce('示意衣物已清空');
  });
  $('export-wardrobe').addEventListener('click', downloadBackup); $('import-wardrobe-button').addEventListener('click', () => $('import-wardrobe').click());
  $('import-wardrobe').addEventListener('change', (event) => importBackup(event.target.files && event.target.files[0]));
  seedSamplesIfNeeded().then(renderCloset).catch(() => { $('wardrobe-count').textContent = '本地存储不可用'; $('clothing-status').textContent = '浏览器未能打开本地衣橱存储，请检查隐私或站点存储设置。'; });
  window.wardrobeTool = Object.freeze({ fetchWeather, getCoordinates, describeWeather, async items() { return LocalData.db.all('wardrobe'); } });
})();
