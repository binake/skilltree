from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from extensions import db
from models import SkillTree, SkillNode, UserSkillTreeState, NodeClickHistory, User

bp = Blueprint('node', __name__)


@bp.route('/api/trees/<int:tid>/nodes/<node_id>/activate', methods=['POST'])
@login_required
def activate(tid, node_id):
    SkillTree.query.get_or_404(tid)
    SkillNode.query.filter_by(tree_id=tid, node_id=node_id).first_or_404()

    state = UserSkillTreeState.query.filter_by(
        user_id=current_user.id, tree_id=tid, node_id=node_id).first()
    if not state:
        state = UserSkillTreeState(user_id=current_user.id, tree_id=tid, node_id=node_id)
        db.session.add(state)

    if state.status == 'activated':
        return jsonify({'error': '已点亮'}), 400

    if current_user.is_admin or current_user.is_leader:
        state.status = 'activated'
        msg = '点亮成功'
    else:
        state.status = 'pending_approval'
        msg = '已提交审核'
    db.session.commit()
    return jsonify({'message': msg, 'status': state.status})


@bp.route('/api/trees/<int:tid>/nodes/<node_id>/click', methods=['POST'])
@login_required
def log_click(tid, node_id):
    db.session.add(NodeClickHistory(
        tree_id=tid, node_id=node_id,
        user_id=current_user.id, username=current_user.username,
    ))
    db.session.commit()
    return jsonify({'message': 'ok'})


@bp.route('/api/tasks/pending', methods=['GET'])
@login_required
def pending():
    if not (current_user.is_admin or current_user.is_leader):
        return jsonify({'error': '无权限'}), 403
    q = UserSkillTreeState.query.filter_by(status='pending_approval').all()
    out = []
    for s in q:
        node = SkillNode.query.filter_by(tree_id=s.tree_id, node_id=s.node_id).first()
        u = User.query.get(s.user_id)
        if not (current_user.is_admin or (u and u.group == current_user.group)):
            continue
        out.append({
            'user_id': s.user_id, 'username': u.username if u else '',
            'tree_id': s.tree_id, 'node_id': s.node_id,
            'node_topic': node.topic if node else s.node_id,
            'requested_at': s.updated_at.isoformat() if s.updated_at else '',
        })
    return jsonify(out)


@bp.route('/api/tasks/approve', methods=['POST'])
@login_required
def approve():
    if not (current_user.is_admin or current_user.is_leader):
        return jsonify({'error': '无权限'}), 403
    d = request.json or {}
    s = UserSkillTreeState.query.filter_by(
        user_id=d['user_id'], tree_id=d['tree_id'], node_id=d['node_id']
    ).first_or_404()
    s.status = 'activated'
    db.session.commit()
    return jsonify({'message': 'ok'})