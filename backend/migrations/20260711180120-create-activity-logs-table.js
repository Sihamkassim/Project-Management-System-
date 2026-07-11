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
  return db.createTable('activity_logs', {
    id: { type: 'uuid', primaryKey: true, defaultValue: new String('gen_random_uuid()') },
    user_id: { 
      type: 'uuid', 
      notNull: true,
      foreignKey: {
        name: 'logs_user_id_fk',
        table: 'users',
        rules: {
          onDelete: 'CASCADE'
        },
        mapping: 'id'
      }
    },
    action: { type: 'string', notNull: true },
    entity_type: { type: 'string', notNull: true },
    entity_id: { type: 'uuid' },
    details: { type: 'jsonb' },
    created_at: { type: 'timestamp', notNull: true, defaultValue: new String('CURRENT_TIMESTAMP') }
  });
};

exports.down = function(db) {
  return db.dropTable('activity_logs');
};

exports._meta = {
  "version": 1
};
