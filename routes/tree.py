from flask import Blueprint, request, jsonify, render_template
from flask_login import login_required, current_user
from extensions import db
from models import SkillTree, SkillNode, UserSkillTreeState

bp = Blueprint('tree', __name__)


@bp.route('/')
@login_required
def index_page():
    if not current_user.is_admin:
        return render_template('view.html')
    return render_template('index.html')


@bp.route('/view.html')
@login_required
def view_page():
    return render_template('view.html')


@bp.route('/api/trees', methods=['GET'])
@login_required
def list_trees():
    trees = SkillTree.query.order_by(SkillTree.updated_at.desc()).all()
    user_modules = set(m.strip() for m in (current_user.module or '').split(',') if m.strip())
    out = []
    for t in trees:
        tree_modules = set(m.strip() for m in (t.module or '').split(',') if m.strip())
        can_activate = current_user.is_admin or bool(user_modules & tree_modules)
        out.append({
            'id': t.id, 'name': t.name, 'module': t.module,
            'author': t.author, 'mode': t.mode,
            'can_activate': can_activate,
            'updated_at': t.updated_at.isoformat() if t.updated_at else '',
        })
    return jsonify(out)


@bp.route('/api/trees', methods=['POST'])
@login_required
def create_tree():
    if not current_user.is_admin:
        return jsonify({'error': '无权限'}), 403
    data = request.json or {}
    t = SkillTree(
        name=data.get('name', '未命名'),
        module=data.get('module', '默认模块'),
        author=current_user.username,
        default_skill_points=data.get('default_skill_points', 10),
        mode=data.get('mode', 'tree'),
    )
    db.session.add(t)
    db.session.flush()
    if data.get('data'):
        save_tree_nodes(t.id, data['data'])
    db.session.commit()
    return jsonify({'id': t.id}), 201


@bp.route('/api/trees/<int:tid>', methods=['PUT'])
@login_required
def update_tree(tid):
    if not current_user.is_admin:
        return jsonify({'error': '无权限'}), 403
    t = SkillTree.query.get_or_404(tid)
    data = request.json or {}
    for f in ('name', 'module', 'mode', 'default_skill_points'):
        if f in data:
            setattr(t, f, data[f])
    if 'data' in data and data['data']:
        SkillNode.query.filter_by(tree_id=tid).delete()
        db.session.flush()
        save_tree_nodes(tid, data['data'])
    db.session.commit()
    return jsonify({'message': 'ok'})


@bp.route('/api/trees/<int:tid>', methods=['DELETE'])
@login_required
def delete_tree(tid):
    if not current_user.is_admin:
        return jsonify({'error': '无权限'}), 403
    t = SkillTree.query.get_or_404(tid)
    db.session.delete(t)
    db.session.commit()
    return jsonify({'message': 'ok'})


@bp.route('/api/trees/<int:tid>', methods=['GET'])
@login_required
def get_tree(tid):
    t = SkillTree.query.get_or_404(tid)
    nodes = SkillNode.query.filter_by(tree_id=tid).order_by(SkillNode.sort_index).all()

    states = {}
    if not current_user.is_admin:
        for s in UserSkillTreeState.query.filter_by(user_id=current_user.id, tree_id=tid).all():
            states[s.node_id] = s.status

    nodemap = {}
    for n in nodes:
        status = states.get(n.node_id, n.status if current_user.is_admin else 'locked')
        if n.node_id == 'root':
            status = 'activated'
        nodemap[n.node_id] = {
            'id': n.node_id,
            'label': n.topic,
            'status': status,
            'level': n.level or 1,
            'module': n.module or '默认模块',
            'cost': n.cost or 1,
            'description': n.description or '',
            'link': n.link or '',
            'link2': n.link2 or '',
            'bgColor': n.background_color or '#FFD700',
            'fgColor': n.foreground_color or '#000000',
            'children': [],
        }

    root = None
    for n in nodes:
        node = nodemap[n.node_id]
        if n.node_id == 'root' or not n.parent_id:
            if n.node_id == 'root' or root is None:
                root = node
        elif n.parent_id in nodemap:
            nodemap[n.parent_id]['children'].append(node)

    if not root:
        root = {'id': 'root', 'label': t.name, 'status': 'activated', 'level': 1,
                'module': '默认模块', 'cost': 0, 'description': '', 'link': '', 'link2': '',
                'bgColor': '#FFD700', 'fgColor': '#000000', 'children': []}

    return jsonify({
        'meta': {
            'id': t.id, 'name': t.name, 'module': t.module,
            'mode': t.mode, 'can_edit': current_user.is_admin,
        },
        'data': root,
    })


def save_tree_nodes(tree_id, node_data, parent_id=None, idx=0):
    if not node_data or 'id' not in node_data:
        return
    n = SkillNode(
        tree_id=tree_id,
        node_id=node_data['id'],
        parent_id=parent_id,
        topic=node_data.get('label') or node_data.get('topic') or '',
        status=node_data.get('status', 'activated' if node_data['id'] == 'root' else 'locked'),
        cost=node_data.get('cost', 1),
        level=node_data.get('level', 1),
        module=node_data.get('module', '默认模块'),
        background_color=node_data.get('bgColor', '#FFD700'),
        foreground_color=node_data.get('fgColor', '#000000'),
        description=node_data.get('description', ''),
        link=node_data.get('link', ''),
        link2=node_data.get('link2', ''),
        sort_index=idx,
    )
    db.session.add(n)
    for i, child in enumerate(node_data.get('children') or []):
        save_tree_nodes(tree_id, child, node_data['id'], i)