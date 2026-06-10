#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : user.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:35
@DESC    : 
"""
from flask import Blueprint, request, jsonify, render_template
from flask_login import login_required, current_user
from extensions import db
from models import User, SkillNode

bp = Blueprint('user', __name__)


@bp.route('/users.html')
@login_required
def users_page():
    if not current_user.is_admin:
        return jsonify({'error': '无权限'}), 403
    return render_template('users.html')


@bp.route('/api/users', methods=['GET'])
@login_required
def list_users():
    users = User.query.order_by(User.id).all()
    return jsonify([u.to_dict() for u in users])


@bp.route('/api/users', methods=['POST'])
@login_required
def create_user():
    if not current_user.is_admin:
        return jsonify({'error': '无权限'}), 403
    d = request.json or {}
    username = (d.get('username') or '').strip()
    if not username:
        return jsonify({'error': '用户名不能为空'}), 400
    if User.query.filter_by(username=username).first():
        return jsonify({'error': '用户名已存在'}), 400
    u = User(
        username=username,
        password=d.get('password') or '123456',
        is_admin=bool(d.get('is_admin')),
        is_leader=bool(d.get('is_leader')),
        module=d.get('module') or '默认模块',
        group=d.get('group') or 'A',
    )
    db.session.add(u)
    db.session.commit()
    return jsonify(u.to_dict()), 201


@bp.route('/api/users/<int:uid>', methods=['PUT'])
@login_required
def update_user(uid):
    if not current_user.is_admin:
        return jsonify({'error': '无权限'}), 403
    u = User.query.get_or_404(uid)
    d = request.json or {}
    if 'username' in d and d['username']:
        existing = User.query.filter_by(username=d['username']).first()
        if existing and existing.id != uid:
            return jsonify({'error': '用户名已存在'}), 400
        u.username = d['username']
    if d.get('password'):
        u.password = d['password']
    for field in ('is_admin', 'is_leader'):
        if field in d:
            setattr(u, field, bool(d[field]))
    if 'module' in d:
        u.module = d['module'] or '默认模块'
    if 'group' in d:
        u.group = d['group'] or 'A'
    db.session.commit()
    return jsonify(u.to_dict())


@bp.route('/api/modules')
@login_required
def get_modules():
    """聚合所有模块（用于下拉框）"""
    user_mods, node_mods = set(), set()
    for u in User.query.all():
        for m in (u.module or '').split(','):
            if m.strip():
                user_mods.add(m.strip())
    for n in db.session.query(SkillNode.module).distinct():
        for m in (n[0] or '').split(','):
            if m.strip():
                node_mods.add(m.strip())
    return jsonify({
        'user': sorted(user_mods) or ['默认模块'],
        'node': sorted(node_mods) or ['默认模块'],
    })