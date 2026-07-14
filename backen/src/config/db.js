const { Sequelize } = require('sequelize');
// require('dotenv').config();

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database-new.sqlite',
  logging: false,
  define: {
    timestamps: true,
    underscored: true,
  },
});

module.exports = sequelize;
