from datetime import datetime
from flask_login import UserMixin
from extensions import db


class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(100))
    is_admin = db.Column(db.Boolean, default=False)
    is_leader = db.Column(db.Boolean, default=False)
    module = db.Column(db.String(100), default='默认模块')
    group = db.Column('group', db.String(20), default='A')  # group 是关键字，加引号
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def check_password(self, raw):
        return self.password == raw

    def to_dict(self):
        return {
            'id': self.id, 'username': self.username,
            'is_admin': bool(self.is_admin), 'is_leader': bool(self.is_leader),
            'module': self.module or '', 'group': self.group or 'A',
        }


class SkillTree(db.Model):
    __tablename__ = 'skill_trees'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    author = db.Column(db.String(50))
    version = db.Column(db.String(20), default='1.0')
    default_skill_points = db.Column(db.Integer, default=10)
    module = db.Column(db.String(100), default='默认模块')
    mode = db.Column(db.Text, default='tree')
    extra_data = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    nodes = db.relationship('SkillNode', backref='tree', lazy=True,
                            cascade='all, delete-orphan')


class SkillNode(db.Model):
    __tablename__ = 'skill_nodes'
    id = db.Column(db.Integer, primary_key=True)
    node_id = db.Column(db.String(50), nullable=False)
    tree_id = db.Column(db.Integer, db.ForeignKey('skill_trees.id'), nullable=False)
    parent_id = db.Column(db.String(50))
    topic = db.Column(db.Text, nullable=False)
    direction = db.Column(db.String(10))
    expanded = db.Column(db.Boolean, default=True)
    status = db.Column(db.String(20), default='locked')
    cost = db.Column(db.Integer, default=1)
    background_color = db.Column(db.String(20), default='#FFD700')
    foreground_color = db.Column(db.String(20), default='#000000')
    description = db.Column(db.Text)
    link = db.Column(db.String(500))
    link2 = db.Column(db.String(500))
    extra_data = db.Column(db.Text)
    level = db.Column(db.Integer, default=1)
    module = db.Column(db.String(100), default='默认模块')
    sort_index = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (db.Index('idx_tree_node', 'tree_id', 'node_id'),)


class UserSkillTreeState(db.Model):
    __tablename__ = 'user_skill_tree_states'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    tree_id = db.Column(db.Integer, db.ForeignKey('skill_trees.id'), nullable=False)
    node_id = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='locked')
    skill_points = db.Column(db.Integer, default=0)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (db.UniqueConstraint('user_id', 'tree_id', 'node_id', name='uq_user_tree_node'),)


class NodeClickHistory(db.Model):
    __tablename__ = 'node_click_histories'
    id = db.Column(db.Integer, primary_key=True)
    tree_id = db.Column(db.Integer, db.ForeignKey('skill_trees.id'), nullable=False)
    node_id = db.Column(db.String(50), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    username = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class NodeEditHistory(db.Model):
    __tablename__ = 'node_edit_histories'
    id = db.Column(db.Integer, primary_key=True)
    tree_id = db.Column(db.Integer, db.ForeignKey('skill_trees.id'), nullable=False)
    node_id = db.Column(db.String(50), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    username = db.Column(db.String(50))
    change_details = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class LearningTask(db.Model):
    __tablename__ = 'learning_tasks'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    tree_id = db.Column(db.Integer, db.ForeignKey('skill_trees.id'), nullable=False)
    node_id = db.Column(db.String(50), nullable=False)
    task_type = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default='assigned')
    assigner_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    completed_at = db.Column(db.DateTime)