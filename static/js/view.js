let graph = null, currentTreeId = null, me = null;
let layoutDir = 'LR';

const STATUS_OPACITY = { activated: 1, available: 0.85, locked: 0.4, pending_approval: 0.6 };

G6.registerNode('skill-node', {
  draw(cfg, group) {
    const w = 140, h = 40;
    const opacity = STATUS_OPACITY[cfg.status] || 0.4;

    const rect = group.addShape('rect', {
      attrs: {
        x: -w/2, y: -h/2, width: w, height: h, radius: 6,
        fill: cfg.bgColor || '#FFD700',
        stroke: cfg.status === 'activated' ? '#52c41a'
              : cfg.status === 'pending_approval' ? '#faad14' : '#5B8FF9',
        lineWidth: cfg.status === 'activated' ? 2 : 1.5,
        opacity,
        cursor: cfg.status === 'locked' ? 'not-allowed' : 'pointer',
      },
      name: 'body', draggable: true,
    });

    group.addShape('text', {
      attrs: {
        x: 0, y: 0, text: cfg.label, fontSize: 13, fontWeight: 600,
        fill: cfg.fgColor || '#000', opacity,
        textAlign: 'center', textBaseline: 'middle',
      },
      name: 'label',
    });

    if (cfg.level && cfg.level > 1) {
      group.addShape('text', {
        attrs: {
          x: -w/2 + 4, y: -h/2 + 8,
          text: '⭐'.repeat(Math.min(cfg.level, 5)),
          fontSize: 9, textBaseline: 'top', opacity,
        },
      });
    }

    if (cfg.status === 'activated') {
      group.addShape('circle', {
        attrs: { x: w/2 - 8, y: -h/2 + 8, r: 5, fill: '#52c41a', stroke: '#fff', lineWidth: 1.5 },
      });
    } else if (cfg.status === 'pending_approval') {
      group.addShape('text', {
        attrs: { x: w/2 - 10, y: -h/2 + 10, text: '⏳', fontSize: 12 },
      });
    }
    return rect;
  },
});

async function init() {
  try {
    const r = await fetch('/api/me');
    if (!r.ok) return location.href = '/login.html';
    me = await r.json();
    document.getElementById('userInfo').textContent = `${me.username}（${me.group}组）`;
  } catch(e) {
    console.error('获取用户信息失败', e);
    return;
  }

  initGraph();
  await loadTreeList();
}

function initGraph() {
  const el = document.getElementById('container');
  graph = new G6.TreeGraph({
    container: 'container',
    width: el.clientWidth,
    height: el.clientHeight,
    modes: { default: ['drag-canvas', 'zoom-canvas'] },
    defaultNode: { type: 'skill-node' },
    defaultEdge: { type: 'cubic-horizontal', style: { stroke: '#A3B1BF' } },
    layout: {
      type: 'compactBox', direction: layoutDir,
      getId: d => d.id, getWidth: () => 140, getHeight: () => 40,
      getVGap: () => 14, getHGap: () => 60,
    },
    fitView: true, fitViewPadding: 60, minZoom: 0.2, maxZoom: 1.5,
  });

  graph.on('node:click', evt => {
    const m = evt.item.getModel();
    showDetail(m);
    if (currentTreeId && m.id !== 'root') {
      fetch(`/api/trees/${currentTreeId}/nodes/${m.id}/click`, { method: 'POST' });
    }
  });

  window.addEventListener('resize', () => {
    if (graph) graph.changeSize(el.clientWidth, el.clientHeight);
  });
}

async function loadTreeList() {
  const sel = document.getElementById('treeSelect');
  try {
    const trees = await fetch('/api/trees').then(r => r.json());
    console.log('加载到技能树:', trees);
    sel.innerHTML = '<option value="">-- 选择技能树 --</option>' +
      trees.map(t => {
        const dis = t.can_activate === false ? ' disabled' : '';
        const tag = t.can_activate === false ? ' [无权限]' : '';
        return `<option value="${t.id}"${dis}>${t.name} (${t.module || ''})${tag}</option>`;
      }).join('');
    sel.onchange = e => { if (e.target.value) loadTree(e.target.value); };

    // 默认加载第一棵
    const first = trees.find(t => t.can_activate !== false) || trees[0];
    if (first) {
      sel.value = first.id;
      loadTree(first.id);
    }
  } catch(e) {
    console.error('加载技能树列表失败', e);
  }
}

async function loadTree(id) {
  try {
    const resp = await fetch(`/api/trees/${id}`);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const d = await resp.json();

    console.log('[树详情]', d);

    if (!d.data) {
      alert('返回数据为空');
      return;
    }

    const childCount = (d.data.children || []).length;
    console.log(`[渲染] 根节点=${d.data.label}, 一级子节点=${childCount}`);

    if (childCount === 0) {
      console.warn('⚠️ 这棵树没有子节点，只有 root');
    }

    currentTreeId = id;
    graph.data(d.data);
    graph.render();
    graph.fitView(60);

    console.log('[渲染完成] 总节点数:', graph.getNodes().length);
  } catch(e) {
    console.error('加载技能树失败', e);
    alert('加载失败: ' + e.message);
  }
}
function toggleLayout() {
  layoutDir = layoutDir === 'LR' ? 'TB' : 'LR';
  graph.updateLayout({ direction: layoutDir });
  graph.fitView(60);
}

function showDetail(node) {
  const panel = document.getElementById('detailPanel');
  panel.classList.add('show');
  panel.innerHTML = `
    <div class="dp-head" style="background:${node.bgColor || '#FFD700'};color:${node.fgColor || '#000'};">
      <h3>${node.label}</h3>
      <button class="dp-close" onclick="document.getElementById('detailPanel').classList.remove('show')">✖</button>
    </div>
    <div class="dp-body">
      <div class="dp-row"><span>等级:</span> ${'⭐'.repeat(node.level || 1)}</div>
      <div class="dp-row"><span>模块:</span> ${node.module || '默认'}</div>
      <div class="dp-row"><span>状态:</span> ${statusText(node.status)}</div>
      ${node.description ? `<div class="dp-desc">${formatDesc(node.description)}</div>` : ''}
      ${node.link ? `<a class="dp-link" href="${node.link}" target="_blank">🔗 链接1</a>` : ''}
      ${node.link2 ? `<a class="dp-link" href="${node.link2}" target="_blank">🔗 链接2</a>` : ''}
      ${node.id !== 'root' && node.status !== 'activated' ?
        `<button class="dp-btn" onclick="activate('${node.id}')">⚡ 申请点亮</button>` : ''}
    </div>`;
}

function statusText(s) {
  return ({ activated: '✅ 已点亮', locked: '🔒 未解锁',
            available: '⚡ 可点亮', pending_approval: '⏳ 审核中' })[s] || s;
}

function formatDesc(t) {
  return (t || '')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/\[color:(.+?)\]\((.+?)\)/g, '<span style="color:$1">$2</span>')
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