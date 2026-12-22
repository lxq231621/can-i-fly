/* Food records and compressed photos stay in this browser's IndexedDB. */
(() => {
  const $ = (id) => document.getElementById(id);
  const defaults = {
    Eggs: [21, 'Fridge'], Milk: [7, 'Fridge'], Spinach: [3, 'Fridge'], 'Chicken Breast': [30, 'Freezer'],
    'Ground Beef': [30, 'Freezer'], 'Greek Yogurt': [7, 'Fridge'], Berries: [4, 'Fridge'], Bread: [5, 'Pantry'],
    Cheese: [14, 'Fridge'], Broccoli: [5, 'Fridge'], Avocado: [4, 'Pantry'], Tofu: [3, 'Fridge'], Leftovers: [2, 'Fridge']
  };
  const legacyNames = { '鸡蛋': 'Eggs', '牛奶': 'Milk', '青菜': 'Spinach', '鸡肉': 'Chicken Breast', '牛肉': 'Ground Beef', '酸奶': 'Greek Yogurt', '面包': 'Bread', '豆腐': 'Tofu', '剩菜': 'Leftovers', '番茄': 'Tomatoes', '土豆': 'Potatoes', '白菜': 'Cabbage', '猪肉': 'Pork', '蘑菇': 'Mushrooms', '洋葱': 'Onions' };
  const englishName = (name) => legacyNames[name] || name || 'Unnamed food';
  const englishLocation = (value) => ({ '冷藏': 'Fridge', '冷冻': 'Freezer', '储藏室': 'Pantry' }[value] || value || 'Fridge');
  let pendingImage = null; let foods = []; let shopping = []; let suggestionsOffset = 0; const renderedUrls = [];
  function dateAfter(days) { const value = new Date(); value.setHours(12, 0, 0, 0); value.setDate(value.getDate() + Number(days)); return LocalData.localDateKey(value); }
  function remainingDays(date) { const today = LocalData.localDateKey(); return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000); }
  function displayDate(date) { return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`)); }
  function getDefault(name) { const known = defaults[englishName(name)] || [5, 'Fridge']; return [...known]; }
  function resetRenderedUrls() { while (renderedUrls.length) URL.revokeObjectURL(renderedUrls.pop()); }
  function makeImage(item) {
    if (!(item.image instanceof Blob)) return null;
    const image = document.createElement('img'); image.className = 'food-thumb'; image.alt = '';
    const url = URL.createObjectURL(item.image); renderedUrls.push(url); image.src = url; return image;
  }
  function statusFor(days) {
    if (days < 0) return ['Expired', 'expired'];
    if (days <= 2) return ['1–2 days', 'soon'];
    if (days <= 5) return ['3–5 days', 'near'];
    return ['Fresh', 'fresh'];
  }
  async function refresh() {
    resetRenderedUrls();
    foods = (await LocalData.db.all('fridge')).sort((a, b) => remainingDays(a.expiryDate) - remainingDays(b.expiryDate));
    shopping = (await LocalData.db.all('shopping')).sort((a, b) => a.createdAt - b.createdAt);
    $('food-count').textContent = `${foods.length} item${foods.length === 1 ? '' : 's'}`;
    $('food-empty').hidden = foods.length > 0;
    const list = $('food-list'); list.replaceChildren(); for (const item of foods) list.append(renderFood(item));
    renderShopping(); renderMeals();
  }
  function renderFood(item) {
    const days = remainingDays(item.expiryDate); const [label, kind] = statusFor(days);
    const card = document.createElement('article'); card.className = 'food-item'; const image = makeImage(item); if (image) card.append(image);
    const main = document.createElement('div'); main.className = 'food-main'; const heading = document.createElement('div'); heading.className = 'food-heading';
    const name = document.createElement('strong'); name.textContent = englishName(item.name);
    const badge = document.createElement('span'); badge.className = `expiry-tag ${kind}`; badge.textContent = days < 0 ? `${label} ${Math.abs(days)}d` : `${label}${days === 0 ? ' · today' : ''}`;
    heading.append(name, badge); const detail = document.createElement('p'); detail.className = 'food-detail'; detail.textContent = `${englishLocation(item.location)} · Use by ${displayDate(item.expiryDate)}`;
    const adjust = document.createElement('div'); adjust.className = 'food-adjust';
    const dateInput = document.createElement('input'); dateInput.type = 'date'; dateInput.value = item.expiryDate; dateInput.setAttribute('aria-label', `${englishName(item.name)} use-by date`);
    const location = document.createElement('select'); location.className = 'select-control'; location.setAttribute('aria-label', `${englishName(item.name)} storage location`);
    for (const value of ['Fridge', 'Freezer', 'Pantry']) { const option = document.createElement('option'); option.value = value; option.textContent = value; option.selected = value === englishLocation(item.location); location.append(option); }
    const save = document.createElement('button'); save.className = 'btn btn-quiet'; save.type = 'button'; save.textContent = 'Save';
    save.addEventListener('click', async () => { if (!dateInput.value) { LocalKit.announce('Choose a date first'); return; } await LocalData.db.put('fridge', { ...item, expiryDate: dateInput.value, location: location.value }); await refresh(); LocalKit.announce('Food details updated'); });
    adjust.append(dateInput, location, save); main.append(heading, detail, adjust); card.append(main);
    const actions = document.createElement('div'); actions.className = 'food-actions';
    const eaten = document.createElement('button'); eaten.className = 'btn btn-quiet'; eaten.type = 'button'; eaten.textContent = 'Eaten'; eaten.addEventListener('click', async () => { await LocalData.db.remove('fridge', item.id); await refresh(); LocalKit.announce('Removed from your fridge'); });
    const addBuy = document.createElement('button'); addBuy.className = 'btn btn-quiet'; addBuy.type = 'button'; addBuy.textContent = 'Eaten · add to list'; addBuy.addEventListener('click', async () => { await LocalData.db.add('shopping', { name: englishName(item.name), createdAt: Date.now() }); await LocalData.db.remove('fridge', item.id); await refresh(); LocalKit.announce('Added to your shopping list'); });
    const remove = document.createElement('button'); remove.className = 'btn btn-quiet'; remove.type = 'button'; remove.textContent = 'Delete'; remove.addEventListener('click', async () => { await LocalData.db.remove('fridge', item.id); await refresh(); LocalKit.announce('Food deleted'); });
    actions.append(eaten, addBuy, remove); card.append(actions); return card;
  }
  function renderShopping() {
    $('shopping-count').textContent = shopping.length ? `· ${shopping.length} item${shopping.length === 1 ? '' : 's'}` : '· Empty';
    const list = $('shopping-list'); list.replaceChildren();
    for (const item of shopping) {
      const row = document.createElement('div'); row.className = 'shopping-item'; const label = document.createElement('span'); label.textContent = englishName(item.name);
      const bought = document.createElement('button'); bought.className = 'btn btn-quiet'; bought.type = 'button'; bought.textContent = 'Bought · put away';
      bought.addEventListener('click', async () => { const [days, location] = getDefault(item.name); await LocalData.db.add('fridge', { name: englishName(item.name), expiryDate: dateAfter(days), location, image: null, createdAt: Date.now() }); await LocalData.db.remove('shopping', item.id); await refresh(); LocalKit.announce('Added back to your fridge'); });
      const remove = document.createElement('button'); remove.className = 'btn btn-quiet'; remove.type = 'button'; remove.textContent = 'Delete'; remove.addEventListener('click', async () => { await LocalData.db.remove('shopping', item.id); await refresh(); });
      row.append(label, bought, remove); list.append(row);
    }
  }
  function findFood(patterns) { return foods.find((item) => patterns.some((pattern) => englishName(item.name).toLowerCase().includes(pattern))); }
  function renderMeals() {
    const urgent = foods.filter((item) => remainingDays(item.expiryDate) <= 2).slice(0, 3);
    const eggs = findFood(['egg']); const spinach = findFood(['spinach']); const chicken = findFood(['chicken']); const avocado = findFood(['avocado']); const pasta = findFood(['pasta']);
    const meals = [];
    if (eggs && spinach) meals.push({ title: 'Scrambled Eggs & Spinach', items: [eggs, spinach] });
    if (chicken) meals.push({ title: 'Chicken Stir-Fry', items: [chicken, ...foods.filter((item) => ['broccoli', 'spinach'].some((word) => englishName(item.name).toLowerCase().includes(word))).slice(0, 1)] });
    if (avocado) meals.push({ title: 'Avocado Toast', items: [avocado, ...foods.filter((item) => englishName(item.name).toLowerCase().includes('bread')).slice(0, 1)] });
    if (pasta) meals.push({ title: 'Quick Pasta', items: [pasta, ...urgent.filter((item) => item.id !== pasta.id).slice(0, 1)] });
    if (urgent.length) meals.push({ title: `Use up ${englishName(urgent[0].name)}`, items: urgent });
    if (!meals.length) meals.push({ title: 'A simple fridge clean-out', items: foods.slice(0, 3) });
    const urgentIds = new Set(urgent.map((item) => item.id));
    const unique = [...new Map(meals.map((meal) => [meal.title, meal])).values()].sort((a, b) => Number(b.items.some((item) => urgentIds.has(item.id))) - Number(a.items.some((item) => urgentIds.has(item.id)))).slice(0, 3);
    const offset = suggestionsOffset % unique.length; const rotated = unique.slice(offset).concat(unique.slice(0, offset)); const container = $('meal-suggestions'); container.replaceChildren();
    for (const meal of rotated) { const card = document.createElement('article'); card.className = 'meal-card'; const title = document.createElement('strong'); title.textContent = meal.title; const items = document.createElement('p'); items.textContent = meal.items.length ? `Use: ${meal.items.map((item) => englishName(item.name)).join(', ')}` : 'Try a simple stir-fry, soup, or salad with what you have.'; card.append(title, items); container.append(card); }
  }
  async function addFood(name, days, location, image = null) {
    if (!name.trim()) { LocalKit.announce('Enter a food name first'); return; }
    await LocalData.db.add('fridge', { name: name.trim(), expiryDate: dateAfter(days), location, image, createdAt: Date.now() }); await refresh(); LocalKit.announce(`${name.trim()} added to your fridge`);
  }
  function addShortcutButtons() {
    const container = $('ingredient-shortcuts'); container.replaceChildren();
    for (const [name, [days, location]] of Object.entries(defaults)) { const button = document.createElement('button'); button.type = 'button'; button.className = 'ingredient-chip'; button.textContent = name; button.addEventListener('click', () => addFood(name, days, location)); container.append(button); }
  }
  async function handleCustomAdd(event) {
    event.preventDefault(); const name = $('food-name').value; const days = Math.max(0, Math.min(365, Number($('food-days').value) || 0)); let image = pendingImage;
    if ($('food-photo').files && $('food-photo').files[0]) { try { image = (await LocalData.compressImage($('food-photo').files[0], 480)).blob; } catch (error) { $('food-status').textContent = error.message || 'Could not process the photo'; return; } }
    await addFood(name, days, $('food-location').value, image); $('food-name').value = ''; $('food-photo').value = ''; pendingImage = null; $('food-status').textContent = 'Saved on this device.';
  }
  function buildMealPrompt() {
    const current = foods.map((item) => `${remainingDays(item.expiryDate) <= 2 ? '[USE SOON] ' : ''}${englishName(item.name)} (${englishLocation(item.location)})`);
    return `I have these ingredients: ${current.length ? current.join(', ') : 'no foods listed yet'}. Prioritize anything marked USE SOON and suggest 3 simple 15-minute meals with clear steps.`;
  }
  async function backup() {
    try { const current = await LocalData.db.all('fridge'); const currentShopping = await LocalData.db.all('shopping'); const items = await Promise.all(current.map(async (item) => ({ ...item, image: undefined, imageDataUrl: await LocalData.blobToDataUrl(item.image) }))); const blob = new Blob([JSON.stringify({ app: 'xqtalento-fridge', version: 1, items, shopping: currentShopping }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'fridge-backup.json'; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); LocalKit.announce('Fridge backup downloaded'); }
    catch (error) { LocalKit.announce('Could not export the fridge backup'); }
  }
  async function restore(file) {
    if (!file) return;
    try { const payload = JSON.parse(await file.text()); if (payload.app !== 'xqtalento-fridge' || !Array.isArray(payload.items) || !Array.isArray(payload.shopping)) throw new Error('That file is not a fridge backup'); await LocalData.db.clear('fridge'); await LocalData.db.clear('shopping'); for (const item of payload.items) { const { id, imageDataUrl, ...rest } = item; await LocalData.db.add('fridge', { ...rest, image: LocalData.dataUrlToBlob(imageDataUrl) }); } for (const item of payload.shopping) { const { id, ...rest } = item; await LocalData.db.add('shopping', rest); } await refresh(); LocalKit.announce('Fridge backup imported'); }
    catch (error) { LocalKit.announce(error.message || 'Could not import that backup'); }
    finally { $('import-fridge').value = ''; }
  }
  addShortcutButtons(); $('food-form').addEventListener('submit', handleCustomAdd);
  $('food-name').addEventListener('input', () => { const [days, location] = getDefault($('food-name').value.trim()); $('food-days').value = days; $('food-location').value = location; });
  $('food-photo').addEventListener('change', () => { const file = $('food-photo').files && $('food-photo').files[0]; pendingImage = file || null; $('food-status').textContent = file ? `${file.name}: it will be resized and saved locally.` : 'Quick adds include an editable suggested date.'; });
  $('suggest-meals').addEventListener('click', () => { suggestionsOffset += 1; renderMeals(); LocalKit.announce('Showing another meal idea'); }); $('copy-meal-prompt').addEventListener('click', () => LocalKit.copy(buildMealPrompt()));
  $('add-shopping').addEventListener('click', async () => { const name = $('shopping-name').value.trim(); if (!name) { LocalKit.announce('Enter an item first'); return; } await LocalData.db.add('shopping', { name, createdAt: Date.now() }); $('shopping-name').value = ''; await refresh(); LocalKit.announce('Added to your shopping list'); });
  $('export-fridge').addEventListener('click', backup); $('import-fridge-button').addEventListener('click', () => $('import-fridge').click()); $('import-fridge').addEventListener('change', (event) => restore(event.target.files && event.target.files[0]));
  refresh().catch(() => { $('food-count').textContent = 'Local storage unavailable'; $('food-empty').hidden = false; });
  window.fridgeTool = Object.freeze({ defaults, remainingDays, buildMealPrompt, async foods() { return LocalData.db.all('fridge'); }, async shopping() { return LocalData.db.all('shopping'); } });
})();
