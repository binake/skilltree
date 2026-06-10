let allUsers = [], filters = { search: '', group: 'all', leaderOnly: false }, editingId = null;

(async function init() {
  const me = await fetch('/api/me').then(r => r.ok ? r.json() : null);
  if (!me) return location.href = '/login.html';
  if (!me.is_admin) { alert('无权限访问'); location.href = '/view.html'; return; }
  document.getElementById('userInfo').textContent = '管理员: ' + me.username;
  loadData();
})();

async function loadData() {
  const [users, mods] = await Promise.all([
    fetch('/api/users').then(r => r.json()),
    fetch('/api/modules').then(r => r.json()),
  ]);
  allUsers = users;

  // 合并所有模块
  const all = new Set([...(mods.user || []), ...(mods.node || [])]);
  if (!all.size) all.add('默认模块');
  const list = Array.from(all).sort();

  const cont = document.getElementById('moduleCheckboxes');
  cont.innerHTML = list.map(m =>
    `<label class="module-tag"><input type="checkbox" name="modules" value="${m}"> ${m}</label>`
  ).join('');

  renderStats();
  renderList();
}

function renderStats() {
  document.getElementById('statTotal').textContent = allUsers.length;
  document.getElementById('statAdmin').textContent = allUsers.filter(u => u.is_admin).length;
  document.getElementById('statLeader').textContent = allUsers.filter(u => u.is_leader).length;
}

function renderList() {
  const f = allUsers.filter(u => {
    const ms = u.username.toLowerCase().includes(filters.search.toLowerCase());
    const mg = filters.group === 'all' || u.group === filters.group;
    const ml = !filters.leaderOnly || u.is_leader;
    return ms && mg && ml;
  });
  const wrap = document.getElementById('userList');
  if (!f.length) {
    wrap.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-s);">没有找到匹配的用户</div>';
    return;
  }
  wrap.innerHTML = f.map(u => {
    const mods = u.module ? u.module.split(',').filter(m => m.trim()) : [];
    return `
      <div class="user-card">
        <div class="user-card-header">
          <div>
            <div class="user-name">${u.username}</div>
            <div class="user-meta">
              <span class="group-badge">${u.group}组</span>
              <span>ID: ${u.id}</span>
            </div>
          </div>
          <div class="role-badges">
            ${u.is_admin ? '<span class="badge badge-admin">管理员</span>' : ''}
            ${u.is_leader ? '<span class="badge badge-leader">组长</span>' : ''}
          </div>
        </div>
        <div class="user-modules">
          ${mods.map(m => `<span class="user-module-tag">${m.trim()}</span>`).join('') ||
            '<span style="color:var(--text-s);font-size:11px;">未分配模块</span>'}
        </div>
        <button class="edit-btn" onclick='editUser(${JSON.stringify(u).replace(/'/g, "&apos;")})'>✏️ 编辑账号信息</button>
      </div>`;
  }).join('');
}

function handleSearch() { filters.search = document.getElementById('userSearch').value; renderList(); }
function setGroup(g, el) {
  filters.group = g;
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  renderList();
}
function toggleLeader(el) { filters.leaderOnly = !filters.leaderOnly; el.classList.toggle('active'); renderList(); }

function editUser(u) {
  editingId = u.id;
  document.getElementById('formTitle').textContent = '✏️ 修改: ' + u.username;
  document.getElementById('newUsername').value = u.username;
  document.getElementById('newPassword').value = '';
  document.getElementById('isAdmin').checked = u.is_admin;
  document.getElementById('isLeader').checked = u.is_leader;
  const r = document.querySelector(`input[name="group"][value="${u.group}"]`);
  if (r) r.checked = true;

  const mods = (u.module || '').split(',').map(m => m.trim()).filter(Boolean);
  // 给原模块没在列表里的补一行
  const cont = document.getElementById('moduleCheckboxes');
  mods.forEach(m => {
    if (!document.querySelector(`input[name="modules"][value="${m}"]`)) {
      const lbl = document.createElement('label');
      lbl.className = 'module-tag';
      lbl.innerHTML = `<input type="checkbox" name="modules" value="${m}" checked> ${m}`;
      cont.appendChild(lbl);
    }
  });
  document.querySelectorAll('input[name="modules"]').forEach(cb => cb.checked = mods.includes(cb.value));

  document.getElementById('submitBtn').textContent = '更新用户信息';
  document.getElementById('cancelBtn').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
  editingId = null;
  document.getElementById('formTitle').textContent = '✨ 创建新用户';
  ['newUsername', 'newPassword'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('isAdmin').checked = false;
  document.getElementById('isLeader').checked = false;
  document.querySelectorAll('input[name="modules"]').forEach(cb => cb.checked = false);
  document.getElementById('submitBtn').textContent = '完成并创建';
  document.getElementById('cancelBtn').style.display = 'none';
}

function addCustomModule() {
  const inp = document.getElementById('customModule');
  const m = inp.value.trim();
  if (!m) return;
  const cont = document.getElementById('moduleCheckboxes');
  const lbl = document.createElement('label');
  lbl.className = 'module-tag';
  lbl.innerHTML = `<input type="checkbox" name="modules" value="${m}" checked> ${m}`;
  cont.appendChild(lbl);
  inp.value = '';
}

async function submitUser() {
  const username = document.getElementById('newUsername').value.trim();
  if (!username) return alert('请填写用户名');
  const checked = Array.from(document.querySelectorAll('input[name="modules"]:checked')).map(e => e.value);
  const payload = {
    username,
    password: document.getElementById('newPassword').value,
    is_admin: document.getElementById('isAdmin').checked,
    is_leader: document.getElementById('isLeader').checked,
    module: checked.join(','),
    group: document.querySelector('input[name="group"]:checked').value,
  };
  const url = editingId ? `/api/users/${editingId}` : '/api/users';
  const method = editingId ? 'PUT' : 'POST';
  const r = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
  if (r.ok) { alert('操作成功'); cancelEdit(); loadData(); }
  else { const e = await r.json(); alert('失败: ' + e.error); }
}

async function logout() { await fetch('/api/logout', { method: 'POST' }); location.href = '/login.html'; }