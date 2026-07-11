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
  return db.createTable('projects', {
    id: { type: 'uuid', primaryKey: true, defaultValue: new String('gen_random_uuid()') },
    user_id: { 
      type: 'uuid', 
      notNull: true,
      foreignKey: {
        name: 'projects_user_id_fk',
        table: 'users',
        rules: {
          onDelete: 'CASCADE'
        },
        mapping: 'id'
      }
    },
    name: { type: 'string', notNull: true },
    description: { type: 'text' },
    status: { type: 'string', defaultValue: 'active' },
    color: { type: 'string' },
    is_favorite: { type: 'boolean', defaultValue: false },
    created_at: { type: 'timestamp', notNull: true, defaultValue: new String('CURRENT_TIMESTAMP') },
    updated_at: { type: 'timestamp', notNull: true, defaultValue: new String('CURRENT_TIMESTAMP') }
  }).then(() => {
    return db.addIndex('projects', 'projects_user_id_idx', ['user_id']);
  });
};

exports.down = function(db) {
  return db.dropTable('projects');
};

exports._meta = {
  "version": 1
};
