const { Company } = require('./models');

async function listCompanies() {
  try {
    const companies = await Company.findAll({
      attributes: ['id', 'businessName', 'commercialName', 'rif', 'status', 'kycStatus'],
      order: [['createdAt', 'DESC']],
    });

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║              📊 EMPRESAS REGISTRADAS                       ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    if (companies.length === 0) {
      console.log('❌ No hay empresas registradas en la base de datos\n');
    } else {
      companies.forEach((company, index) => {
        console.log(`${index + 1}. ${company.commercialName || company.businessName}`);
        console.log(`   RIF: ${company.rif}`);
        console.log(`   Razón Social: ${company.businessName}`);
        console.log(`   Estado: ${company.status}`);
        console.log(`   KYC: ${company.kycStatus || 'Sin verificar'}`);
        console.log(`   ID: ${company.id.substring(0, 8)}...`);
        console.log('');
      });
      
      console.log(`\n📈 Total: ${companies.length} empresa(s) registrada(s)\n`);
      
      const activas = companies.filter(c => c.status === 'activa').length;
      const verificadas = companies.filter(c => c.kycStatus === 'approved').length;
      
      console.log(`✅ Activas: ${activas}`);
      console.log(`✅ Verificadas (KYC): ${verificadas}\n`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al listar empresas:', error.message);
    process.exit(1);
  }
}

listCompanies();
