const sequelize = require('./config/db');

async function checkSchema() {
  try {
    const [results] = await sequelize.query(`PRAGMA table_info(employees);`);
    console.log('📋 Estructura actual de employees:');
    console.table(results);
    
    console.log('\n📊 Total de columnas:', results.length);
    console.log('Nombres:', results.map(r => r.name).join(', '));
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkSchema();
