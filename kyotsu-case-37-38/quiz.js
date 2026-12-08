// 問題編：共通科目（第37・38回）の事例問題 全53問を、7つの項目ごとに解く。分析編（app.js）とは独立して動く。
import {data} from './data.js';
import {practiceData} from './practice-data.js';
import {goldenNotes} from './golden-notes.js';
import {caseEvidence} from './case-evidence.js';
import {classification} from './classification.js';

const HANA = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#fff" stroke="#f2605a" stroke-linejoin="round"><path d="M30.0 24.5Q28.4 16.1 41.4 7.8L50.0 14.0L58.6 7.8Q71.6 16.1 70.0 24.5Q77.5 20.4 89.4 30.2L86.1 40.3L94.7 46.5Q90.8 61.4 82.3 62.5Q88.5 68.4 82.9 82.7L72.3 82.7L69.0 92.8Q53.6 93.7 50.0 86.0Q46.4 93.7 31.0 92.8L27.7 82.7L17.1 82.7Q11.5 68.4 17.7 62.5Q9.2 61.4 5.3 46.5L13.9 40.3L10.6 30.2Q22.5 20.4 30.0 24.5Z" stroke-width="6"/><path d="M33.8 29.8Q32.8 23.3 43.1 16.7L50.0 21.5L56.9 16.7Q67.2 23.3 66.2 29.8Q72.0 26.7 81.5 34.5L79.0 42.6L85.7 47.6Q82.6 59.5 76.2 60.5Q80.8 65.1 76.3 76.6L67.9 76.7L65.2 84.6Q52.9 85.4 50.0 79.5Q47.1 85.4 34.8 84.6L32.1 76.7L23.7 76.6Q19.2 65.1 23.8 60.5Q17.4 59.5 14.3 47.6L21.0 42.6L18.5 34.5Q28.0 26.7 33.8 29.8Z" stroke-width="2.2"/></g><text x="50" y="59.5" text-anchor="middle" font-size="19" font-weight="900" fill="#ee4f49">クリア</text></svg>';
// 問題編は、共通科目の事例問題を全問（53問）収録。分析編の分類（社会保障制度／それ以外の知識／対応系）に沿って7項目に分ける。
const EVENTS = [
  {key: 'money', name: '就労・生活費', image: 'earnings', tone: '#aa6b2d'},
  {key: 'right', name: '権利擁護', image: 'guardian', tone: '#718844'},
  {key: 'justice', name: '更生保護', image: 'reentry', tone: '#a75e61'},
  {key: 'community', name: '医療・住まい・地域', image: 'community', tone: '#357ea1'},
  {key: 'science', name: '医学・心理・社会学', image: 'medical', tone: '#3f7f8f'},
  {key: 'method', name: 'ソーシャルワーク・調査', image: 'university', tone: '#6f64a6'},
  {key: 'response', name: '対応系（黄金の法則）', image: 'care', tone: '#247c69'}
];
function sectionKey(q) {
  const category = classification[`${q.round}-${q.number}`][0];
  if (category === 'response') return 'response';
  if (category === 'social') {
    if (q.event === 'job' || q.event === 'inc') return 'money';
    if (q.event === 'right') return 'right';
    if (q.event === 'justice' || `${q.round}-${q.number}` === '37-70') return 'justice';
    return 'community';
  }
  return q.subject <= 2 ? 'science' : 'method';
}
const examFor = new Map(data.exams.map(exam => [exam.round, exam]));
const idOf = q => `${q.round}-${q.number}`;
for (const event of EVENTS) {
  event.questions = data.questions
    .filter(q => sectionKey(q) === event.key)
    .sort((a, b) => a.round - b.round || a.number - b.number);
}
const ALL = EVENTS.flatMap(event => event.questions);
const BYID = new Map(ALL.map(q => [idOf(q), q]));
const sectionOf = id => EVENTS.findIndex(event => event.questions.some(q => idOf(q) === id));
const KEY = 'itosoken-kyotsu-case-quiz-v1';
const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);

let answers = {}, results = {}, history = {}, storageOK = true;
const answerOf = id => practiceData[id].answer;
const isCorrect = (id, picked) => { const right = answerOf(id); return picked.length === right.length && right.every(n => picked.includes(n)); };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && saved.version === 1) {
    for (const id of BYID.keys()) {
      const picked = saved.answers?.[id];
      const valid = Array.isArray(picked) && picked.length && picked.length <= answerOf(id).length && new Set(picked).size === picked.length && picked.every(n => Number.isInteger(n) && n >= 1 && n <= 5);
      if (!valid) continue;
      answers[id] = picked;
      if (picked.length === answerOf(id).length) results[id] = isCorrect(id, picked) ? 'correct' : 'wrong';
      const past = saved.history?.[id] || results[id];
      if (past === 'correct' || past === 'wrong') history[id] = past;
    }
    for (const id of BYID.keys()) if (!history[id] && ['correct', 'wrong'].includes(saved.history?.[id])) history[id] = saved.history[id];
  }
} catch (error) { storageOK = false; }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({version: 1, answers, results, history})); storageOK = true; } catch (error) { storageOK = false; }
}
const nCorrect = list => list.filter(q => history[idOf(q)] === 'correct').length;

/* ---------- 分析編と問題編の切り替え ---------- */
let page = 'analysis';
const pos = {analysis: 0, quiz: 0};
function show(next, target) {
  if (next !== page) {
    pos[page] = window.scrollY;
    page = next;
    $('analysis-page').hidden = next !== 'analysis';
    $('quiz-page').hidden = next !== 'quiz';
    for (const button of document.querySelectorAll('.pagetabs button')) {
      const on = button.dataset.page === next;
      button.classList.toggle('selected', on);
      button.setAttribute('aria-pressed', String(on));
    }
    if (!target) window.scrollTo({top: pos[next], behavior: 'instant'});
  }
  if (target) $(target)?.scrollIntoView({behavior: 'instant', block: 'start'});
}

/* ---------- 問題の表示 ---------- */
function goldenReview(q, id) {
  const note = goldenNotes[id];
  if (!note) return '';
  const right = answerOf(id);
  const emphasize = text => escape(text).replace(/「([^「」]+)」/gu, '<strong>「$1」</strong>');
  return `<div class="cq-golden"><b class="cq-golden-h">黄金の法則で読む</b><p>${emphasize(note.tip)}</p>
    <ol>${note.reasons.map((reason, index) => `<li><span class="cq-verdict ${right.includes(index + 1) ? 'ok' : 'ng'}">${index + 1}　${right.includes(index + 1) ? '○ 適切' : '× 不適切'}</span>${emphasize(reason)}</li>`).join('')}</ol></div>`;
}
// 解答後だけ、事例文のうち解答の根拠になる部分に下線を引く。
function caseText(id, text, graded) {
  const phrases = graded ? caseEvidence[id] || [] : [];
  const ranges = phrases.map(phrase => [text.indexOf(phrase), phrase.length]).filter(([start]) => start >= 0).sort((a, b) => a[0] - b[0]);
  let html = '', cursor = 0;
  for (const [start, length] of ranges) {
    if (start < cursor) continue;
    html += escape(text.slice(cursor, start)) + `<mark class="cq-evidence">${escape(text.slice(start, start + length))}</mark>`;
    cursor = start + length;
  }
  return html + escape(text.slice(cursor));
}
const BIG_MARK = {
  correct: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="none" stroke="#e23b3b" stroke-width="11"/></svg>',
  wrong: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 18 82 82M82 18 18 82" fill="none" stroke="#2f5fb3" stroke-width="12" stroke-linecap="round"/></svg>'
};
function question(q, index, total) {
  const id = idOf(q), item = practiceData[id], picked = answers[id] || [], graded = Boolean(results[id]), need = item.answer.length;
  const subject = examFor.get(q.round).subjects[q.subject].name;
  const hasEvidence = graded && (caseEvidence[id] || []).length > 0;
  return `<article class="cq-question${graded ? ' is-' + results[id] : ''}" id="cq-${id}">
    <div class="cq-top"><span class="cq-num">第${q.round}回　問題${q.number}<small>${escape(subject)}</small></span>
      ${graded ? `<span class="cq-judge ${results[id]}">${BIG_MARK[results[id]]}<b>${results[id] === 'correct' ? '正解' : '不正解'}</b></span>` : `<span class="cq-order">${index + 1} / ${total}</span>`}</div>
    <div class="cq-case"><strong>事例${hasEvidence ? '<small>下線は、解答の根拠になる部分です。</small>' : ''}</strong>${caseText(id, item.case, graded)}</div>
    <p class="cq-prompt">${escape(item.prompt)}</p>
    ${item.note ? `<p class="cq-note">（注）${escape(item.note)}</p>` : ''}
    <p class="cq-count">${need === 2 ? `2つ選んでください。（選択数 ${picked.length} / 2）` : '1つ選んでください。'}</p>
    <div class="cq-options" role="group" aria-label="選択肢">${item.choices.map((choice, i) => `<button type="button" class="cq-option${graded ? (item.answer.includes(i + 1) ? ' is-right' : picked.includes(i + 1) ? ' is-miss' : '') : ''}" data-answer="${id}" data-value="${i + 1}" aria-pressed="${picked.includes(i + 1)}" ${graded ? 'disabled' : ''}><span class="cq-optnum">${i + 1}</span><span class="cq-opttext">${escape(choice)}</span>${graded && item.answer.includes(i + 1) ? '<span class="cq-opttag right">○ 正答</span>' : graded && picked.includes(i + 1) ? '<span class="cq-opttag miss">× 選んだ答え</span>' : ''}</button>`).join('')}</div>
    ${graded ? `<div class="cq-explain"><p class="cq-key">正答：${item.answer.join('・')}<small>回答：${[...picked].sort((a, b) => a - b).join('・')}</small></p>
      <p><b>解答のポイント</b>　${escape(item.point)}</p>${goldenReview(q, id)}</div>` : ''}
  </article>`;
}
function sectionResult(i) {
  const list = EVENTS[i].questions, done = list.every(q => results[idOf(q)]), wrong = list.filter(q => results[idOf(q)] === 'wrong').length;
  const back = `<button type="button" data-back>← 分析編に戻る</button><button type="button" data-top>↑ トップに戻る</button>`;
  if (!done) return `<div class="cq-foot">${back}</div>`;
  if (!wrong) return `<section class="cq-result cleared"><div class="cq-clear-row">${HANA.replace('クリア', '正解')}<div><strong class="cq-clear-ttl">全問正解！</strong><p>一覧に「クリア」が付きました。</p></div></div>
    <div class="cq-actions"><button type="button" class="cq-primary" data-back>← 分析編に戻る</button><button type="button" class="cq-primary" data-top>↑ トップに戻る</button><button type="button" data-reset="${i}">最初から解き直す</button></div></section>`;
  return `<section class="cq-result"><div><strong class="cq-score">${list.length - wrong}</strong> / ${list.length} 問正解</div><p>間違えた${wrong}問だけを解き直して、正解すれば一覧に「クリア」が付きます。</p>
    <div class="cq-actions"><button type="button" class="cq-primary" data-redo="${i}">間違えた${wrong}問を解き直す</button>${back}</div></section>`;
}
function boardTile(i) {
  const event = EVENTS[i], list = event.questions, correct = nCorrect(list), clear = correct === list.length;
  return `<button type="button" class="cq-tile" data-goto="cq-sec-${i}" style="--tone:${event.tone}">
    <span class="cq-tile-head"><span class="cq-tile-no">${i + 1}</span>${clear ? `<span class="cq-stamp">${HANA}</span>` : `<span class="cq-pill">${list.length} 問</span>`}</span>
    <img src="./assets/life/${event.image}.webp" alt="" width="96" height="96" loading="lazy">
    <span class="cq-tile-name">${event.name}</span>
    <span class="cq-tile-foot">${clear ? '全問正解' : `正解数 ${correct} / ${list.length}`}</span>
    <span class="cq-track"><i style="width:${100 * correct / list.length}%"></i></span></button>`;
}
function buildQuiz() {
  let html = `<section class="wrap cq-intro"><p class="hero-label">社会福祉士・精神保健福祉士 国家試験 <span></span> 第37・38回</p><h1>問題編<small>共通科目の事例 全${ALL.length}問</small></h1>
    <div class="cq-guide"><img src="./assets/lecturer.png" width="403" height="430" alt=""><p class="cq-bubble">答えを選ぶと、その場で正解と解説が出ます。第37・38回の共通科目の事例問題を、全問収録しました。全問正解した項目には「クリア」が付きます。</p></div>
    <div class="cq-stats" id="cq-stats"></div><h2 class="cq-board-h">一覧</h2><div class="cq-board" id="cq-board"></div></section><div class="wrap">`;
  EVENTS.forEach((event, i) => {
    html += `<section class="cq-sec" id="cq-sec-${i}" style="--tone:${event.tone}"><div class="cq-sec-head"><img class="cq-sec-img" src="./assets/life/${event.image}.webp" alt="" width="96" height="96"><h2><span>${i + 1}</span><i>${event.name}</i></h2><span id="cq-count-${i}"></span></div>
      <p class="cq-hint">選択肢を選ぶと、その場で採点します。2つ選ぶ問題は、2つ目を選んだときに採点します。</p>
      <div id="cq-list-${i}">${event.questions.map((q, k) => question(q, k, event.questions.length)).join('')}</div><div id="cq-result-${i}"></div></section>`;
  });
  html += `<div class="cq-page-end"><button type="button" data-top>↑ トップに戻る</button><button type="button" data-back>← 分析編に戻る</button></div>
    <p class="cq-storage" id="cq-storage"></p></div>`;
  $('quiz-page').innerHTML = html;
}
let resetArmed = false;
function refresh(only) {
  const list = only === undefined ? EVENTS.map((event, i) => i) : [only];
  for (const i of list) {
    $(`cq-count-${i}`).textContent = `正解数 ${nCorrect(EVENTS[i].questions)} / ${EVENTS[i].questions.length}`;
    $(`cq-result-${i}`).innerHTML = sectionResult(i);
  }
  $('cq-board').innerHTML = EVENTS.map((event, i) => boardTile(i)).join('');
  const cleared = EVENTS.filter(event => nCorrect(event.questions) === event.questions.length).length;
  $('cq-stats').innerHTML = `<div><strong>${nCorrect(ALL)}<small> / ${ALL.length}</small></strong><span>正解した問題</span></div><div><strong>${cleared}<small> / ${EVENTS.length}</small></strong><span>クリアした項目</span></div>`;
  $('cq-storage').innerHTML = `${storageOK ? '学習記録は、お使いの端末のブラウザ内に保存されます。' : 'この環境では学習記録を保存できません。画面を閉じると記録が消えます。'}　<button type="button" class="cq-quiet" data-resetall>${resetArmed ? '本当に消去する（元に戻せません）' : '記録をすべて消去'}</button>`;
  const cta = $('quiz-cta-count');
  if (cta) cta.textContent = `${ALL.length}問`;
}
function rerender(i) {
  const list = EVENTS[i].questions;
  $(`cq-list-${i}`).innerHTML = list.map((q, k) => question(q, k, list.length)).join('');
  refresh(i);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const d = button.dataset;
  if (!('resetall' in d) && resetArmed) { resetArmed = false; refresh(); }
  if (button.closest('.pagetabs')) { show(d.page); return; }
  if ('goquiz' in d) { show('quiz'); window.scrollTo({top: 0, behavior: 'instant'}); return; }
  if ('top' in d) { window.scrollTo({top: 0, behavior: 'instant'}); return; }
  if ('back' in d) { show('analysis', 'event-title'); return; }
  if (d.goto) { $(d.goto)?.scrollIntoView({behavior: 'instant', block: 'start'}); return; }
  if (d.redo !== undefined) {
    const i = Number(d.redo), ids = EVENTS[i].questions.map(idOf).filter(id => results[id] === 'wrong');
    for (const id of ids) { delete answers[id]; delete results[id]; }
    save(); rerender(i); $(`cq-${ids[0]}`)?.scrollIntoView({behavior: 'instant', block: 'start'});
    return;
  }
  if (d.reset !== undefined) {
    const i = Number(d.reset);
    for (const q of EVENTS[i].questions) { const id = idOf(q); delete answers[id]; delete results[id]; delete history[id]; }
    save(); rerender(i); $(`cq-sec-${i}`).scrollIntoView({behavior: 'instant', block: 'start'});
    return;
  }
  if ('resetall' in d) {
    if (!resetArmed) { resetArmed = true; refresh(); return; }
    resetArmed = false; answers = {}; results = {}; history = {}; save(); buildQuiz(); refresh(); window.scrollTo({top: 0, behavior: 'instant'});
    return;
  }
  if (d.answer) {
    const id = d.answer, value = Number(d.value), need = answerOf(id).length;
    if (results[id]) return;
    const prior = answers[id] || [];
    answers[id] = need === 1 ? [value] : prior.includes(value) ? prior.filter(n => n !== value) : [...prior, value].sort((a, b) => a - b);
    const ready = answers[id].length === need;
    if (ready) { results[id] = isCorrect(id, answers[id]) ? 'correct' : 'wrong'; history[id] = results[id]; }
    save();
    const i = sectionOf(id), list = EVENTS[i].questions, q = BYID.get(id);
    $(`cq-${id}`).outerHTML = question(q, list.indexOf(q), list.length);
    if (ready) {
      refresh(i);
      if (list.every(item => results[idOf(item)])) $(`cq-result-${i}`).scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  }
});
buildQuiz();
refresh();
