'use strict';

var dbm;
var type;
var seed;

exports.setup = function(options, seedLink) {
  dbm = options.dbmigrate;
  type = dbm.dataType;
  seed = seedLink;
};

exports.up = function(db) {
  return db.createTable('tasks', {
    id: { type: 'uuid', primaryKey: true, defaultValue: new String('gen_random_uuid()') },
    project_id: { 
      type: 'uuid', 
      notNull: true,
      foreignKey: {
        name: 'tasks_project_id_fk',
        table: 'projects',
        rules: {
          onDelete: 'CASCADE'
        },
        mapping: 'id'
      }
    },
    title: { type: 'string', notNull: true },
    description: { type: 'text' },
    status: { type: 'string', defaultValue: 'todo' },
    priority: { type: 'string', defaultValue: 'medium' },
    due_date: { type: 'timestamp' },
    position: { type: 'int', defaultValue: 0 },
    created_at: { type: 'timestamp', notNull: true, defaultValue: new String('CURRENT_TIMESTAMP') },
    updated_at: { type: 'timestamp', notNull: true, defaultValue: new String('CURRENT_TIMESTAMP') }
  }).then(() => {
    return db.addIndex('tasks', 'tasks_project_id_idx', ['project_id']);
  });
};

exports.down = function(db) {
  return db.dropTable('tasks');
};

exports._meta = {
  "version": 1
};
