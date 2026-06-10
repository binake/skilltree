
let viewMode = 'tree';   // 'tree' | 'path'
function switchViewMode(mode) {
  if (mode !== 'tree' && mode !== 'path') return;
  viewMode = mode;
async function loadTree(id) {
  const d = await fetch(`/api/trees/${id}`).then(r => r.json());
  currentTreeId = id;
  treeData = d.data;
  const nameEl = document.getElementById('treeName');
  if (nameEl) nameEl.textContent = d.meta.name;
  renderByMode();
}

// 进阶路径：把整棵树拍平，按 level 升序，串成 root → L1 → L2 → ... → L5 的单链
function buildPathData(tree) {
  const flat = [];
  (function walk(n) {
    // 浅拷贝，去掉 children，避免污染原数据
    flat.push(Object.assign({}, n, { children: undefined }));
    (n.children || []).forEach(walk);
  })(tree);

  const root = flat.find(n => n.id === 'root') || flat[0];
  const others = flat.filter(n => n !== root);

  // 按 level 升序，同级保持原顺序（稳定排序）
  others.sort((a, b) => (a.level || 1) - (b.level || 1));

  // 串成线性单链
  let cur = root;
  cur.children = [];
  others.forEach(n => {
    n.children = [];
    cur.children = [n];
    cur = n;
  });
  return root;
}

function renderByMode() {
  if (!treeData || !graph) return;
  const data = viewMode === 'path' ? buildPathData(treeData) : treeData;
  graph.changeData(data);

  const nodeCount = graph.getNodes().length;
  if (nodeCount > 6) graph.fitView(60);
  else { graph.zoomTo(1); graph.fitCenter(); }
}
  // 切换按钮高亮
  const btnTree = document.getElementById('btn_view_tree');
  const btnPath = document.getElementById('btn_view_path');
  btnTree && btnTree.classList.toggle('active', mode === 'tree');
  btnPath && btnPath.classList.toggle('active', mode === 'path');

  // 重新渲染
  renderByMode();
}
let graph = null, treeData = null, currentTreeId = null, me = null;

const STATUS_OPACITY = { activated: 1, available: 0.85, locked: 0.35, pending_approval: 0.6 };

// 跟后台用同一个自定义节点
G6.registerNode('skill-node', {

  draw(cfg, group) {
    // 统一颜色规则：已点亮=绿，未点亮=灰，待审核=橙，被驳回=红
    function resolveNodeColors(cfg) {
      const status = cfg.status || 'locked';
      if (status === 'activated')        return { bg: '#32CD32', fg: '#fff', stroke: '#1f9e1f' };
      if (status === 'pending_approval') return { bg: '#FAAD14', fg: '#fff', stroke: '#d48806' };
      if (status === 'rejected')         return { bg: '#E74C3C', fg: '#fff', stroke: '#c0392b' };
      return { bg: '#808181', fg: '#fff', stroke: '#5e5f5f' };
    }

    const width = 140, height = 40;
    const opacity = (typeof STATUS_OPACITY !== 'undefined' && STATUS_OPACITY[cfg.status]) || 1;
    const isLocked = cfg.status === 'locked';
    const { bg, fg, stroke } = resolveNodeColors(cfg);

    // 主体矩形
    const rect = group.addShape('rect', {
      attrs: {
        x: -width / 2,
        y: -height / 2,
        width,
        height,
        radius: 6,
        fill: cfg.bgColor || bg,
        stroke: cfg.status === 'activated' ? '#52c41a'
              : cfg.status === 'pending_approval' ? '#faad14'
              : stroke || '#5B8FF9',
        lineWidth: cfg.status === 'activated' ? 2 : 1.5,
        opacity,
        cursor: isLocked ? 'not-allowed' : 'pointer',
      },
      name: 'body',
      draggable: true,
    });

    // 文本
    group.addShape('text', {
      attrs: {
        x: 0,
        y: 0,
        text: cfg.label || '',
        fontSize: 13,
        fontWeight: 600,
        fill: cfg.fgColor || fg || '#000',
        opacity: isLocked ? 0.7 : 1,
        textAlign: 'center',
        textBaseline: 'middle',
      },
      name: 'label',
    });

    // 右侧图标：链接 / 说明
    const iconsRight = [];
    if (cfg.link || cfg.link2) iconsRight.push('🔗');
    if (cfg.description)       iconsRight.push('📝');

    iconsRight.forEach((icon, i) => {
      group.addShape('text', {
        attrs: {
          x: width / 2 - 10 - i * 16,
          y: 0,
          text: icon,
          fontSize: 12,
          textAlign: 'center',
          textBaseline: 'middle',
          cursor: 'pointer',
        },
        name: `icon-right-${i}`,
      });
    });

    // 左侧状态图标（可选：待审核 / 驳回）
    if (cfg.status === 'pending_approval') {
      group.addShape('text', {
        attrs: {
          x: -width / 2 + 12, y: 0,
          text: '⏳', fontSize: 12,
          textAlign: 'center', textBaseline: 'middle',
        },
        name: 'icon-status',
      });
    } else if (cfg.status === 'rejected') {
      group.addShape('text', {
        attrs: {
          x: -width / 2 + 12, y: 0,
          text: '❌', fontSize: 12,
          textAlign: 'center', textBaseline: 'middle',
        },
        name: 'icon-status',
      });
    }

    return rect;
  },

  // 数据更新时同步样式，防止 changeData 触发再次报错
  update(cfg, item) {
    const group = item.getContainer();
    const width = 140, height = 40;
    const isLocked = cfg.status === 'locked';
    const opacity = (typeof STATUS_OPACITY !== 'undefined' && STATUS_OPACITY[cfg.status]) || 1;

    const body = group.find(e => e.get('name') === 'body');
    if (body) {
      body.attr({
        x: -width / 2,
        y: -height / 2,
        width,
        height,
        fill: cfg.bgColor || (cfg.status === 'activated' ? '#32CD32'
                            : cfg.status === 'pending_approval' ? '#FAAD14'
                            : cfg.status === 'rejected' ? '#E74C3C'
                            : '#808181'),
        stroke: cfg.status === 'activated' ? '#52c41a'
              : cfg.status === 'pending_approval' ? '#faad14'
              : '#5B8FF9',
        lineWidth: cfg.status === 'activated' ? 2 : 1.5,
        opacity,
        cursor: isLocked ? 'not-allowed' : 'pointer',
      });
    }

    const label = group.find(e => e.get('name') === 'label');
    if (label) {
      label.attr({
        text: cfg.label || '',
        fill: cfg.fgColor || '#fff',
        opacity: isLocked ? 0.7 : 1,
      });
    }
  },

  getAnchorPoints() {
    return [[0, 0.5], [1, 0.5], [0.5, 0], [0.5, 1]];
  },
});
async function init() {
  me = await fetch('/api/me').then(r => r.ok ? r.json() : null);
  if (!me) return location.href = '/login.html';
  document.getElementById('userInfo').textContent = `${me.username}（${me.group}组）`;

  initGraph();
  await loadList();
}

function initGraph() {
  const el = document.getElementById('container');
  graph = new G6.TreeGraph({
    container: 'container',
    width: el.clientWidth, height: el.clientHeight,
    modes: { default: ['drag-canvas', 'zoom-canvas'] },
    defaultNode: { type: 'skill-node' },
    defaultEdge: { type: 'cubic-horizontal', style: { stroke: '#A3B1BF' } },
    layout: {
      type: 'compactBox', direction: 'LR',
      getId: d => d.id, getWidth: () => 140, getHeight: () => 40,
      getVGap: () => 14, getHGap: () => 60,
    },
    fitView: true, fitViewPadding: 60, minZoom: 0.2, maxZoom: 2,
  });

  graph.on('node:click', async evt => {
    const m = evt.item.getModel();
    if (m.id === 'root') return showDetail(m);
    showDetail(m);

    // 记录点击
    if (currentTreeId) {
      fetch(`/api/trees/${currentTreeId}/nodes/${m.id}/click`, { method: 'POST' });
    }
  });

  window.addEventListener('resize', () =>
    graph.changeSize(el.clientWidth, el.clientHeight));
}


// let viewMode = 'tree';   // 'tree' | 'path'
async function loadTree(id) {
  const d = await fetch(`/api/trees/${id}`).then(r => r.json());
  currentTreeId = id;
  treeData = d.data;
  document.getElementById('treeName').textContent = d.meta.name;
  renderByMode();
}
function renderByMode() {
  if (!treeData) return;
  const data = viewMode === 'path' ? buildPathData(treeData) : treeData;
  graph.changeData(data);
  const nodeCount = graph.getNodes().length;
  if (nodeCount > 6) graph.fitView(60);
  else { graph.zoomTo(1); graph.fitCenter(); }
}

// 把整棵树拍平 + 按 level 升序，串成 root → L1 → L2 → ... → L5
function buildPathData(tree) {
  const flat = [];
  (function walk(n) {
    flat.push({ ...n, children: undefined });
    (n.children || []).forEach(walk);
  })(tree);

  // 拆出 root 和其它
  const root = flat.find(n => n.id === 'root') || flat[0];
  const others = flat.filter(n => n !== root);

  // 按 level 升序，同 level 保留原顺序
  others.sort((a, b) => (a.level || 1) - (b.level || 1));

  // 串成线性父子链：root → others[0] → others[1] → ...
  let cur = root;
  cur.children = [];
  others.forEach(n => {
    n.children = [];
    cur.children = [n];
    cur = n;
  });
  return root;
}
async function loadList() {
  const trees = await fetch('/api/trees').then(r => r.json());
  const select = document.getElementById('treeSelect');
  if (!select) {
    console.error('未找到 #treeSelect 元素');
    return;
  }
  select.innerHTML = trees.length > 0 ?
    trees.map(t => `<option value="${t.id}" ${!t.can_activate ? 'disabled' : ''}>${t.name} ${t.module || ''}${!t.can_activate ? '·无权限' : ''}</option>`).join('')
    : '<option>暂无技能树</option>';

  const firstId = trees.find(t => t.can_activate)?.id || trees[0]?.id;
  if (firstId) {
    select.value = firstId;
    loadTree(firstId);
  }

  select.onchange = () => {
    if (select.value) loadTree(parseInt(select.value));
  };
}

async function loadTree(id) {
  const d = await fetch(`/api/trees/${id}`).then(r => r.json());
  currentTreeId = id;
  treeData = d.data;
  document.getElementById('treeName').textContent = d.meta.name;
  graph.changeData(treeData);

  const nodeCount = graph.getNodes().length;
  if (nodeCount > 6) {
    graph.fitView(60);
  } else {
    graph.zoomTo(1);
    graph.fitCenter();
  }
}

function showDetail(node) {
  const panel = document.getElementById('detailPanel');
  if (!panel) return;
  panel.classList.add('show');

  const isRoot = node.id === 'root';
  const level = node.level || 1;
  const stars = '⭐'.repeat(Math.min(level, 5));

  // 状态徽章
  const statusMap = {
    activated:        { icon: '✅', text: '已点亮',  cls: 'badge-success' },
    available:        { icon: '⚡', text: '可点亮',  cls: 'badge-info'    },
    locked:           { icon: '🔒', text: '已锁定',  cls: 'badge-default' },
    pending_approval: { icon: '⏳', text: '审核中',  cls: 'badge-warning' },
  };
  const s = statusMap[node.status] || { icon: '❔', text: node.status || '未知', cls: 'badge-default' };
  const statusBadge = `<span class="dp-status-badge ${s.cls}">${s.icon} ${s.text}</span>`;

  // 链接区
  const linkBlocks = [];
  if (node.link) {
    linkBlocks.push(`
      <div class="dp-section">
        <div class="dp-label">${escapeHtml(node.linkName || '相关链接 1')}</div>
        <a class="dp-link-btn" href="${node.link}" target="_blank">🔗 ${escapeHtml(node.linkName || '相关链接 1')}</a>
      </div>`);
  }
  if (node.link2) {
    linkBlocks.push(`
      <div class="dp-section">
        <div class="dp-label">${escapeHtml(node.linkName2 || '相关链接 2')}</div>
        <a class="dp-link-btn" href="${node.link2}" target="_blank">🔗 ${escapeHtml(node.linkName2 || '相关链接 2')}</a>
      </div>`);
  }

  panel.innerHTML = `
    <div class="dp-head" style="background:${node.bgColor || '#FFE066'};color:${node.fgColor || '#222'};">
      <h3>⭐ ${escapeHtml(node.label || '')}</h3>
      <button class="dp-close" onclick="document.getElementById('detailPanel').classList.remove('show')">✕</button>
    </div>
    <div class="dp-body">
      ${!isRoot ? `
        <div class="dp-section">
          <div class="dp-label">状态</div>
          ${statusBadge}
        </div>
        <div class="dp-section">
          <div class="dp-label">节点等级</div>
          <div class="dp-value">${stars} (${level}级)</div>
        </div>
        <div class="dp-section">
          <div class="dp-label">所属模块</div>
          <div class="dp-value">${escapeHtml(node.module || '默认模块')}</div>
        </div>
      ` : ''}

      ${node.description ? `
        <div class="dp-section">
          <div class="dp-label">技能说明</div>
          <div class="dp-desc">${escapeHtml(node.description)}</div>
        </div>` : ''}

      ${linkBlocks.join('')}

      ${!isRoot && node.status !== 'activated' ? `
        <button class="dp-btn-activate" onclick="activate('${node.id}')">🔥 点亮此技能</button>
      ` : ''}
    </div>`;
}

// 防 XSS 的小工具
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}
function statusText(s) {
  return { activated: '✅ 已点亮', locked: '🔒 未解锁',
           available: '⚡ 可点亮', pending_approval: '⏳ 审核中' }[s] || s;
}

function formatDesc(t) {
  return (t || '')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/\[color:(.+?)\]\((.+?)\)/g, '<span style="color:$1">$2</span>')
    .replace(/\[size:(.+?)\]\((.+?)\)/g, '<span style="font-size:$1">$2</span>')
    .replace(/\[(.+?)\]\((https?:\/\/.+?)\)/g, '<a href="$2" target="_blank">$1</a>')
    .replace(/\n/g, '<br>');
}

async function activate(nodeId) {
  const r = await fetch(`/api/trees/${currentTreeId}/nodes/${nodeId}/activate`, { method: 'POST' });
  const d = await r.json();
  alert(d.message || d.error);
  if (r.ok) loadTree(currentTreeId);
}

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  location.href = '/login.html';
}

init();