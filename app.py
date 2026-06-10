#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : app.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:34
@DESC    : 
"""
from flask import Flask, redirect, url_for
from flask_login import current_user
from config import Config
from extensions import db, login_manager
from routes import register_blueprints

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    db.init_app(app)
    login_manager.init_app(app)
    register_blueprints(app)

    @app.route('/')
    def root():
        if not current_user.is_authenticated:
            return redirect(url_for('auth.login_page'))
        if current_user.is_admin:
            return redirect(url_for('tree.index_page'))
        return redirect(url_for('tree.view_page'))

    return app

if __name__ == '__main__':
    app = create_app()
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=5000, debug=True)