// MongoDB initialization script
// This file creates indexes and prepares collections

db = db.getSiblingDB('benchmark');

// Create the users collection with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['id', 'name', 'email'],
      properties: {
        id: {
          bsonType: 'int',
          description: 'User ID - required'
        },
        name: {
          bsonType: 'string',
          description: 'User name - required'
        },
        email: {
          bsonType: 'string',
          pattern: '^.+@.+$',
          description: 'Email address - required'
        },
        age: {
          bsonType: 'int',
          minimum: 0,
          maximum: 150,
          description: 'User age'
        },
        city: {
          bsonType: 'string',
          description: 'City of residence'
        },
        metadata: {
          bsonType: 'object',
          description: 'Additional user metadata'
        }
      }
    }
  }
});

// Create indexes for performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ age: 1, city: 1 });
db.users.createIndex({ 'metadata.preferences.theme': 1 });

print('✓ MongoDB initialization complete');
