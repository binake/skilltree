from flask import Blueprint, jsonify, render_template
from flask_login import login_required, current_user
from models import SkillTree, SkillNode, UserSkillTreeState, User

bp = Blueprint('progress', __name__)


@bp.route('/dashboard.html')
@login_required
def dashboard_page():
    return render_template('dashboard.html')


@bp.route('/api/dashboard/stats')
@login_required
def stats():
    total_users = User.query.count()
    total_trees = SkillTree.query.count()
    total_nodes = SkillNode.query.filter(SkillNode.node_id != 'root').count()
    total_acts = UserSkillTreeState.query.filter(
        UserSkillTreeState.status == 'activated',
        UserSkillTreeState.node_id != 'root'
    ).count()

    groups = []
    for g in ('A', 'B', 'C', 'D'):
        users = User.query.filter_by(group=g).all()
        uids = [u.id for u in users]
        if uids:
            acts = UserSkillTreeState.query.filter(
                UserSkillTreeState.user_id.in_(uids),
                UserSkillTreeState.status == 'activated',
                UserSkillTreeState.node_id != 'root'
            ).count()
        else:
            acts = 0
        possible = len(uids) * total_nodes
        groups.append({
            'group': g, 'user_count': len(uids),
            'progress': round(acts / possible * 100, 1) if possible else 0,
        })

    return jsonify({
        'overview': {
            'total_users': total_users, 'total_trees': total_trees,
            'total_nodes': total_nodes, 'total_activations': total_acts,
        },
        'groups': groups,
    })