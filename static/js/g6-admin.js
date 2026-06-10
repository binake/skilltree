let graph = null, treeData = null, currentTreeId = null, selectedId = null, allTrees = [];
let mode = 'pointer';

const BG_COLORS = ['#FFD700','#FF8C00','#DC143C','#9370DB','#4169E1','#00CED1','#32CD32','#FFC107',
                   '#FF69B4','#8B0000','#00008B','#006400'];
const FG_COLORS = ['#000000','#FFFFFF','#FFD700','#DC143C','#4169E1'];

let edBg = '#FFD700', edFg = '#000000';

// ======= 自定义节点 =======
G6.registerNode('skill-node', {
  draw(cfg, group) {
    const w = 140, h = 40;
    const rect = group.addShape('rect', {
      attrs: { x: -w/2, y: -h/2, width: w, height: h, radius: 6,
               fill: cfg.bgColor || '#FFD700', stroke: '#5B8FF9', lineWidth: 1.5 },
      name: 'body', draggable: true,
    });
    group.addShape('text', {
      attrs: { x: 0, y: 0, text: cfg.label, fontSize: 13,
               fill: cfg.fgColor || '#000', fontWeight: 600,
               textAlign: 'center', textBaseline: 'middle' },
      name: 'label',
    });
    if (cfg.level && cfg.level > 1) {
      group.addShape('text', {
        attrs: { x: -w/2 + 4, y: -h/2 + 8, text: '⭐'.repeat(Math.min(cfg.level, 5)),
                 fontSize: 9, textBaseline: 'top' },
      });
    }
    const childCount = (cfg.children || []).length;
    if (cfg.collapsed && childCount > 0) {
      group.addShape('circle', { attrs: { x: w/2, y: -h/2, r: 9, fill: '#FF6B35', stroke: '#fff', lineWidth: 1.5 } });
      group.addShape('text', { attrs: { x: w/2, y: -h/2, text: String(childCount),
        fontSize: 10, fontWeight: 600, fill: '#fff', textAlign: 'center', textBaseline: 'middle' } });
    }
    return rect;
  },
  setState(name, value, item) {
    const body = item.getContainer().find(e => e.get('name') === 'body');
    if (name === 'selected' && body) {
      body.attr('lineWidth', value ? 3 : 1.5);
      body.attr('stroke', value ? '#1677ff' : '#5B8FF9');
    }
  },
});

// ======= 初始化 =======
async function init() {
  const me = await fetch('/api/me').then(r => r.ok ? r.json() : null);
  if (!me) return location.href = '/login.html';
  if (!me.is_admin) { alert('无权限'); return location.href = '/view.html'; }

  initColorPickers();
  initGraph();
  initShortcuts();
  await loadModules();
  await loadList();
  newTree();
}

function initGraph() {
  const el = document.getElementById('container');
  graph = new G6.TreeGraph({
    container: 'container',
    width: el.clientWidth,
    height: el.clientHeight,
    modes: { default: ['drag-canvas','zoom-canvas'], hand: ['drag-canvas','zoom-canvas'] },
    defaultNode: { type: 'skill-node' },
    defaultEdge: { type: 'cubic-horizontal', style: { stroke: '#A3B1BF' } },
    layout: { type: 'compactBox', direction: 'LR',
              getId: d => d.id, getWidth: () => 140, getHeight: () => 40,
              getVGap: () => 14, getHGap: () => 60 },
    animate: false, fitView: true, fitViewPadding: 60, minZoom: 0.2, maxZoom: 1.5,
  });

  graph.on('node:click', evt => {
    if (mode === 'hand') return;
    const id = evt.item.getModel().id;
    selectedId = id;
    graph.findAllByState('node', 'selected').forEach(n => graph.setItemState(n, 'selected', false));
    graph.setItemState(evt.item, 'selected', true);
    openEditor(id);
  });

  window.addEventListener('resize', () => graph.changeSize(el.clientWidth, el.clientHeight));
}

function initShortcuts() {
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input','textarea','select'].includes(tag)) return;

    if (e.key === 'Insert') { e.preventDefault(); addChild(); }
    else if (e.key === 'Enter') { e.preventDefault(); addSibling(); }
    else if (e.key === 'Delete') { e.preventDefault(); deleteSelected(); }
    else if (e.key === 'h' || e.key === 'H') setMode('hand');
    else if (e.key === 'v' || e.key === 'V') setMode('pointer');
  });
}

function setMode(m) {
  mode = m;
  graph.setMode(m === 'hand' ? 'hand' : 'default');
  document.getElementById('modePtr').classList.toggle('active', m === 'pointer');
  document.getElementById('modeHand').classList.toggle('active', m === 'hand');
  document.body.style.cursor = m === 'hand' ? 'grab' : '';
}

// ======= 颜色选择 =======
function initColorPickers() {
  const bg = document.getElementById('bgColors');
  bg.innerHTML = BG_COLORS.map(c =>
    `<div class="color-cell" style="background:${c}" data-color="${c}" onclick="pickColor('bg','${c}',this)"></div>`).join('');
  const fg = document.getElementById('fgColors');
  fg.innerHTML = FG_COLORS.map(c =>
    `<div class="color-cell" style="background:${c}" data-color="${c}" onclick="pickColor('fg','${c}',this)"></div>`).join('');
}
function pickColor(type, color, el) {
  if (type === 'bg') { edBg = color; document.querySelectorAll('#bgColors .color-cell').forEach(e => e.classList.remove('selected')); }
  else { edFg = color; document.querySelectorAll('#fgColors .color-cell').forEach(e => e.classList.remove('selected')); }
  el.classList.add('selected');
}

// ======= 模块下拉 =======
async function loadModules() {
  const m = await fetch('/api/modules').then(r => r.json());
  const all = new Set([...(m.user||[]), ...(m.node||[])]);
  if (!all.size) all.add('默认模块');
  const opts = Array.from(all).sort().map(x => `<option value="${x}">${x}</option>`).join('');
  document.getElementById('treeModule').innerHTML = opts;
  document.getElementById('ed_module').innerHTML = opts;
}
function addNodeModule() {
  const m = prompt('请输入新模块名称');
  if (!m || !m.trim()) return;
  const t = m.trim();
  ['treeModule','ed_module'].forEach(id => {
    const sel = document.getElementById(id);
    if (![...sel.options].some(o => o.value === t)) {
      sel.add(new Option(t, t));
    }
  });
  document.getElementById('ed_module').value = t;
}

// ======= 树操作 =======
function newTree() {
  currentTreeId = null;
  selectedId = null;
  treeData = {
    id: 'root',
    label: document.getElementById('treeName').value || '新技能树',
    level: 1, module: document.getElementById('treeModule').value || '默认模块',
    cost: 0, status: 'activated',
    bgColor: '#FFD700', fgColor: '#000000',
    description: '', link: '', link2: '', children: [],
  };
  graph.changeData(treeData);
  closeEditor();
}

function findNode(node, id) {
  if (node.id === id) return node;
  for (const c of node.children || []) {
    const r = findNode(c, id);
    if (r) return r;
  }
  return null;
}
function findParent(root, id, parent = null) {
  if (root.id === id) return parent;
  for (const c of root.children || []) {
    const r = findParent(c, id, root);
    if (r !== null) return r;
  }
  return null;
}

function addChild() {
  if (!selectedId) return alert('先选中一个节点');
  const node = findNode(treeData, selectedId);
  if (!node) return;
  const id = 'n_' + Date.now();
  node.children = node.children || [];
  node.children.push(makeNode(id));
  graph.changeData(treeData);
  selectedId = id;
  setTimeout(() => {
    const item = graph.findById(id);
    if (item) { graph.setItemState(item, 'selected', true); openEditor(id); }
  }, 50);
}

function addSibling() {
  if (!selectedId || selectedId === 'root') return alert('先选中一个非根节点');
  const parent = findParent(treeData, selectedId);
  if (!parent) return;
  const id = 'n_' + Date.now();
  const idx = parent.children.findIndex(c => c.id === selectedId);
  parent.children.splice(idx + 1, 0, makeNode(id));
  graph.changeData(treeData);
  selectedId = id;
  setTimeout(() => {
    const item = graph.findById(id);
    if (item) { graph.setItemState(item, 'selected', true); openEditor(id); }
  }, 50);
}

function makeNode(id) {
  return { id, label: '新节点', level: 1, module: '默认模块', cost: 1,
           bgColor: '#FFD700', fgColor: '#000000', description: '', link: '', link2: '', children: [] };
}

function deleteSelected() {
  if (!selectedId || selectedId === 'root') return alert('不能删除根节点');
  if (!confirm('确认删除该节点及其所有子节点？')) return;
  const parent = findParent(treeData, selectedId);
  if (!parent) return;
  parent.children = parent.children.filter(c => c.id !== selectedId);
  selectedId = null;
  graph.changeData(treeData);
  closeEditor();
}

function editSelected() { selectedId && openEditor(selectedId); }

// ======= 编辑面板 =======
function openEditor(id) {
  const n = findNode(treeData, id);
  if (!n) return;
  document.getElementById('nodeEditor').classList.add('show');

  document.getElementById('ed_label').value = n.label || '';
  document.getElementById('ed_level').value = n.level || 1;
  document.getElementById('ed_module').value = n.module || '默认模块';
  document.getElementById('ed_link').value = n.link || '';
  document.getElementById('ed_link2').value = n.link2 || '';
  document.getElementById('ed_desc').value = n.description || '';

  edBg = n.bgColor || '#FFD700';
  edFg = n.fgColor || '#000000';
  document.querySelectorAll('#bgColors .color-cell').forEach(e =>
    e.classList.toggle('selected', e.dataset.color.toUpperCase() === edBg.toUpperCase()));
  document.querySelectorAll('#fgColors .color-cell').forEach(e =>
    e.classList.toggle('selected', e.dataset.color.toUpperCase() === edFg.toUpperCase()));
}

function closeEditor() { document.getElementById('nodeEditor').classList.remove('show'); }

function applyEdit() {
  if (!selectedId) return;
  const n = findNode(treeData, selectedId);
  if (!n) return;
  n.label = document.getElementById('ed_label').value || '未命名';
  n.level = parseInt(document.getElementById('ed_level').value) || 1;
  n.module = document.getElementById('ed_module').value;
  n.link = document.getElementById('ed_link').value;
  n.link2 = document.getElementById('ed_link2').value;
  n.description = document.getElementById('ed_desc').value;
  n.bgColor = edBg;
  n.fgColor = edFg;
  graph.changeData(treeData);
  setTimeout(() => {
    const item = graph.findById(selectedId);
    if (item) graph.setItemState(item, 'selected', true);
  }, 30);
}

// ======= 富文本工具 =======
function fmt(type, val) {
  const ta = document.getElementById('ed_desc');
  const s = ta.selectionStart, e = ta.selectionEnd;
  const txt = ta.value, sel = txt.slice(s, e) || '文本';
  let rep = '';
  switch (type) {
    case 'bold':   rep = `**${sel}**`; break;
    case 'italic': rep = `*${sel}*`; break;
    case 'color':  rep = `[color:${val}](${sel})`; break;
    case 'size':   rep = `[size:${val}](${sel})`; break;
    case 'indent': rep = `[indent:${val}](${sel})`; break;
    case 'link':   rep = `[${sel}](https://)`; break;
  }
  ta.value = txt.slice(0, s) + rep + txt.slice(e);
  ta.focus();
  ta.setSelectionRange(s + rep.length, s + rep.length);
}

// ======= 历史记录（占位） =======
async function showHistory() {
  if (!selectedId || !currentTreeId) return alert('请先选中节点并保存技能树');
  alert('历史记录功能下个版本接入');
}

// ======= 保存/加载 =======
async function saveTree() {
  if (!treeData) return;
  const payload = {
    name: document.getElementById('treeName').value,
    module: document.getElementById('treeModule').value,
    data: treeData,
  };
  const url = currentTreeId ? `/api/trees/${currentTreeId}` : '/api/trees';
  const method = currentTreeId ? 'PUT' : 'POST';
  const r = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
  const d = await r.json();
  if (r.ok) {
    if (d.id) currentTreeId = d.id;
    alert('保存成功');
    loadList();
  } else alert(d.error || '保存失败');
}

async function loadList() {
  allTrees = await fetch('/api/trees').then(r => r.json());
  renderList();
}
function filterList() { renderList(); }
function renderList() {
  const q = (document.getElementById('searchTree').value || '').toLowerCase();
  const list = allTrees.filter(t => !q || t.name.toLowerCase().includes(q) || (t.module||'').toLowerCase().includes(q));
  document.getElementById('treeList').innerHTML = list.map(t => `
    <div class="tree-item${t.id===currentTreeId?' active':''}" onclick="loadTree(${t.id})">
      <div class="t-name">${t.name}</div>
      <div class="t-meta">${t.module || '默认模块'} | ${t.author || ''}</div>
    </div>`).join('') || '<div style="color:#9ca3af;padding:12px;text-align:center;font-size:12px;">暂无</div>';
}

async function loadTree(id) {
  const d = await fetch(`/api/trees/${id}`).then(r => r.json());
  currentTreeId = id;
  treeData = d.data;
  document.getElementById('treeName').value = d.meta.name;
  if ([...document.getElementById('treeModule').options].some(o => o.value === d.meta.module)) {
    document.getElementById('treeModule').value = d.meta.module;
  }
  graph.changeData(treeData);
  graph.fitView(60);
  renderList();
}

async function logout() { await fetch('/api/logout', { method: 'POST' }); location.href = '/login.html'; }

init();