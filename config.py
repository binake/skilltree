#!/usr/bin/env python
# -*- coding: UTF-8 -*-
"""
@Project : Python
@File    : config.py
@IDE     : PyCharm
@Author  : Gavin
@Date    : 2026/6/10 17:34
@DESC    : 
"""
import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-change-me')
    SQLALCHEMY_DATABASE_URI = 'sqlite:///skill_tree.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JSON_AS_ASCII = False