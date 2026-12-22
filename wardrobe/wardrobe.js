/* Closet photos stay in this browser; Open-Meteo is called only after a deliberate click. */
(() => {
  const $ = (id) => document.getElementById(id);
  const temperature = $('temperature'); const temperatureValue = $('temperature-value'); const unitToggle = $('unit-toggle');
  const weatherSelect = $('weather-kind'); const status = $('clothing-status'); const closet = $('closet-list'); const recommendation = $('outfit-result');
  const categoryNames = { top: 'Top', outerwear: 'Outerwear', bottom: 'Bottoms', shoes: 'Shoes' };
  const thicknessNames = { light: 'Light / summer', regular: 'Everyday', warm: 'Warm / winter' };
  const samples = [
    { name: 'White Tee', category: 'top', thickness: 'light', color: '#e6e3dd' },
    { name: 'Sweater', category: 'top', thickness: 'warm', color: '#a79a8d' },
    { name: 'Shirt', category: 'top', thickness: 'regular', color: '#8fa9c4' },
    { name: 'Light Jacket', category: 'outerwear', thickness: 'regular', color: '#7e8268' },
    { name: 'Coat', category: 'outerwear', thickness: 'warm', color: '#33425c' },
    { name: 'Jeans', category: 'bottom', thickness: 'regular', color: '#4d6380' },
    { name: 'Trousers', category: 'bottom', thickness: 'regular', color: '#555860' },
    { name: 'Sneakers', category: 'shoes', thickness: 'regular', color: '#dfdfdf' },
    { name: 'Boots', category: 'shoes', thickness: 'warm', color: '#765d48' }
  ];
  const legacyNames = {
    '白色基础 T 恤': 'White Tee', '蓝色衬衫': 'Shirt', '深灰长裤': 'Trousers',
    '橄榄绿夹克': 'Light Jacket', '海军蓝厚外套': 'Coat', '白色休闲鞋': 'Sneakers'
  };
  let clothes = []; let previousSignature = ''; const renderedUrls = [];
  let unit = navigator.language.toLowerCase().startsWith('en-us') ? 'F' : 'C';
  const randomChoice = (items) => items[Math.floor(Math.random() * items.length)];
  const say = (message) => { status.textContent = message; };
  const celsius = () => unit === 'F' ? (Number(temperature.value) - 32) * 5 / 9 : Number(temperature.value);
  const roundDisplay = (value) => Math.round(unit === 'F' ? value * 9 / 5 + 32 : value);

  function setTemperatureFromCelsius(value) {
    unit = unit || 'C';
    temperature.min = unit === 'F' ? '23' : '-5'; temperature.max = unit === 'F' ? '100' : '38';
    temperature.value = String(Math.max(Number(temperature.min), Math.min(Number(temperature.max), roundDisplay(value))));
    temperatureValue.value = `${temperature.value}°${unit}`; temperatureValue.textContent = temperatureValue.value;
    unitToggle.textContent = `°${unit}`; unitToggle.setAttribute('aria-label', `Switch to °${unit === 'F' ? 'C' : 'F'}`);
  }

  async function seedSamplesIfNeeded() {
    const cleared = await LocalData.db.get('settings', 'wardrobe-demo-cleared');
    if (cleared) return;
    const current = await LocalData.db.all('wardrobe');
    const demoNames = new Set(current.filter((item) => item.demo).map((item) => legacyNames[item.name] || item.name));
    for (const item of samples) {
      if (!demoNames.has(item.name)) await LocalData.db.add('wardrobe', { ...item, demo: true, createdAt: Date.now(), image: null });
    }
  }

  function clearRenderedUrls() { while (renderedUrls.length) URL.revokeObjectURL(renderedUrls.pop()); }
  function createClothingVisual(item, className = 'clothing-swatch') {
    if (item.image instanceof Blob) {
      const image = document.createElement('img'); image.className = `${className} clothing-image`; image.alt = '';
      const url = URL.createObjectURL(item.image); renderedUrls.push(url); image.src = url; return image;
    }
    const swatch = document.createElement('div'); swatch.className = className;
    swatch.style.backgroundColor = /^#[0-9a-f]{6}$/i.test(item.color || '') ? item.color : '#dedee2'; swatch.setAttribute('aria-hidden', 'true'); return swatch;
  }

  async function renderCloset() {
    clearRenderedUrls();
    clothes = (await LocalData.db.all('wardrobe')).filter((item) => !item.meta).map((item) => legacyNames[item.name] ? { ...item, name: legacyNames[item.name] } : item);
    $('wardrobe-count').textContent = `${clothes.length} item${clothes.length === 1 ? '' : 's'}`; closet.replaceChildren();
    for (const item of clothes.sort((a, b) => a.id - b.id)) {
      const card = document.createElement('article'); card.className = 'closet-item'; card.append(createClothingVisual(item));
      const info = document.createElement('div'); info.className = 'closet-item-info';
      const name = document.createElement('strong'); name.textContent = item.name || categoryNames[item.category] || 'Clothing';
      const detail = document.createElement('span'); detail.textContent = `${categoryNames[item.category] || 'Clothing'} · ${thicknessNames[item.thickness] || 'Everyday'}${item.demo ? ' · sample' : ''}`;
      info.append(name, detail);
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn btn-quiet'; remove.textContent = 'Remove';
      remove.addEventListener('click', async () => { await LocalData.db.remove('wardrobe', item.id); await renderCloset(); LocalKit.announce('Removed from your closet'); });
      card.append(info, remove); closet.append(card);
    }
    renderOutfit();
  }

  function preferredThickness(value) { if (value <= 8) return 'warm'; if (value <= 17) return 'regular'; return 'light'; }
  function buildOutfit() {
    const value = celsius(); const target = preferredThickness(value);
    const select = (category, thickness = target) => {
      const items = clothes.filter((item) => item.category === category);
      const matched = items.filter((item) => item.thickness === thickness);
      return randomChoice(matched.length ? matched : items) || null;
    };
    const chosen = [{ category: 'top', item: select('top') }, { category: 'bottom', item: select('bottom') }, { category: 'shoes', item: select('shoes') }];
    const needsOuter = value <= 18 || weatherSelect.value === 'windy' || weatherSelect.value === 'rainy';
    if (needsOuter) chosen.splice(1, 0, { category: 'outerwear', item: select('outerwear', value <= 8 ? 'warm' : target) });
    return { items: chosen.filter((entry) => entry.item).map((entry) => entry.item), missing: chosen.filter((entry) => !entry.item).map((entry) => categoryNames[entry.category]) };
  }

  function renderOutfit() {
    const result = buildOutfit(); let signature = result.items.map((item) => item.id).join('-');
    if (signature && signature === previousSignature && result.items.length > 1) {
      for (let attempt = 0; attempt < 4 && signature === previousSignature; attempt += 1) {
        const candidate = buildOutfit(); signature = candidate.items.map((item) => item.id).join('-');
        if (signature !== previousSignature) { result.items = candidate.items; result.missing = candidate.missing; }
      }
    }
    if (signature) previousSignature = signature;
    recommendation.replaceChildren();
    if (!result.items.length) {
      const empty = document.createElement('p'); empty.className = 'empty-note'; empty.textContent = 'Your closet is ready for its first item. Add a favorite when you are ready.'; recommendation.append(empty);
    } else {
      const labels = { sunny: 'sunny', cloudy: 'cloudy', windy: 'windy', rainy: 'rainy' };
      const lead = document.createElement('p'); lead.className = 'outfit-lead'; lead.textContent = `${temperature.value}°${unit} · ${labels[weatherSelect.value]} — a simple outfit for today`; recommendation.append(lead);
      const row = document.createElement('div'); row.className = 'outfit-items';
      for (const item of result.items) {
        const tile = document.createElement('div'); tile.className = 'outfit-item'; tile.append(createClothingVisual(item, 'outfit-swatch'));
        const label = document.createElement('span'); label.textContent = item.name || categoryNames[item.category];
        const type = document.createElement('small'); type.textContent = categoryNames[item.category]; tile.append(label, type); row.append(tile);
      }
      recommendation.append(row);
    }
    const notes = [];
    if (result.missing.length) notes.push(`Your closet is missing ${result.missing.join(', ')}. Add a few favorites as you go.`);
    if (weatherSelect.value === 'rainy') notes.push('Rainy day: avoid pale fabrics that mark easily and choose waterproof shoes if you have them.');
    if (weatherSelect.value === 'windy') notes.push('A light layer can help on a windy day.');
    $('outfit-missing').textContent = notes.join(' ');
  }

  async function addClothing(file) {
    if (!file) return;
    say('Resizing the photo and saving it on this device…');
    try {
      const image = await LocalData.compressImage(file, 480);
      await LocalData.db.add('wardrobe', { category: $('clothing-category').value, thickness: $('clothing-thickness').value, name: $('clothing-name').value.trim(), color: image.color, image: image.blob, demo: false, createdAt: Date.now() });
      $('clothing-name').value = ''; $('clothing-photo').value = ''; say(`Saved a ${image.width} × ${image.height} thumbnail on this device.`); await renderCloset(); LocalKit.announce('Added to your closet');
    } catch (error) { say(error.message || 'Could not save that photo. Please try again.'); LocalKit.announce('Could not add that item'); }
  }

  async function exportBackup() {
    try {
      const current = (await LocalData.db.all('wardrobe')).filter((item) => !item.meta);
      const items = await Promise.all(current.map(async (item) => ({ ...item, image: undefined, imageDataUrl: await LocalData.blobToDataUrl(item.image) })));
      const blob = new Blob([JSON.stringify({ app: 'xqtalento-wardrobe', version: 1, items }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'closet-backup.json'; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); LocalKit.announce('Closet backup downloaded');
    } catch (error) { LocalKit.announce('Could not export the closet backup'); }
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (payload.app !== 'xqtalento-wardrobe' || !Array.isArray(payload.items)) throw new Error('That file is not a closet backup');
      await LocalData.db.clear('wardrobe');
      for (const item of payload.items) { const { id, imageDataUrl, ...rest } = item; await LocalData.db.add('wardrobe', { ...rest, image: LocalData.dataUrlToBlob(imageDataUrl), demo: Boolean(rest.demo) }); }
      await LocalData.db.remove('settings', 'wardrobe-demo-cleared'); await renderCloset(); LocalKit.announce('Closet backup imported');
    } catch (error) { LocalKit.announce(error.message || 'Could not import that backup'); }
    finally { $('import-wardrobe').value = ''; }
  }

  function describeWeather(code, wind, precipitation) {
    if (precipitation > 0 || [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'rainy';
    if (wind >= 25) return 'windy'; if ([1, 2, 3, 45, 48].includes(code)) return 'cloudy'; return 'sunny';
  }

  async function getCoordinates() {
    const city = $('weather-city').value.trim();
    if (city) {
      const url = new URL('https://geocoding-api.open-meteo.com/v1/search'); url.search = new URLSearchParams({ name: city, count: '1', language: 'en', format: 'json' });
      const response = await fetch(url); if (!response.ok) throw new Error('City lookup is unavailable. You can keep using manual weather.');
      const data = await response.json(); if (!data.results || !data.results.length) throw new Error('No matching city found. Check the name or use manual weather.');
      return { latitude: data.results[0].latitude, longitude: data.results[0].longitude, label: [data.results[0].name, data.results[0].admin1].filter(Boolean).join(', ') };
    }
    if (!navigator.geolocation) throw new Error('Location is not available in this browser. Enter a city or use manual weather.');
    const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error('Location was not shared. Enter a city or keep using manual weather.')), { timeout: 9000, maximumAge: 300000 }));
    return { latitude: position.coords.latitude, longitude: position.coords.longitude, label: 'your location' };
  }

  async function fetchWeather() {
    const button = $('fetch-weather'); button.disabled = true; $('weather-status').textContent = 'Looking up weather…';
    try {
      const place = await getCoordinates(); const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.search = new URLSearchParams({ latitude: String(place.latitude), longitude: String(place.longitude), current: 'temperature_2m,weather_code,wind_speed_10m,precipitation', timezone: 'auto' });
      const response = await fetch(url); if (!response.ok) throw new Error('Weather is unavailable right now. Manual weather still works.');
      const data = await response.json(); if (!data.current || !Number.isFinite(Number(data.current.temperature_2m))) throw new Error('No usable weather came back. Manual weather still works.');
      setTemperatureFromCelsius(data.current.temperature_2m); weatherSelect.value = describeWeather(Number(data.current.weather_code), Number(data.current.wind_speed_10m), Number(data.current.precipitation));
      $('weather-status').textContent = `Updated for ${place.label}.`; renderOutfit(); LocalKit.announce('Weather updated');
    } catch (error) { $('weather-status').textContent = `${error.message || 'Weather lookup failed.'} Manual weather is still available.`; }
    finally { button.disabled = false; }
  }

  setTemperatureFromCelsius(20);
  temperature.addEventListener('input', () => { temperatureValue.value = `${temperature.value}°${unit}`; temperatureValue.textContent = temperatureValue.value; renderOutfit(); });
  unitToggle.addEventListener('click', () => { const value = celsius(); unit = unit === 'F' ? 'C' : 'F'; setTemperatureFromCelsius(value); renderOutfit(); });
  weatherSelect.addEventListener('change', renderOutfit); $('refresh-outfit').addEventListener('click', () => { renderOutfit(); LocalKit.announce('Tried another outfit'); });
  $('clothing-photo').addEventListener('change', (event) => addClothing(event.target.files && event.target.files[0]));
  $('clothing-form').addEventListener('submit', (event) => { event.preventDefault(); $('clothing-photo').click(); });
  $('fetch-weather').addEventListener('click', fetchWeather);
  $('clear-demo').addEventListener('click', async () => {
    const current = await LocalData.db.all('wardrobe'); for (const item of current.filter((record) => record.demo)) await LocalData.db.remove('wardrobe', item.id);
    await LocalData.db.put('settings', { id: 'wardrobe-demo-cleared', value: true }); await renderCloset(); LocalKit.announce('Sample clothes cleared');
  });
  $('export-wardrobe').addEventListener('click', exportBackup); $('import-wardrobe-button').addEventListener('click', () => $('import-wardrobe').click());
  $('import-wardrobe').addEventListener('change', (event) => importBackup(event.target.files && event.target.files[0]));
  seedSamplesIfNeeded().then(renderCloset).catch(() => { $('wardrobe-count').textContent = 'Local storage unavailable'; say('This browser could not open local closet storage. Check its site storage settings.'); });
  window.wardrobeTool = Object.freeze({ fetchWeather, getCoordinates, describeWeather, celsius, get unit() { return unit; }, async items() { return LocalData.db.all('wardrobe'); } });
})();
