/* Keyword reminders are a local first pass, not legal analysis. */
(() => {
  const $ = (id) => document.getElementById(id);
  const input = $('terms-input'); const result = $('risk-results'); const output = $('question-output');
  const groups = [
    { name: 'Fees & renewals', note: 'Check the trigger, amount, timing, and whether charges can be refunded.', terms: ['auto-renew', 'non-refundable', 'late fee', 'security deposit', 'liquidated damages', 'fee', 'penalty'] },
    { name: 'One-sided terms', note: 'Look for wording that gives one side broad control or removes its responsibility.', terms: ['sole discretion', 'waive', 'indemnify', 'without notice', 'at any time', 'no liability'] },
    { name: 'Restrictions & ownership', note: 'Confirm the scope, duration, and what rights you give up.', terms: ['non-compete', 'exclusive', 'perpetual license', 'intellectual property', 'sublet', 'assignment'] },
    { name: 'Disputes', note: 'Check where disputes must be handled and who pays the related costs.', terms: ['binding arbitration', 'governing law', 'venue', 'attorney fees', 'jurisdiction'] }
  ];
  let latestHits = [];
  function scan(text) {
    const hits = [];
    for (const group of groups) for (const term of group.terms) {
      const regex = new RegExp(`\\b${term}\\b`, 'gi');
      for (const match of text.matchAll(regex)) hits.push({ category: group.name, note: group.note, term: match[0], index: match.index });
    }
    return hits.sort((a, b) => a.index - b.index);
  }
  function appendHighlighted(target, text, hits) {
    target.replaceChildren(); let cursor = 0; const ranges = [];
    for (const hit of [...hits].sort((a, b) => a.index - b.index)) { const end = hit.index + hit.term.length; const last = ranges[ranges.length - 1]; if (last && hit.index < last.end) continue; ranges.push({ start: hit.index, end }); }
    for (const range of ranges) { target.append(document.createTextNode(text.slice(cursor, range.start))); const mark = document.createElement('mark'); mark.textContent = text.slice(range.start, range.end); target.append(mark); cursor = range.end; }
    target.append(document.createTextNode(text.slice(cursor)));
  }
  function render() {
    const text = input.value; latestHits = scan(text); $('terms-count').textContent = text.trim() ? `Scanned ${Array.from(text).length} characters · ${latestHits.length} matches` : 'Waiting for text'; result.replaceChildren();
    if (!text.trim()) { const empty = document.createElement('p'); empty.className = 'empty-note'; empty.textContent = 'Paste an agreement to see local keyword hints.'; result.append(empty); return; }
    if (!latestHits.length) { const empty = document.createElement('p'); empty.className = 'empty-note'; empty.textContent = 'No listed phrases found. That does not mean the agreement has no risks.'; result.append(empty); return; }
    const preview = document.createElement('div'); preview.className = 'highlighted-text'; appendHighlighted(preview, text, latestHits); result.append(preview);
    for (const group of groups) { const matched = latestHits.filter((hit) => hit.category === group.name); if (!matched.length) continue; const card = document.createElement('article'); card.className = 'risk-group'; const title = document.createElement('h3'); title.textContent = `${group.name} · ${matched.length}`; const note = document.createElement('p'); note.textContent = group.note; const chips = document.createElement('div'); chips.className = 'risk-chips'; for (const hit of matched) { const chip = document.createElement('span'); chip.className = 'risk-chip'; chip.textContent = hit.term; chips.append(chip); } card.append(title, note, chips); result.append(card); }
  }
  function luhnValid(value) { const digits = value.replace(/\D/g, ''); if (digits.length < 13 || digits.length > 19) return false; let sum = 0; let double = false; for (let index = digits.length - 1; index >= 0; index -= 1) { let digit = Number(digits[index]); if (double) { digit *= 2; if (digit > 9) digit -= 9; } sum += digit; double = !double; } return sum % 10 === 0; }
  function redactSensitive(text) {
    let result = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
      .replace(/\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g, '[SSN]')
      .replace(/(?<!\d)(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?!\d)/g, '[phone]');
    return result.replace(/(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g, (value) => luhnValid(value) ? '[card]' : value);
  }
  function buildQuestion() {
    if (!input.value.trim()) { output.value = ''; LocalKit.announce('Paste an agreement first'); return ''; }
    const summary = latestHits.length ? latestHits.map((hit) => `- ${hit.category}: “${hit.term}” — ${hit.note}`).join('\n') : '- No phrases from the short local list were found. Please still review the context.';
    output.value = `Please explain the clauses below in plain English. For each one, describe its practical effect, questions I should ask, and a reasonable change I could request. Flag uncertainty and do not present this as legal advice.\n\nLocal keyword hints:\n${summary}\n\nAgreement text (common contact and account details have been redacted; check for anything else identifiable):\n${redactSensitive(input.value)}`;
    return output.value;
  }
  input.addEventListener('input', render);
  $('terms-example').addEventListener('click', () => { input.value = 'FICTIONAL EXAMPLE — Northstar Apartments: The security deposit is non-refundable. The lease will auto-renew unless notice is received 90 days before the end date. The landlord may change fees at its sole discretion and without notice. The tenant agrees to indemnify the landlord and waive claims. Disputes are subject to binding arbitration. Contact: demo@example.com, (415) 555-0138, SSN 123-45-6789.'; render(); LocalKit.announce('Fictional example loaded'); });
  $('terms-clear').addEventListener('click', () => { input.value = ''; output.value = ''; render(); input.focus(); LocalKit.announce('Agreement cleared'); });
  $('build-question').addEventListener('click', () => { if (buildQuestion()) LocalKit.announce('Redacted prompt is ready to review'); }); $('copy-question').addEventListener('click', () => LocalKit.copy(output.value));
  render(); window.termsCheckTool = Object.freeze({ scan, redactSensitive, buildQuestion });
})();
