// Wersja 0.30: ucięta, pusta albo odmowna odpowiedź Claude nie udaje gotowej
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');
E("aiCfg.key = 'test'");
let sent = null;
const reply = (stop_reason, text) => { w.fetch = async (_u, o) => { sent = JSON.parse(o.body); return { ok: true, status: 200, json: async () => ({ stop_reason, content: text ? [{ type: 'text', text }] : [] }) }; }; };
const ask = async () => { E('ai.msgs = []; openAI()'); await E("askAI('Napisz mail')"); return d.querySelector('.ai-msg.a .ai-bubble').textContent.replace(/\s+/g, ' '); };
(async () => {
  reply('end_turn', 'Dzień dobry, wracam z ofertą.');
  let t = await ask();
  ok(t.includes('wracam z ofertą') && !t.includes('ucięta'), 'pełna odpowiedź bez ostrzeżenia');
  ok(sent.max_tokens >= 8000, 'limit mieści myślenie i odpowiedź');

  reply('max_tokens', 'Dzień dobry, wracam z');
  t = await ask();
  ok(t.includes('wracam z') && t.includes('Odpowiedź jest ucięta'), 'ucięta odpowiedź ma ostrzeżenie');

  reply('max_tokens', '');
  t = await ask();
  ok(t.includes('zabrakło miejsca') && !t.includes('(pusta odpowiedź)'), 'pusta odpowiedź: powód i tryb lokalny');

  reply('refusal', 'Nie mogę');
  t = await ask();
  ok(t.includes('odmówił') && !t.includes('Nie mogę'), 'odmowa: powód i tryb lokalny');

  reply('end_turn', 'Oto dane: {"company":{"name":"Meble Dębowe"}}');
  ok((await E("aiExtract('test')")).company.name === 'Meble Dębowe', 'głos: poprawny JSON');
  reply('max_tokens', '{"company":{"name":"Meble"},"contact":{');
  let err = ''; await E("aiExtract('test')").catch(e => { err = e.message; });
  ok(err === 'niepełna odpowiedź', 'głos: ucięty JSON odrzucony');
  done(errs);
})();
