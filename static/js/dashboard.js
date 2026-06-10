async function load() {
  const me = await fetch('/api/me').then(r => r.ok ? r.json() : null);
  if (!me) return location.href = '/login.html';
  const s = await fetch('/api/dashboard/stats').then(r => r.json());
  document.getElementById('metrics').innerHTML = `
    <div class="metric"><div class="num">${s.overview.total_users}</div><div>用户数</div></div>
    <div class="metric"><div class="num">${s.overview.total_trees}</div><div>技能树</div></div>
    <div class="metric"><div class="num">${s.overview.total_nodes}</div><div>节点数</div></div>
    <div class="metric"><div class="num">${s.overview.total_activations}</div><div>已点亮</div></div>`;
  document.getElementById('groups').innerHTML = s.groups.map(g => `
    <div class="bar-row">
      <span>${g.group}组 (${g.user_count}人)</span>
      <div class="bar"><div class="bar-fill" style="width:${g.progress}%"></div></div>
      <span>${g.progress}%</span>
    </div>`).join('');
}
async function logout(){ await fetch('/api/logout',{method:'POST'}); location.href='/login.html'; }
load();