/* Grocery records, backups, and photos stay in this browser's IndexedDB. */
(() => {
  const $ = (id) => document.getElementById(id);
  const defaults = {
    '鸡蛋': [21, '冷藏'], '番茄': [5, '冷藏'], '土豆': [14, '冷藏'], '青菜': [3, '冷藏'], '白菜': [7, '冷藏'],
    '鸡肉': [30, '冷冻'], '猪肉': [30, '冷冻'], '牛肉': [30, '冷冻'], '豆腐': [3, '冷藏'], '牛奶': [7, '冷藏'],
    '酸奶': [7, '冷藏'], '蘑菇': [3, '冷藏'], '洋葱': [14, '冷藏'], '剩菜': [2, '冷藏']
  };
  let pendingImage = null; let foods = []; let shopping = []; let suggestionsOffset = 0; const renderedUrls = [];
  function dateAfter(days) { const value = new Date(); value.setHours(12, 0, 0, 0); value.setDate(value.getDate() + Number(days)); return LocalData.localDateKey(value); }
  function remainingDays(date) { const today = LocalData.localDateKey(); return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000); }
  function getDefault(name) { const known = defaults[name] || [5, '冷藏']; return [...known]; }
  function itemName(item) { return item.name || '未命名食材'; }
  function resetRenderedUrls() { while (renderedUrls.length) URL.revokeObjectURL(renderedUrls.pop()); }

  function makeImage(item, className = 'food-thumb') {
    if (!(item.image instanceof Blob)) return null;
    const image = document.createElement('img'); image.className = className; image.alt = '';
    const url = URL.createObjectURL(item.image); renderedUrls.push(url); image.src = url; return image;
  }

  function statusFor(days) {
    if (days < 0) return ['已过期', 'expired'];
    if (days <= 2) return ['1–2 天内', 'soon'];
    if (days <= 5) return ['3–5 天内', 'near'];
    return ['新鲜', 'fresh'];
  }

  async function refresh() {
    resetRenderedUrls();
    foods = (await LocalData.db.all('fridge')).sort((a, b) => remainingDays(a.expiryDate) - remainingDays(b.expiryDate));
    shopping = (await LocalData.db.all('shopping')).sort((a, b) => a.createdAt - b.createdAt);
    $('food-count').textContent = `${foods.length} 项`;
    $('food-empty').hidden = foods.length > 0;
    const list = $('food-list'); list.replaceChildren();
    for (const item of foods) list.append(renderFood(item));
    renderShopping(); renderMeals();
  }

  function renderFood(item) {
    const days = remainingDays(item.expiryDate); const [label, kind] = statusFor(days);
    const card = document.createElement('article'); card.className = 'food-item';
    const image = makeImage(item); if (image) card.append(image);
    const main = document.createElement('div'); main.className = 'food-main';
    const heading = document.createElement('div'); heading.className = 'food-heading';
    const name = document.createElement('strong'); name.textContent = itemName(item);
    const badge = document.createElement('span'); badge.className = `expiry-tag ${kind}`; badge.textContent = days < 0 ? `${label} ${Math.abs(days)} 天` : `${label}${days === 0 ? ' · 今天' : ''}`;
    heading.append(name, badge); const detail = document.createElement('p'); detail.className = 'food-detail'; detail.textContent = `${item.location || '冷藏'} · 到期 ${item.expiryDate}`;
    const adjust = document.createElement('div'); adjust.className = 'food-adjust';
    const dateInput = document.createElement('input'); dateInput.type = 'date'; dateInput.value = item.expiryDate; dateInput.setAttribute('aria-label', `${itemName(item)}保质期日期`);
    const location = document.createElement('select'); location.className = 'select-control'; location.setAttribute('aria-label', `${itemName(item)}保存位置`);
    for (const value of ['冷藏', '冷冻']) { const option = document.createElement('option'); option.value = value; option.textContent = value; option.selected = value === (item.location || '冷藏'); location.append(option); }
    const save = document.createElement('button'); save.className = 'btn btn-quiet'; save.type = 'button'; save.textContent = '保存';
    save.addEventListener('click', async () => { if (!dateInput.value) { LocalKit.announce('请先选择日期'); return; } await LocalData.db.put('fridge', { ...item, expiryDate: dateInput.value, location: location.value }); await refresh(); LocalKit.announce('食材信息已更新'); });
    adjust.append(dateInput, location, save);
    main.append(heading, detail, adjust); card.append(main);
    const actions = document.createElement('div'); actions.className = 'food-actions';
    const eaten = document.createElement('button'); eaten.className = 'btn btn-quiet'; eaten.type = 'button'; eaten.textContent = '吃掉了'; eaten.addEventListener('click', async () => { await LocalData.db.remove('fridge', item.id); await refresh(); LocalKit.announce('已从冰箱移除'); });
    const addBuy = document.createElement('button'); addBuy.className = 'btn btn-quiet'; addBuy.type = 'button'; addBuy.textContent = '吃掉并加入待买'; addBuy.addEventListener('click', async () => { await LocalData.db.add('shopping', { name: itemName(item), createdAt: Date.now() }); await LocalData.db.remove('fridge', item.id); await refresh(); LocalKit.announce('已加入待买清单'); });
    const remove = document.createElement('button'); remove.className = 'btn btn-quiet'; remove.type = 'button'; remove.textContent = '删除'; remove.addEventListener('click', async () => { await LocalData.db.remove('fridge', item.id); await refresh(); LocalKit.announce('食材已删除'); });
    actions.append(eaten, addBuy, remove); card.append(actions); return card;
  }

  function renderShopping() {
    $('shopping-count').textContent = shopping.length ? `· ${shopping.length} 项` : '· 暂无';
    const list = $('shopping-list'); list.replaceChildren();
    for (const item of shopping) {
      const row = document.createElement('div'); row.className = 'shopping-item';
      const label = document.createElement('span'); label.textContent = item.name;
      const bought = document.createElement('button'); bought.className = 'btn btn-quiet'; bought.type = 'button'; bought.textContent = '买好了，放回冰箱';
      bought.addEventListener('click', async () => { const [days, location] = getDefault(item.name); await LocalData.db.add('fridge', { name: item.name, expiryDate: dateAfter(days), location, image: null, createdAt: Date.now() }); await LocalData.db.remove('shopping', item.id); await refresh(); LocalKit.announce('已放回冰箱'); });
      const remove = document.createElement('button'); remove.className = 'btn btn-quiet'; remove.type = 'button'; remove.textContent = '删除'; remove.addEventListener('click', async () => { await LocalData.db.remove('shopping', item.id); await refresh(); });
      row.append(label, bought, remove); list.append(row);
    }
  }

  function findFood(patterns) { return foods.find((item) => patterns.some((pattern) => itemName(item).includes(pattern))); }
  function renderMeals() {
    const quick = foods.filter((item) => remainingDays(item.expiryDate) <= 2).slice(0, 3);
    const eggs = findFood(['蛋']); const tomato = findFood(['番茄', '西红柿']); const greens = findFood(['青菜', '白菜', '菠菜', '生菜']); const tofu = findFood(['豆腐']); const meat = findFood(['鸡肉', '猪肉', '牛肉']);
    const meals = [];
    if (eggs && tomato) meals.push({ title: '番茄炒蛋', items: [tomato, eggs] });
    if (greens && tofu) meals.push({ title: `${itemName(greens)}豆腐汤`, items: [greens, tofu] });
    if (greens && meat) meals.push({ title: `${itemName(meat)}炒${itemName(greens)}`, items: [meat, greens] });
    if (quick.length) meals.push({ title: `快手${itemName(quick[0])}：清炒、煮汤或凉拌`, items: quick });
    if (!meals.length) meals.push({ title: '清炒时蔬 / 番茄蛋汤', items: foods.slice(0, 3) });
    const urgentIds = new Set(quick.map((item) => item.id));
    const unique = [...new Map(meals.map((meal) => [meal.title, meal])).values()]
      .sort((left, right) => Number(right.items.some((item) => urgentIds.has(item.id))) - Number(left.items.some((item) => urgentIds.has(item.id))))
      .slice(0, 3);
    const offset = suggestionsOffset % unique.length;
    const rotated = unique.slice(offset).concat(unique.slice(0, offset));
    const container = $('meal-suggestions'); container.replaceChildren();
    for (const meal of rotated) {
      const card = document.createElement('article'); card.className = 'meal-card'; const title = document.createElement('strong'); title.textContent = meal.title;
      const items = document.createElement('p'); items.textContent = meal.items.length ? `用到：${meal.items.map((item) => itemName(item)).join('、')}` : '可以用家中现有蔬菜，简单炒、煮或拌。'; card.append(title, items); container.append(card);
    }
  }

  async function addFood(name, days, location, image = null) {
    if (!name.trim()) { LocalKit.announce('先输入食材名称'); return; }
    await LocalData.db.add('fridge', { name: name.trim(), expiryDate: dateAfter(days), location, image, createdAt: Date.now() });
    await refresh(); LocalKit.announce(`${name.trim()}已放进冰箱`);
  }

  function addShortcutButtons() {
    const container = $('ingredient-shortcuts'); container.replaceChildren();
    for (const [name, [days, location]] of Object.entries(defaults)) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'ingredient-chip'; button.textContent = name;
      button.addEventListener('click', () => addFood(name, days, location)); container.append(button);
    }
  }

  async function handleCustomAdd(event) {
    event.preventDefault(); const name = $('food-name').value; const days = Math.max(0, Math.min(365, Number($('food-days').value) || 0)); let image = pendingImage;
    if ($('food-photo').files && $('food-photo').files[0]) {
      try { image = (await LocalData.compressImage($('food-photo').files[0], 480)).blob; }
      catch (error) { $('food-status').textContent = error.message || '照片无法处理'; return; }
    }
    await addFood(name, days, $('food-location').value, image); $('food-name').value = ''; $('food-photo').value = ''; pendingImage = null; $('food-status').textContent = '已在本机保存。';
  }

  function buildMealPrompt() {
    const current = foods.map((item) => `${remainingDays(item.expiryDate) <= 2 ? '【快过期】' : ''}${itemName(item)}（${item.location || '冷藏'}）`);
    return `我现在有这些食材：${current.length ? current.join('、') : '暂时没有记录'}。请优先消耗快过期食材，给我 3 道 15 分钟内能做的简单家常菜，并写清步骤。`;
  }

  async function backup() {
    try {
      const current = await LocalData.db.all('fridge'); const currentShopping = await LocalData.db.all('shopping');
      const items = await Promise.all(current.map(async (item) => ({ ...item, image: undefined, imageDataUrl: await LocalData.blobToDataUrl(item.image) })));
      const payload = { app: 'xqtalento-fridge', version: 1, items, shopping: currentShopping };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'fridge-backup.json'; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); LocalKit.announce('冰箱备份已导出');
    } catch (error) { LocalKit.announce('备份导出失败'); }
  }

  async function restore(file) {
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (payload.app !== 'xqtalento-fridge' || !Array.isArray(payload.items) || !Array.isArray(payload.shopping)) throw new Error('这不是电子冰箱备份');
      await LocalData.db.clear('fridge'); await LocalData.db.clear('shopping');
      for (const item of payload.items) { const { id, imageDataUrl, ...rest } = item; await LocalData.db.add('fridge', { ...rest, image: LocalData.dataUrlToBlob(imageDataUrl) }); }
      for (const item of payload.shopping) { const { id, ...rest } = item; await LocalData.db.add('shopping', rest); }
      await refresh(); LocalKit.announce('冰箱备份已导入');
    } catch (error) { LocalKit.announce(error.message || '备份文件无法导入'); }
    finally { $('import-fridge').value = ''; }
  }

  addShortcutButtons();
  $('food-form').addEventListener('submit', handleCustomAdd);
  $('food-name').addEventListener('input', () => { const [days, location] = getDefault($('food-name').value.trim()); $('food-days').value = days; $('food-location').value = location; });
  $('food-photo').addEventListener('change', () => { const file = $('food-photo').files && $('food-photo').files[0]; pendingImage = file || null; $('food-status').textContent = file ? `${file.name}：提交时会压缩并保存在本机。` : '快捷录入会填入可修改的默认天数。'; });
  $('suggest-meals').addEventListener('click', () => { suggestionsOffset += 1; renderMeals(); LocalKit.announce('已换个菜单建议'); });
  $('copy-meal-prompt').addEventListener('click', () => LocalKit.copy(buildMealPrompt()));
  $('add-shopping').addEventListener('click', async () => { const name = $('shopping-name').value.trim(); if (!name) { LocalKit.announce('请输入待买食材'); return; } await LocalData.db.add('shopping', { name, createdAt: Date.now() }); $('shopping-name').value = ''; await refresh(); LocalKit.announce('已加入待买清单'); });
  $('export-fridge').addEventListener('click', backup); $('import-fridge-button').addEventListener('click', () => $('import-fridge').click()); $('import-fridge').addEventListener('change', (event) => restore(event.target.files && event.target.files[0]));
  refresh().catch(() => { $('food-count').textContent = '本地存储不可用'; $('food-empty').hidden = false; });
  window.fridgeTool = Object.freeze({ defaults, remainingDays, buildMealPrompt, async foods() { return LocalData.db.all('fridge'); }, async shopping() { return LocalData.db.all('shopping'); } });
})();
