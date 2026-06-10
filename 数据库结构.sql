learning_tasks
CREATE TABLE learning_tasks (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	tree_id INTEGER NOT NULL, 
	node_id VARCHAR(50) NOT NULL, 
	task_type VARCHAR(20) NOT NULL, 
	status VARCHAR(20), 
	assigner_id INTEGER, 
	created_at DATETIME, 
	updated_at DATETIME, 
	completed_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(tree_id) REFERENCES skill_trees (id), 
	FOREIGN KEY(assigner_id) REFERENCES users (id)
);

node_click_histories
CREATE TABLE node_click_histories (
	id INTEGER NOT NULL, 
	tree_id INTEGER NOT NULL, 
	node_id VARCHAR(50) NOT NULL, 
	user_id INTEGER, 
	username VARCHAR(50), 
	created_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(tree_id) REFERENCES skill_trees (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

node_edit_histories
CREATE TABLE node_edit_histories (
	id INTEGER NOT NULL, 
	tree_id INTEGER NOT NULL, 
	node_id VARCHAR(50) NOT NULL, 
	user_id INTEGER, 
	username VARCHAR(50), 
	change_details TEXT, 
	created_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(tree_id) REFERENCES skill_trees (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE skill_nodes (
	id INTEGER NOT NULL, 
	node_id VARCHAR(50) NOT NULL, 
	tree_id INTEGER NOT NULL, 
	parent_id VARCHAR(50), 
	topic TEXT NOT NULL, 
	direction VARCHAR(10), 
	expanded BOOLEAN, 
	status VARCHAR(20), 
	cost INTEGER, 
	background_color VARCHAR(20), 
	foreground_color VARCHAR(20), 
	description TEXT, 
	link VARCHAR(500), 
	extra_data TEXT, 
	created_at DATETIME, 
	updated_at DATETIME, level INTEGER DEFAULT 1, module VARCHAR(100) DEFAULT "默认模块", link2 VARCHAR(500), sort_index INTEGER DEFAULT 0, 
	PRIMARY KEY (id), 
	FOREIGN KEY(tree_id) REFERENCES skill_trees (id)
);

CREATE INDEX idx_tree_node ON skill_nodes (tree_id, node_id);

CREATE TABLE skill_trees (
	id INTEGER NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	author VARCHAR(50), 
	version VARCHAR(20), 
	default_skill_points INTEGER, 
	created_at DATETIME, 
	updated_at DATETIME, module VARCHAR(100) DEFAULT "默认模块", mode TEXT DEFAULT 'tree', extra_data TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE user_skill_tree_states (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	tree_id INTEGER NOT NULL, 
	node_id VARCHAR(50) NOT NULL, 
	status VARCHAR(20), 
	skill_points INTEGER, 
	updated_at DATETIME, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_user_tree_node UNIQUE (user_id, tree_id, node_id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(tree_id) REFERENCES skill_trees (id)
);

CREATE INDEX idx_user_tree_node ON user_skill_tree_states (user_id, tree_id, node_id);

CREATE TABLE users (
	id INTEGER NOT NULL, 
	username VARCHAR(50) NOT NULL, 
	password VARCHAR(100), 
	is_admin BOOLEAN, 
	created_at DATETIME, module VARCHAR(100) DEFAULT "默认模块", "group" VARCHAR(20) DEFAULT "A", is_leader BOOLEAN DEFAULT 0, 
	PRIMARY KEY (id), 
	UNIQUE (username)
);