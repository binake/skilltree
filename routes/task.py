#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : task.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:35
@DESC    : 
"""
# routes/task.py 占位
from flask import Blueprint, jsonify
from flask_login import login_required, current_user

bp = Blueprint('task', __name__)

@bp.route('/api/tasks/my')
@login_required
def my_tasks():
    return jsonify({'daily': [], 'weekly': [], 'monthly': [], 'quarterly': [], 'yearly': []})