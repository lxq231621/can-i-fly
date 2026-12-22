/* Pattern-based redaction runs only in this page. The reversible map stays in memory. */
(() => {
  const byId = (id) => document.getElementById(id);
  const source = byId('source-text'); const custom = byId('custom-terms');
  const redacted = byId('redacted-text'); const restoreInput = byId('restore-input'); const restoreOutput = byId('restore-output');
  const mapCount = byId('map-count');
  const fileInput = byId('import-file'); const importStatus = byId('import-status'); const downloadButton = byId('download-redacted');
  const allowedExtensions = new Set(['txt', 'md', 'csv', 'json']);
  const mimeTypes = { txt: 'text/plain;charset=utf-8', md: 'text/markdown;charset=utf-8', csv: 'text/csv;charset=utf-8', json: 'application/json;charset=utf-8' };
  const defaultImportStatus = importStatus.textContent;
  let importedFileName = '';
  const reverseMap = new Map(); let currentText = '';
  const categories = [
    { name: '身份证', type: 'id', regex: /(?<!\d)\d{17}[\dXx](?!\d)/g },
    { name: '邮箱', type: 'email', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
    { name: '网址', type: 'url', regex: /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi },
    { name: '银行卡', type: 'card', regex: /(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g },
    { name: 'IPv4', type: 'ip', regex: /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.])/g },
    { name: '手机号', type: 'phone', regex: /(?<!\d)(?:\+?86[ -]?)?1[3-9]\d{9}(?!\d)/g },
    { name: '手机号', type: 'phone', regex: /(?<!\w)\+(?:[1-9]\d{0,2})(?:[\s().-]*\d){6,14}(?!\d)/g }
  ];
  function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function collectMatches(text, terms) {
    const matches = [];
    for (const category of categories) {
      for (const match of text.matchAll(category.regex)) {
        const value = category.type === 'url' ? match[0].replace(/[.,;:!?，。；：！？、)）]+$/g, '') : match[0];
        if (!value) continue;
        matches.push({ start: match.index, end: match.index + value.length, value, type: category.type, label: category.name });
      }
    }
    for (const term of terms) {
      if (!term) continue;
      const regex = new RegExp(escapeRegex(term), 'giu');
      for (const match of text.matchAll(regex)) matches.push({ start: match.index, end: match.index + match[0].length, value: match[0], type: 'custom', label: '自定义' });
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
        placeholder = `[${match.label}${next}]`; reusable.set(unique, placeholder); reverseMap.set(placeholder, match.value);
      }
      output += placeholder; cursor = match.end;
    }
    output += text.slice(cursor); currentText = output;
    mapCount.textContent = `映射：${reverseMap.size} 项`;
    return output;
  }
  function restoreText(text) {
    let result = text;
    const keys = [...reverseMap.keys()].sort((a, b) => b.length - a.length);
    for (const placeholder of keys) result = result.split(placeholder).join(reverseMap.get(placeholder));
    return result;
  }
  function clearMap() { reverseMap.clear(); currentText = ''; mapCount.textContent = '映射：0 项'; }
  function resetImportedFile() { importedFileName = ''; fileInput.value = ''; importStatus.textContent = defaultImportStatus; source.classList.remove('file-drop-active'); }
  async function importFile(file) {
    if (!file) return;
    const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    if (!allowedExtensions.has(extension)) {
      importStatus.textContent = '只支持 .txt / .md / .csv / .json 文件';
      LocalKit.announce('文件格式不支持');
      return;
    }
    try {
      const text = await file.text();
      source.value = text;
      importedFileName = file.name;
      redacted.value = ''; downloadButton.disabled = true;
      restoreInput.value = ''; restoreOutput.value = '';
      clearMap();
      importStatus.textContent = `已导入 ${file.name} · ${Array.from(text).length} 字`;
      LocalKit.announce('文件已在浏览器本地读取');
    } catch (error) {
      importStatus.textContent = '读取失败，请重新选择文件';
      LocalKit.announce('文件读取失败');
    }
  }
  function downloadRedactedFile() {
    if (!redacted.value) { LocalKit.announce('请先生成脱敏结果'); return; }
    const extension = importedFileName.includes('.') ? importedFileName.split('.').pop().toLowerCase() : 'txt';
    const baseName = (importedFileName ? importedFileName.replace(/\.[^.]+$/, '') : 'redacted-text').replace(/[\x00-\x1f<>:"/\\|?*]/g, '_') || 'redacted-text';
    let url = '';
    try {
      const blob = new Blob([redacted.value], { type: mimeTypes[extension] || mimeTypes.txt });
      url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = `${baseName}-redacted.${allowedExtensions.has(extension) ? extension : 'txt'}`;
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      LocalKit.announce('脱敏文件已生成并下载');
    } catch (error) {
      if (url) URL.revokeObjectURL(url);
      LocalKit.announce('下载失败，请复制结果后重试');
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
    source.value = '示例（虚构信息）：陈晓明的手机号是 13800138000，邮箱 chen@example.com。身份证号 110105199001011234，办公 IP 192.168.1.25。请联系星河科技。';
    custom.value = '陈晓明，星河科技'; redacted.value = ''; downloadButton.disabled = true; restoreInput.value = ''; restoreOutput.value = ''; clearMap(); resetImportedFile(); LocalKit.announce('已载入虚构示例');
  });
  byId('redact-button').addEventListener('click', () => {
    const terms = custom.value.split(/[，,\n]/).map((term) => term.trim()).filter(Boolean);
    redacted.value = redactText(source.value, terms);
    downloadButton.disabled = !redacted.value;
    restoreInput.value = ''; restoreOutput.value = '';
    if (!source.value.trim()) LocalKit.announce('先粘贴需要脱敏的文字');
    else LocalKit.announce(reverseMap.size ? `已替换 ${reverseMap.size} 项信息` : '未发现匹配内容');
  });
  byId('copy-redacted').addEventListener('click', () => LocalKit.copy(redacted.value));
  byId('restore-button').addEventListener('click', () => {
    if (!reverseMap.size) { restoreOutput.value = restoreInput.value; LocalKit.announce('当前没有可用映射'); return; }
    restoreOutput.value = restoreText(restoreInput.value); LocalKit.announce('已按当前内存映射还原');
  });
  byId('clear-map').addEventListener('click', () => { clearMap(); restoreOutput.value = ''; LocalKit.announce('映射已清空'); });
  byId('clear-button').addEventListener('click', () => {
    source.value = ''; custom.value = ''; redacted.value = ''; downloadButton.disabled = true; restoreInput.value = ''; restoreOutput.value = ''; clearMap(); resetImportedFile(); LocalKit.announce('内容已清空');
  });
  window.redactTool = Object.freeze({ redactText, restoreText, importFile, downloadRedactedFile, clearMap, get mapSize() { return reverseMap.size; }, get lastRedactedText() { return currentText; } });
})();
