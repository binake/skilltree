#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : extensions.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:34
@DESC    : 
"""
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager

db = SQLAlchemy()
login_manager = LoginManager()
login_manager.login_view = 'auth.login_page'