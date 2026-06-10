#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : __init__.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:35
@DESC    : 
"""
from flask import session
from extensions import login_manager
from models import User

@login_manager.user_loader
def load_user(uid):
    return User.query.get(int(uid))

def register_blueprints(app):
    from .auth import bp as auth_bp
    from .tree import bp as tree_bp
    from .node import bp as node_bp
    from .user import bp as user_bp
    from .progress import bp as progress_bp
    from .task import bp as task_bp
    for bp in (auth_bp, tree_bp, node_bp, user_bp, progress_bp, task_bp):
        app.register_blueprint(bp)