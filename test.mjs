import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';

const html = readFileSync('index.html', 'utf8');
const treeJson = readFileSync('tree.json','utf8');
const dom = new JSDOM(html, { runScripts: 'dangerously', resources: 'usable', url: 'http://localhost/',
  beforeParse(window) {
    window.fetch = async () => ({ ok: true, json: async () => JSON.parse(treeJson) });
    Object.defineProperty(window, 'crypto', { value: { subtle: { digest: async () => new Uint8Array(32).buffer } }, configurable: true });
    window.alert = () => {}; window.confirm = () => true; window.prompt = () => null;
  }
});
const { window } = dom;

let errs = [];
window.addEventListener('error', e => errs.push('ERROR: ' + e.message));
window.onerror = (m) => errs.push('ONERROR: ' + m);

await new Promise(r => setTimeout(r, 300)); // let boot/loadTreeFile resolve

function check(label){
  const region = window.document.querySelector('#treeRegion');
  const phase = window.document.querySelector('#phase').textContent;
  const leaves = region.querySelectorAll('.leaf').length;
  console.log(`${label}: phase=${phase} leaves=${leaves} action-buttons=${window.document.querySelectorAll('.action .btn').length}`);
}

// composing: drive state machine directly via the page's globals isn't exposed,
// so simulate by clicking through. Idle render first:
check('boot(idle)');

// click Unfold
const unfold = [...window.document.querySelectorAll('.btn')].find(b=>b.textContent==='Unfold');
if (!unfold) errs.push('no Unfold button');
else { unfold.disabled = false; unfold.click(); }
await new Promise(r => setTimeout(r, 2500)); // streaming ticks -> composing
check('after-unfold(composing)');

// toggle a bool leaf, cycle an enum, edit mode -> ensure no crash
const toggles = window.document.querySelectorAll('.toggle');
if (toggles[0]) toggles[0].click();
const pills = window.document.querySelectorAll('.mode-pill button');
if (pills[0]) pills[0].click(); // allow
check('after-edits');

// sign
const signBtn = [...window.document.querySelectorAll('.btn')].find(b=>/Sign|dispatch|Commit/i.test(b.textContent));
if (!signBtn) errs.push('no Sign button'); else signBtn.click();
await new Promise(r => setTimeout(r, 900)); // signing pause -> executing
check('after-sign');

// mid-execution snapshot
const ev = window.document.querySelectorAll('.evidence .ev-line').length;
const counters = window.document.querySelectorAll('.counter').length;
console.log(`mid-exec: evidence-lines=${ev} counters=${counters}`);
await new Promise(r => setTimeout(r, 18000)); // let execution stream finish
check('after-exec');
console.log('final phase:', window.document.querySelector('#phase').textContent);
const audit = window.document.querySelector('.audit pre');
console.log('audit rendered:', !!audit, audit ? '('+audit.textContent.length+' chars)' : '');

console.log('\nERRORS:', errs.length ? errs : 'none');
process.exit(errs.length ? 1 : 0);
