const COLORS = [
  '#4E9AF1','#E25C5C','#3EC97A','#F5A623',
  '#9B59B6','#1ABC9C','#E67E22','#E91E8C',
  '#00BCD4','#FF5722','#8BC34A','#673AB7'
];

let imgW = 1024, imgH = 1024;
let bboxes = [];
let drawing = false, startX = 0, startY = 0, curX = 0, curY = 0;
let selectedIdx = -1;
let colorCounter = 0;
const globalPalette = [];

const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const DISPLAY_MAX = 520;

/* ── Canvas sizing ── */
function getScale() {
  return Math.min(DISPLAY_MAX / imgW, DISPLAY_MAX / imgH);
}

function initCanvas() {
  const s = getScale();
  canvas.width  = Math.round(imgW * s);
  canvas.height = Math.round(imgH * s);
  canvas.style.width  = canvas.width  + 'px';
  canvas.style.height = canvas.height + 'px';
  redraw();
}

/* ── Coordinate helpers ── */
function toNorm(px, dim) {
  return Math.round(px / (dim === 'x' ? canvas.width : canvas.height) * 1000);
}

/* ── Drawing ── */
function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // checkerboard bg
  const size = 20;
  for (let y = 0; y < canvas.height; y += size) {
    for (let x = 0; x < canvas.width; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? '#e8e8e8' : '#d8d8d8';
      ctx.fillRect(x, y, size, size);
    }
  }

  bboxes.forEach((b, i) => {
    const x1 = b.x1 * canvas.width  / 1000;
    const y1 = b.y1 * canvas.height / 1000;
    const x2 = b.x2 * canvas.width  / 1000;
    const y2 = b.y2 * canvas.height / 1000;

    ctx.save();
    ctx.strokeStyle = b.color;
    ctx.lineWidth   = i === selectedIdx ? 2.5 : 1.5;
    ctx.setLineDash(i === selectedIdx ? [] : [5, 3]);
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    ctx.setLineDash([]);

    ctx.fillStyle = b.color + '28';
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);

    // label
    const label = `${i + 1}  ${b.desc ? b.desc.substring(0, 20) : ''}`;
    const pad = 4;
    ctx.font = '500 11px Inter, sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = b.color;
    ctx.fillRect(x1, y1, tw + pad * 2, 18);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x1 + pad, y1 + 13);
    ctx.restore();
  });

  // live preview while drawing
  if (drawing) {
    const x = Math.min(startX, curX), y = Math.min(startY, curY);
    const w = Math.abs(curX - startX), h = Math.abs(curY - startY);
    ctx.save();
    ctx.strokeStyle = '#378ADD';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#378ADD1a';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
}

/* ── Mouse events ── */
function getCanvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function hitTest(x, y) {
  for (let i = bboxes.length - 1; i >= 0; i--) {
    const b = bboxes[i];
    const x1 = b.x1 * canvas.width  / 1000;
    const y1 = b.y1 * canvas.height / 1000;
    const x2 = b.x2 * canvas.width  / 1000;
    const y2 = b.y2 * canvas.height / 1000;
    if (x >= x1 && x <= x2 && y >= y1 && y <= y2) return i;
  }
  return -1;
}

canvas.addEventListener('mousedown', e => {
  const p = getCanvasPos(e);
  const hit = hitTest(p.x, p.y);
  if (hit >= 0) { selectBbox(hit); return; }
  drawing = true; startX = p.x; startY = p.y; curX = p.x; curY = p.y;
});

canvas.addEventListener('mousemove', e => {
  if (!drawing) return;
  const p = getCanvasPos(e); curX = p.x; curY = p.y; redraw();
});

canvas.addEventListener('mouseup', e => {
  if (!drawing) return;
  drawing = false;
  const p = getCanvasPos(e);
  const x1 = toNorm(Math.min(startX, p.x), 'x');
  const y1 = toNorm(Math.min(startY, p.y), 'y');
  const x2 = toNorm(Math.max(startX, p.x), 'x');
  const y2 = toNorm(Math.max(startY, p.y), 'y');
  if (Math.abs(x2 - x1) < 8 || Math.abs(y2 - y1) < 8) { redraw(); return; }
  const color = COLORS[colorCounter % COLORS.length]; colorCounter++;
  bboxes.push({ x1, y1, x2, y2, color, type: 'obj', desc: '', text: '', palette: [] });
  selectBbox(bboxes.length - 1);
  renderBboxList();
  updateJson();
});

canvas.addEventListener('mouseleave', () => { if (drawing) { drawing = false; redraw(); } });

/* ── Bbox selection & editing ── */
function selectBbox(i) {
  selectedIdx = i;
  renderBboxList();
  renderBboxEditor();
  redraw();
}

function renderBboxList() {
  const el = document.getElementById('bbox-list');
  if (!bboxes.length) {
    el.innerHTML = '<p class="no-bbox">No bbox. Draw on canvas.</p>';
    return;
  }
  el.innerHTML = bboxes.map((b, i) => `
    <div class="bbox-item${i === selectedIdx ? ' active' : ''}" onclick="selectBbox(${i})">
      <div class="bbox-item-header">
        <div class="bbox-dot" style="background:${b.color}"></div>
        <span class="bbox-title">${i + 1}. [${b.type}] ${b.desc ? b.desc.substring(0, 26) : '<span style="opacity:.5">without description</span>'}</span>
        <button class="bbox-del" onclick="event.stopPropagation();deleteBbox(${i})" title="Elimina">×</button>
      </div>
      <div class="bbox-coords">[y:${b.y1} x:${b.x1} → y:${b.y2} x:${b.x2}]</div>
    </div>`).join('');
}

function renderBboxEditor() {
  const ed = document.getElementById('bbox-editor');
  if (selectedIdx < 0 || selectedIdx >= bboxes.length) {
    ed.style.display = 'none'; return;
  }
  ed.style.display = 'block';
  const b = bboxes[selectedIdx];
  document.getElementById('el-type').value = b.type;
  document.getElementById('el-desc').value = b.desc;
  document.getElementById('el-text').value = b.text || '';
  document.getElementById('text-field').style.display = b.type === 'text' ? 'block' : 'none';
  renderPalette('el-palette', b.palette, 5,
    i => { bboxes[selectedIdx].palette.splice(i, 1); renderBboxEditor(); updateJson(); },
    () => { bboxes[selectedIdx].palette.push('#3A86FF'); renderBboxEditor(); updateJson(); }
  );
}

document.getElementById('el-type').addEventListener('change', e => {
  if (selectedIdx < 0) return;
  bboxes[selectedIdx].type = e.target.value;
  document.getElementById('text-field').style.display = e.target.value === 'text' ? 'block' : 'none';
  renderBboxList(); updateJson();
});

document.getElementById('el-desc').addEventListener('input', e => {
  if (selectedIdx < 0) return;
  bboxes[selectedIdx].desc = e.target.value;
  renderBboxList(); redraw(); updateJson();
});

document.getElementById('el-text').addEventListener('input', e => {
  if (selectedIdx < 0) return;
  bboxes[selectedIdx].text = e.target.value;
  updateJson();
});

function deleteBbox(i) {
  bboxes.splice(i, 1);
  if (selectedIdx >= bboxes.length) selectedIdx = bboxes.length - 1;
  renderBboxList(); renderBboxEditor(); redraw(); updateJson();
}

window.resetCanvas = function () {
  bboxes = []; selectedIdx = -1;
  renderBboxList(); renderBboxEditor(); redraw(); updateJson();
};

/* ── Color palette widget ── */
function renderPalette(id, arr, max, onRemove, onAdd) {
  const el = document.getElementById(id);
  el.innerHTML = '';
  arr.forEach((c, i) => {
    const chip = document.createElement('div');
    chip.className = 'color-chip';
    chip.style.background = c;

    const inp = document.createElement('input');
    inp.type = 'color'; inp.value = c;
    inp.addEventListener('input', ev => {
      arr[i] = ev.target.value.toUpperCase();
      chip.style.background = arr[i];
      updateJson();
    });

    const rm = document.createElement('button');
    rm.className = 'remove-chip'; rm.textContent = '×';
    rm.addEventListener('click', ev => { ev.stopPropagation(); onRemove(i); });

    chip.appendChild(inp); chip.appendChild(rm);
    el.appendChild(chip);
  });

  if (arr.length < max) {
    const add = document.createElement('div');
    add.className = 'add-color'; add.textContent = '+';
    add.addEventListener('click', onAdd);
    el.appendChild(add);
  }
}

function renderGlobalPalette() {
  renderPalette('global-palette', globalPalette, 16,
    i => { globalPalette.splice(i, 1); renderGlobalPalette(); updateJson(); },
    () => { globalPalette.push('#3A86FF'); renderGlobalPalette(); updateJson(); }
  );
}

/* ── Preset / size handling ── */
document.getElementById('preset').addEventListener('change', e => {
  const v = e.target.value;
  const cf = document.getElementById('custom-fields');
  if (v === 'custom') {
    cf.style.display = 'flex';
  } else {
    cf.style.display = 'none';
    const [w, h] = v.split(',');
    imgW = +w; imgH = +h;
    initCanvas();
  }
});

document.getElementById('cw').addEventListener('change', e => {
  imgW = Math.max(256, Math.min(2048, +e.target.value)); initCanvas();
});
document.getElementById('ch').addEventListener('change', e => {
  imgH = Math.max(256, Math.min(2048, +e.target.value)); initCanvas();
});

/* ── Medium toggles photo/art_style ── */
const mediumSel = document.getElementById('medium');
mediumSel.addEventListener('change', e => {
  const v = e.target.value;
  document.getElementById('medium-other-field').style.display = v === 'other' ? 'block' : 'none';
  document.getElementById('photo-field').style.display      = v === 'photograph' ? 'block' : 'none';
  document.getElementById('artstyle-field').style.display   = (v && v !== 'photograph') ? 'block' : 'none';
  updateJson();
});

/* ── Live update listeners ── */
['hld','aesthetics','lighting','photo','art_style','background','medium-other'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', updateJson);
});

/* ── JSON generation ── */
function v(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function toHex(c) {
  return c.toUpperCase();
}

function updateJson() {
  const obj = {};

  const hld = v('hld');
  if (hld) obj.high_level_description = hld;

  const medVal = mediumSel.value;
  const medStr = medVal === 'other' ? v('medium-other') : medVal;
  const aes    = v('aesthetics');
  const lig    = v('lighting');
  const ph     = v('photo');
  const art    = v('art_style');

  if (medStr || aes || lig || ph || art || globalPalette.length) {
    const sd = {};
    if (aes) sd.aesthetics = aes;
    if (lig) sd.lighting   = lig;
    if (medStr === 'photograph' && ph) sd.photo = ph;
    if (medStr) sd.medium = medStr;
    if (medStr && medStr !== 'photograph' && art) sd.art_style = art;
    if (globalPalette.length) sd.color_palette = globalPalette.map(toHex);
    if (Object.keys(sd).length) obj.style_description = sd;
  }

  const bg = v('background');
  const elements = bboxes.map(b => {
    const el = { type: b.type };
    el.bbox = [b.y1, b.x1, b.y2, b.x2]; // schema: [y_min, x_min, y_max, x_max]
    if (b.type === 'text' && b.text) el.text = b.text;
    if (b.desc) el.desc = b.desc;
    if (b.palette && b.palette.length) el.color_palette = b.palette.map(toHex);
    return el;
  });

  if (bg || elements.length) {
    const cd = {};
    if (bg) cd.background = bg;
    cd.elements = elements;
    obj.compositional_deconstruction = cd;
  }

  document.getElementById('json-out').value = JSON.stringify(obj, null, 2);
}

/* ── Copy JSON ── */
window.copyJson = function () {
  const text = document.getElementById('json-out').value;
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    const fb = document.getElementById('copy-feedback');
    fb.classList.add('show');
    setTimeout(() => fb.classList.remove('show'), 2000);
  });
};

/* ── Init ── */
renderGlobalPalette();
initCanvas();
updateJson();
