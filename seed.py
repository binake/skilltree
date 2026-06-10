from app import create_app
from extensions import db
from models import User, SkillTree, SkillNode

def seed():
    app = create_app()
    with app.app_context():
        db.create_all()

        if not User.query.filter_by(username='Gavin').first():
            db.session.add(User(username='Gavin', password='123456',
                                is_admin=True, is_leader=False,
                                module='前端,后端', group='A'))
            print('✓ 创建管理员 Gavin / 123456')

        if not User.query.filter_by(username='alice').first():
            db.session.add(User(username='alice', password='123456',
                                is_admin=False, is_leader=False,
                                module='前端', group='A'))

        db.session.flush()

        if not SkillTree.query.first():
            t = SkillTree(name='前端技能树', module='前端', author='Gavin',
                          default_skill_points=20, mode='tree')
            db.session.add(t)
            db.session.flush()
            nodes = [
                ('root', None,    '前端技能树', 1, 'activated', 0),
                ('n1',   'root',  'HTML/CSS',   1, 'locked',    1),
                ('n2',   'root',  'JavaScript', 1, 'locked',    1),
                ('n3',   'root',  '工程化',     1, 'locked',    1),
                ('n11',  'n1',    'Flexbox',    2, 'locked',    1),
                ('n12',  'n1',    'Grid',       2, 'locked',    1),
                ('n21',  'n2',    'ES6+',       2, 'locked',    1),
                ('n22',  'n2',    'TypeScript', 3, 'locked',    2),
                ('n31',  'n3',    'Webpack',    3, 'locked',    2),
                ('n32',  'n3',    'Vite',       3, 'locked',    2),
            ]
            for i, (nid, pid, topic, lv, status, cost) in enumerate(nodes):
                db.session.add(SkillNode(
                    tree_id=t.id, node_id=nid, parent_id=pid,
                    topic=topic, level=lv, status=status, cost=cost,
                    module='前端', sort_index=i,
                ))
            print('✓ 创建示例技能树')

        db.session.commit()
        print('Done.')

if __name__ == '__main__':
    seed()