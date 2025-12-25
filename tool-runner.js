
import { callAI } from './api-client.js';

function $(sel, root=document){return root.querySelector(sel)}
function $all(sel, root=document){return Array.from(root.querySelectorAll(sel))}

function serializeForm(form){
  const out = {};
  const fd = new FormData(form);
  for (const [k,v] of fd.entries()) {
    if (out[k]) {
      // handle multi-values
      out[k] = Array.isArray(out[k]) ? out[k].concat(v) : [out[k], v];
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function runTool(form){
  const task = form.dataset.task;
  const output = $('#output', form.closest('.container')) || $('#output');
  const btn = $('#btnRun', form) || $('button[type="submit"]', form);
  const clear = $('#btnClear', form);

  const payload = serializeForm(form);
  // normalize whitespace
  for (const k of Object.keys(payload)) {
    if (typeof payload[k] === 'string') payload[k] = payload[k].trim();
  }

  if (btn) btn.disabled = true;
  if (output) output.textContent = 'Đang xử lý...';

  try {
    const text = await callAI(task, payload);
    if (output) output.textContent = text;
  } catch (e) {
    if (output) output.textContent = 'Lỗi: ' + (e?.message || e);
  } finally {
    if (btn) btn.disabled = false;
  }

  if (clear) {
    clear.addEventListener('click', () => {
      form.reset();
      if (output) output.textContent = 'Kết quả sẽ hiển thị ở đây...';
    }, { once: true });
  }
}

function init(){
  $all('form.tool-form').forEach(form => {
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      runTool(form);
    });
  });
}

init();
