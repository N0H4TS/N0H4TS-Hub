const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'hub.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: DB_PATH,
  logging: false,
});

const User = sequelize.define(
  'User',
  {
    username: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.TEXT, allowNull: false },
  },
  { tableName: 'users', underscored: true, timestamps: true, updatedAt: false }
);

const Post = sequelize.define(
  'Post',
  {
    userId: { type: DataTypes.INTEGER, allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
  },
  { tableName: 'posts', underscored: true, timestamps: true, updatedAt: false }
);

Post.belongsTo(User, { foreignKey: 'userId', as: 'author' });
User.hasMany(Post, { foreignKey: 'userId' });

async function initDb() {
  await sequelize.sync();
}

module.exports = { User, Post, initDb };
