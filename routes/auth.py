#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : auth.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:35
@DESC    : 
"""
from flask import Blueprint, request, jsonify, render_template, redirect, url_for
from flask_login import login_user, logout_user, login_required, current_user
from models import User

bp = Blueprint('auth', __name__)

@bp.route('/login.html')
def login_page():
    return render_template('login.html')

@bp.route('/api/login', methods=['POST'])
def login_api():
    data = request.json or {}
    user = User.query.filter_by(username=data.get('username', '').strip()).first()
    if not user or user.password != data.get('password', ''):
        return jsonify({'error': '用户名或密码错误'}), 401
    login_user(user, remember=True)
    return jsonify({'message': 'ok', **user.to_dict()})

@bp.route('/api/logout', methods=['POST'])
@login_required
def logout_api():
    logout_user()
    return jsonify({'message': 'ok'})

@bp.route('/api/me')
def me():
    if not current_user.is_authenticated:
        return jsonify({'error': 'not logged in'}), 401
    return jsonify(current_user.to_dict())