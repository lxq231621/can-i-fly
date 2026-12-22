/* This is a keyword reminder, not legal analysis. All scans are page-local. */
(() => {
  const $ = (id) => document.getElementById(id);
  const input = $('terms-input'); const result = $('risk-results'); const output = $('question-output');
  const groups = [
    { name: '费用与扣款', note: '确认触发条件、金额、退款时间和计算方式。', terms: ['自动续费', '押金不退', '概不退还', '手续费', '违约金', '滞纳金'] },
    { name: '权责不对等', note: '留意一方是否可以单方面改变或免除责任。', terms: ['最终解释权', '单方变更', '单方解除', '无需通知', '免除责任', '概不负责'] },
    { name: '限制与归属', note: '核对限制期限、适用范围和知识产权归属。', terms: ['排他', '独家', '竞业', '不得转租', '知识产权归属', '永久免费授权'] },
    { name: '争议解决', note: '确认解决地点、方式及费用由谁承担。', terms: ['指定管辖', '仲裁', '诉讼费用由乙方承担'] }
  ];
  let latestHits = [];

  function scan(text) {
    const hits = [];
    for (const group of groups) {
      for (const term of group.terms) {
        const index = text.indexOf(term);
        if (index >= 0) hits.push({ category: group.name, note: group.note, term, index });
      }
    }
    return hits.sort((a, b) => a.index - b.index);
  }

  function appendHighlighted(target, text, hits) {
    target.replaceChildren(); let cursor = 0;
    const ranges = [...hits].sort((a, b) => a.index - b.index).map((hit) => ({ start: hit.index, end: hit.index + hit.term.length, term: hit.term }));
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range.start < last.end) { if (range.end > last.end) { last.end = range.end; last.term = text.slice(last.start, last.end); } }
      else merged.push({ ...range });
    }
    for (const range of merged) {
      target.append(document.createTextNode(text.slice(cursor, range.start)));
      const mark = document.createElement('mark'); mark.textContent = text.slice(range.start, range.end); target.append(mark); cursor = range.end;
    }
    target.append(document.createTextNode(text.slice(cursor)));
  }

  function render() {
    const text = input.value; latestHits = scan(text); $('terms-count').textContent = text.trim() ? `已扫描 ${Array.from(text).length} 字 · 命中 ${latestHits.length} 类关键词` : '等待输入';
    result.replaceChildren();
    if (!text.trim()) { const empty = document.createElement('p'); empty.className = 'empty-note'; empty.textContent = '输入文字后会按本地关键词规则显示提醒。'; result.append(empty); return; }
    if (!latestHits.length) { const empty = document.createElement('p'); empty.className = 'empty-note'; empty.textContent = '暂未命中预设关键词。没有命中不代表条款没有风险，请结合上下文阅读。'; result.append(empty); return; }
    const preview = document.createElement('div'); preview.className = 'highlighted-text'; appendHighlighted(preview, text, latestHits); result.append(preview);
    for (const group of groups) {
      const matched = latestHits.filter((hit) => hit.category === group.name); if (!matched.length) continue;
      const card = document.createElement('article'); card.className = 'risk-group';
      const title = document.createElement('h3'); title.textContent = `${group.name} · ${matched.length}`;
      const note = document.createElement('p'); note.textContent = group.note;
      const chips = document.createElement('div'); chips.className = 'risk-chips';
      for (const hit of matched) { const chip = document.createElement('span'); chip.className = 'risk-chip'; chip.textContent = hit.term; chips.append(chip); }
      card.append(title, note, chips); result.append(card);
    }
  }

  function redactSensitive(text) {
    return text.replace(/\b1[3-9]\d{9}\b/g, '[手机号]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[邮箱]')
      .replace(/\b\d{17}[\dXx]\b/g, '[身份证]');
  }

  function buildQuestion() {
    if (!input.value.trim()) { output.value = ''; LocalKit.announce('请先粘贴需要检查的条款'); return ''; }
    const summary = latestHits.length ? latestHits.map((hit) => `- ${hit.category}：“${hit.term}”——${hit.note}`).join('\n') : '- 本地预设关键词暂未命中，请仍然结合上下文审阅。';
    const prompt = `请帮我逐条解释下面合同条款的含义、可能的实际影响、需要向对方确认的问题，以及可协商的修改方向。请说明不确定之处，不要替代律师意见。\n\n本地关键词提醒：\n${summary}\n\n合同内容（已做常见格式脱敏，请继续检查是否有可识别信息）：\n${redactSensitive(input.value)}`;
    output.value = prompt; return prompt;
  }

  input.addEventListener('input', render);
  $('terms-example').addEventListener('click', () => {
    input.value = '【虚构示例】星河公寓租赁条款：租期内押金不退，退租需支付违约金。房东有权单方变更收费标准，无需通知租客。平台保留最终解释权。争议由指定管辖法院处理。联系邮箱 demo@example.com，电话 13800138000。';
    render(); LocalKit.announce('已载入虚构条款示例');
  });
  $('terms-clear').addEventListener('click', () => { input.value = ''; output.value = ''; render(); input.focus(); LocalKit.announce('合同内容已清空'); });
  $('build-question').addEventListener('click', () => { if (buildQuestion()) LocalKit.announce('已生成脱敏提问，请检查预览'); });
  $('copy-question').addEventListener('click', () => LocalKit.copy(output.value));
  render();
  window.termsCheckTool = Object.freeze({ scan, redactSensitive, buildQuestion });
})();
