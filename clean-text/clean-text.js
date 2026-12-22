/* Text transformations are deterministic and remain in the current browser page. */
(() => {
  const english = document.documentElement.lang === 'en';
  const say = (en, zh) => english ? en : zh;
  const byId = (id) => document.getElementById(id);
  const raw = byId('raw-text'); const output = byId('cleaned-text');
  const options = { lines: byId('fix-lines'), trim: byId('trim-lines'), markdown: byId('strip-markdown'), punctuation: byId('normalize-punctuation') };
  const before = byId('before-count'); const after = byId('after-count');
  const styleCount = byId('style-count'); const styleHighlights = byId('style-highlights'); const styleSuggestion = byId('style-suggestion');
  const phraseRules = english
    ? ['delve', 'tapestry', "it's important to note", 'in conclusion', 'furthermore', 'moreover', 'game-changer', 'leverage', 'unlock', 'seamlessly', 'underscore', 'testament to']
    : ['综上所述', '值得注意的是', '总而言之', '此外', '赋能', '闭环', '极大地', '毫无疑问'];
  function isListOrHeading(line) { return /^(?:[-*+•]\s|#{1,6}\s|\d+[.)、]\s)/.test(line.trim()); }
  function repairWrappedLines(text) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n'); const result = []; let current = '';
    for (const original of lines) {
      const line = original.trim();
      if (!line) { if (current) { result.push(current); current = ''; } if (result[result.length - 1] !== '') result.push(''); continue; }
      if (!current) { current = line; continue; }
      const sentenceEnd = /[.!?。？！:：;；」』】）)]$/.test(current);
      if (!sentenceEnd && !isListOrHeading(line)) {
        const left = current.endsWith('-') && /^[a-z]/i.test(line) ? current.slice(0, -1) : current;
        const needsSpace = /[A-Za-z0-9]$/.test(left) && /^[A-Za-z0-9]/.test(line);
        current = `${left}${needsSpace ? ' ' : ''}${line}`;
      } else { result.push(current); current = line; }
    }
    if (current) result.push(current);
    return result.join('\n');
  }
  function stripMarkdown(text) {
    return text
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/^\s*[-*+]\s+/gm, '')
      .replace(/^\s*\d+[.)、]\s+/gm, '')
      .replace(/```[^\n]*\n?/g, '')
      .replace(/`+/g, '')
      .replace(/\*\*|__|~~/g, '')
      .replace(/[*_]/g, '');
  }
  function normalizePunctuation(text) {
    if (english) return text.replace(/[ \t]+([,.;:!?])/g, '$1').replace(/([,.;:!?])(?=\S)/g, '$1 ').replace(/[ \t]{2,}/g, ' ');
    const map = { ',': '，', '.': '。', '?': '？', '!': '！', ';': '；', ':': '：' };
    let result = text.replace(/([\u3400-\u9fff])([,.?!;:])(?=\s*[\u3400-\u9fff])/g, (_all, cjk, mark) => cjk + map[mark]);
    result = result.replace(/([\u3400-\u9fff])([A-Za-z0-9])/g, '$1 $2').replace(/([A-Za-z0-9])([\u3400-\u9fff])/g, '$1 $2');
    return result;
  }
  function cleanText(text, settings = {}) {
    const enabled = { lines: settings.lines ?? options.lines.checked, trim: settings.trim ?? options.trim.checked, markdown: settings.markdown ?? options.markdown.checked, punctuation: settings.punctuation ?? options.punctuation.checked };
    let result = text.replace(/\r\n?/g, '\n');
    if (enabled.lines) result = repairWrappedLines(result);
    if (enabled.markdown) result = stripMarkdown(result);
    if (enabled.trim) {
      result = result.split('\n').map((line) => line.trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }
    if (enabled.punctuation) result = normalizePunctuation(result);
    return result;
  }
  function findStyleIssues(text) {
    const ranges = []; const phrases = [];
    const searchable = english ? text.toLocaleLowerCase('en-US') : text;
    for (const phrase of phraseRules) {
      let cursor = 0; let found = false;
      while ((cursor = searchable.indexOf(phrase, cursor)) >= 0) { ranges.push({ start: cursor, end: cursor + phrase.length, label: phrase }); cursor += phrase.length; found = true; }
      if (found) phrases.push(phrase);
    }
    const sequence = english ? /\bfirst(?:ly)?\b[\s\S]{0,300}?\bsecond(?:ly)?\b[\s\S]{0,300}?\bfinally\b/gi : /首先[\s\S]{0,300}?其次[\s\S]{0,300}?最后/g;
    for (const match of text.matchAll(sequence)) { const start = match.index; ranges.push({ start, end: start + match[0].length, label: english ? 'first…second…finally' : '首先…其次…最后…' }); phrases.push(english ? 'first…second…finally' : '首先…其次…最后…'); }
    if (english) {
      const dashPositions = [...text.matchAll(/—/g)].map((match) => match.index);
      if (dashPositions.length >= 3) { for (const start of dashPositions) ranges.push({ start, end: start + 1, label: 'em dash' }); phrases.push('multiple em dashes'); }
    }
    const sentenceMap = new Map(); const sentencePattern = /[^。！？.!?\n]+[。！？.!?]?/g;
    for (const match of text.matchAll(sentencePattern)) {
      const sentence = match[0].trim();
      if (Array.from(sentence).length < 8) continue;
      const list = sentenceMap.get(sentence) || []; list.push({ start: match.index, end: match.index + match[0].length }); sentenceMap.set(sentence, list);
    }
    const duplicates = [];
    for (const [sentence, occurrences] of sentenceMap) {
      if (occurrences.length < 2) continue;
      duplicates.push(sentence);
      for (const range of occurrences.slice(1)) ranges.push({ ...range, label: '重复句式' });
    }
    return { ranges: ranges.sort((a, b) => a.start - b.start), phrases: [...new Set(phrases)], duplicates };
  }
  function renderStyle(text) {
    styleHighlights.replaceChildren();
    if (!text.trim()) { styleCount.textContent = say('Waiting for text', '等待输入'); styleHighlights.textContent = say('Paste text to see filler-phrase and repetition hints.', '粘贴文字后显示套话与重复句式提醒。'); styleSuggestion.textContent = say('Try replacing filler with a specific fact or action.', '可以删去重复连接词，优先用具体事实和动作表达。'); return; }
    const found = findStyleIssues(text); let cursor = 0;
    for (const range of found.ranges) {
      if (range.start < cursor) continue;
      styleHighlights.append(document.createTextNode(text.slice(cursor, range.start)));
      const mark = document.createElement('mark'); mark.textContent = text.slice(range.start, range.end); styleHighlights.append(mark); cursor = range.end;
    }
    styleHighlights.append(document.createTextNode(text.slice(cursor)));
    const total = found.phrases.length + found.duplicates.length;
    styleCount.textContent = english ? (total ? `${total} hint${total === 1 ? '' : 's'}` : 'No listed phrases found') : (total ? `提醒 ${total} 项` : '未发现预设套话');
    const notes = [];
    if (found.phrases.length) notes.push(english ? `Worth a look: ${found.phrases.join(', ')}.` : `可检查：${found.phrases.join('、')}。`);
    if (found.duplicates.length) notes.push(english ? `${found.duplicates.length} repeated sentence${found.duplicates.length === 1 ? '' : 's'} found. Consider combining or removing the repeat.` : `发现 ${found.duplicates.length} 处重复句子，可合并或删去重复表达。`);
    if (!total) notes.push(english ? 'No match does not prove or disprove AI authorship; this is a short local rule list.' : '未命中预设表达不代表文字有或没有 AI 特征；这只是有限词表参考。');
    styleSuggestion.textContent = `${notes.join(' ')} ${english ? 'Try replacing filler with a specific fact, example, or action.' : '建议尽量换成具体事实、数据或直接动作。'}`;
  }
  function update() {
    const result = cleanText(raw.value); output.value = result;
    before.textContent = english ? `Before: ${Array.from(raw.value).length} characters` : `净化前：${Array.from(raw.value).length} 字`;
    after.textContent = english ? `After: ${Array.from(result).length} characters` : `净化后：${Array.from(result).length} 字`;
    renderStyle(result);
  }
  raw.addEventListener('input', update); Object.values(options).forEach((option) => option.addEventListener('change', update));
  byId('clear-text').addEventListener('click', () => { raw.value = ''; update(); raw.focus(); LocalKit.announce(say('Text cleared', '文字已清空')); });
  byId('copy-text').addEventListener('click', () => LocalKit.copy(output.value));
  update();
  window.cleanTextTool = Object.freeze({ cleanText, repairWrappedLines, stripMarkdown, normalizePunctuation, findStyleIssues });
})();
