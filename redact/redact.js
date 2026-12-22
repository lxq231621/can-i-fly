/* Pattern-based redaction runs only in this page. The reversible map stays in memory. */
(() => {
  const byId = (id) => document.getElementById(id);
  const english = document.documentElement.lang === 'en';
  const say = (en, zh) => english ? en : zh;
  const source = byId('source-text'); const custom = byId('custom-terms');
  const redacted = byId('redacted-text'); const restoreInput = byId('restore-input'); const restoreOutput = byId('restore-output');
  const mapCount = byId('map-count');
  const fileInput = byId('import-file'); const importStatus = byId('import-status'); const downloadButton = byId('download-redacted');
  const allowedExtensions = new Set(['txt', 'md', 'csv', 'json']);
  const mimeTypes = { txt: 'text/plain;charset=utf-8', md: 'text/markdown;charset=utf-8', csv: 'text/csv;charset=utf-8', json: 'application/json;charset=utf-8' };
  const defaultImportStatus = importStatus.textContent;
  let importedFileName = '';
  const reverseMap = new Map(); let currentText = '';
  const categories = english ? [
    { name: 'SSN', type: 'ssn', regex: /(?<!\d)(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?!\d)/g },
    { name: 'Email', type: 'email', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
    { name: 'URL', type: 'url', regex: /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi },
    { name: 'Card', type: 'card', regex: /(?<![\d-])(?:\d{13,19}|(?:\d{4}[ -]){2,3}\d{4}(?:[ -]\d{1,3})?|\d{4}[ -]\d{4}[ -]\d{5,7}|\d{4}[ -]\d{6}[ -]\d{5})(?!\d)/g },
    { name: 'IPv4', type: 'ip', regex: /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.])/g },
    { name: 'Phone', type: 'phone', regex: /(?<!\d)(?:\+?1[\s().-]?)?(?:\([2-9]\d{2}\)|[2-9]\d{2})[\s.-]?[2-9]\d{2}[\s.-]?\d{4}(?!\d)/g },
    { name: 'Phone', type: 'phone', regex: /(?<!\w)\+(?:[2-9]\d{0,2})(?:[\s().-]*\d){6,14}(?!\d)/g },
    { name: 'API key', type: 'api', regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b/g }
  ] : [
    { name: '身份证', type: 'id', regex: /(?<!\d)\d{17}[\dXx](?!\d)/g },
    { name: '邮箱', type: 'email', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
    { name: '网址', type: 'url', regex: /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi },
    { name: '银行卡', type: 'card', regex: /(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g },
    { name: 'IPv4', type: 'ip', regex: /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.])/g },
    { name: '手机号', type: 'phone', regex: /(?<!\d)(?:\+?86[ -]?)?1[3-9]\d{9}(?!\d)/g },
    { name: '手机号', type: 'phone', regex: /(?<!\w)\+(?:[1-9]\d{0,2})(?:[\s().-]*\d){6,14}(?!\d)/g }
  ];
  function validCard(value) {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return false;
    let total = 0; let doubleDigit = false;
    for (let index = digits.length - 1; index >= 0; index -= 1) {
      let digit = Number(digits[index]);
      if (doubleDigit) { digit *= 2; if (digit > 9) digit -= 9; }
      total += digit; doubleDigit = !doubleDigit;
    }
    return total % 10 === 0;
  }
  function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function collectMatches(text, terms) {
    const matches = [];
    for (const category of categories) {
      for (const match of text.matchAll(category.regex)) {
        if (category.type === 'card' && english) {
          const digits = [...match[0].matchAll(/\d/g)]; let chosen = null;
          for (let start = 0; start < digits.length && !chosen; start += 1) {
            const maxLength = Math.min(19, digits.length - start);
            for (let length = maxLength; length >= 13; length -= 1) {
              const first = digits[start].index; const last = digits[start + length - 1].index + 1;
              const value = match[0].slice(first, last);
              if (validCard(value)) { chosen = { start: match.index + first, end: match.index + last, value, type: category.type, label: category.name }; break; }
            }
          }
          if (chosen) matches.push(chosen);
          continue;
        }
        const value = category.type === 'url' ? match[0].replace(/[.,;:!?，。；：！？、)）]+$/g, '') : match[0];
        if (!value) continue;
        matches.push({ start: match.index, end: match.index + value.length, value, type: category.type, label: category.name });
      }
    }
    for (const term of terms) {
      if (!term) continue;
      const regex = new RegExp(escapeRegex(term), 'giu');
      for (const match of text.matchAll(regex)) matches.push({ start: match.index, end: match.index + match[0].length, value: match[0], type: 'custom', label: say('Custom', '自定义') });
    }
    matches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    const chosen = []; let lastEnd = -1;
    for (const match of matches) {
      if (match.start < lastEnd) continue;
      chosen.push(match); lastEnd = match.end;
    }
    return chosen;
  }
  function redactText(text, terms = []) {
    reverseMap.clear();
    const counts = new Map(); const reusable = new Map();
    let output = ''; let cursor = 0;
    for (const match of collectMatches(text, terms)) {
      output += text.slice(cursor, match.start);
      const unique = `${match.type}\u0000${match.value}`;
      let placeholder = reusable.get(unique);
      if (!placeholder) {
        const next = (counts.get(match.type) || 0) + 1; counts.set(match.type, next);
        placeholder = english ? `[${match.label} ${next}]` : `[${match.label}${next}]`; reusable.set(unique, placeholder); reverseMap.set(placeholder, match.value);
      }
      output += placeholder; cursor = match.end;
    }
    output += text.slice(cursor); currentText = output;
    mapCount.textContent = english ? `Map: ${reverseMap.size} items` : `映射：${reverseMap.size} 项`;
    return output;
  }
  function restoreText(text) {
    let result = text;
    const keys = [...reverseMap.keys()].sort((a, b) => b.length - a.length);
    for (const placeholder of keys) result = result.split(placeholder).join(reverseMap.get(placeholder));
    return result;
  }
  function clearMap() { reverseMap.clear(); currentText = ''; mapCount.textContent = english ? 'Map: 0 items' : '映射：0 项'; }
  function resetImportedFile() { importedFileName = ''; fileInput.value = ''; importStatus.textContent = defaultImportStatus; source.classList.remove('file-drop-active'); }
  async function importFile(file) {
    if (!file) return;
    const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    if (!allowedExtensions.has(extension)) {
      importStatus.textContent = say('Choose a .txt, .md, .csv, or .json file.', '只支持 .txt / .md / .csv / .json 文件');
      LocalKit.announce(say('That file type is not supported', '文件格式不支持'));
      return;
    }
    try {
      const text = await file.text();
      source.value = text;
      importedFileName = file.name;
      redacted.value = ''; downloadButton.disabled = true;
      restoreInput.value = ''; restoreOutput.value = '';
      clearMap();
      importStatus.textContent = english ? `Loaded ${file.name} · ${Array.from(text).length} characters` : `已导入 ${file.name} · ${Array.from(text).length} 字`;
      LocalKit.announce(say('File read in this browser', '文件已在浏览器本地读取'));
    } catch (error) {
      importStatus.textContent = say('Could not read that file. Please try again.', '读取失败，请重新选择文件');
      LocalKit.announce(say('File could not be read', '文件读取失败'));
    }
  }
  function downloadRedactedFile() {
    if (!redacted.value) { LocalKit.announce(say('Generate a redacted result first', '请先生成脱敏结果')); return; }
    const extension = importedFileName.includes('.') ? importedFileName.split('.').pop().toLowerCase() : 'txt';
    const baseName = (importedFileName ? importedFileName.replace(/\.[^.]+$/, '') : (english ? 'redacted-text' : '脱敏文本')).replace(/[\x00-\x1f<>:"/\\|?*]/g, '_') || (english ? 'redacted-text' : '脱敏文本');
    let url = '';
    try {
      const blob = new Blob([redacted.value], { type: mimeTypes[extension] || mimeTypes.txt });
      url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = `${baseName}-redacted.${allowedExtensions.has(extension) ? extension : 'txt'}`;
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      LocalKit.announce(say('Redacted file is ready to download', '脱敏文件已生成并下载'));
    } catch (error) {
      if (url) URL.revokeObjectURL(url);
      LocalKit.announce(say('Download failed. Please copy the result instead.', '下载失败，请复制结果后重试'));
    }
  }
  byId('import-file-button').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    importFile(file).finally(() => { fileInput.value = ''; });
  });
  source.addEventListener('dragenter', (event) => {
    if (event.dataTransfer && event.dataTransfer.types.includes('Files')) { event.preventDefault(); source.classList.add('file-drop-active'); }
  });
  source.addEventListener('dragover', (event) => {
    if (event.dataTransfer && event.dataTransfer.types.includes('Files')) { event.preventDefault(); source.classList.add('file-drop-active'); }
  });
  source.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget || !source.contains(event.relatedTarget)) source.classList.remove('file-drop-active');
  });
  source.addEventListener('drop', (event) => {
    event.preventDefault(); source.classList.remove('file-drop-active');
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    importFile(file);
  });
  downloadButton.addEventListener('click', downloadRedactedFile);
  byId('example-button').addEventListener('click', () => {
    source.value = english
      ? 'Fictional example: Contact Jordan Lee at (415) 555-0138 or jordan@example.com. SSN: 123-45-6789. Card: 4111 1111 1111 1111. API key: sk-proj-demo_example_key_1234567890. Office IP: 192.168.1.25.'
      : '示例（虚构信息）：陈晓明的手机号是 13800138000，邮箱 chen@example.com。身份证号 110105199001011234，办公 IP 192.168.1.25。请联系星河科技。';
    custom.value = english ? 'Jordan Lee, Northwind Labs' : '陈晓明，星河科技'; redacted.value = ''; downloadButton.disabled = true; restoreInput.value = ''; restoreOutput.value = ''; clearMap(); resetImportedFile(); LocalKit.announce(say('Loaded a fictional example', '已载入虚构示例'));
  });
  byId('redact-button').addEventListener('click', () => {
    const terms = custom.value.split(/[，,\n]/).map((term) => term.trim()).filter(Boolean);
    redacted.value = redactText(source.value, terms);
    downloadButton.disabled = !redacted.value;
    restoreInput.value = ''; restoreOutput.value = '';
    if (!source.value.trim()) LocalKit.announce(say('Paste some text to redact first', '先粘贴需要脱敏的文字'));
    else if (english) LocalKit.announce(reverseMap.size ? `Redacted ${reverseMap.size} items` : 'No matching details found');
    else LocalKit.announce(reverseMap.size ? `已替换 ${reverseMap.size} 项信息` : '未发现匹配内容');
  });
  byId('copy-redacted').addEventListener('click', () => LocalKit.copy(redacted.value));
  byId('restore-button').addEventListener('click', () => {
    if (!reverseMap.size) { restoreOutput.value = restoreInput.value; LocalKit.announce(say('There is no saved map on this page', '当前没有可用映射')); return; }
    restoreOutput.value = restoreText(restoreInput.value); LocalKit.announce(say('Reply restored from the current page map', '已按当前内存映射还原'));
  });
  byId('clear-map').addEventListener('click', () => { clearMap(); restoreOutput.value = ''; LocalKit.announce(say('Map cleared', '映射已清空')); });
  byId('clear-button').addEventListener('click', () => {
    source.value = ''; custom.value = ''; redacted.value = ''; downloadButton.disabled = true; restoreInput.value = ''; restoreOutput.value = ''; clearMap(); resetImportedFile(); LocalKit.announce(say('Text cleared', '内容已清空'));
  });
  window.redactTool = Object.freeze({ redactText, restoreText, importFile, downloadRedactedFile, clearMap, get mapSize() { return reverseMap.size; }, get lastRedactedText() { return currentText; } });
})();
