const { Company } = require('./models');

async function approveCompanyKYC() {
  try {
    // Aprobar KYC de las empresas activas
    const [updated] = await Company.update(
      { 
        kycStatus: 'approved',
        status: 'activa'
      },
      { 
        where: { 
          rif: ['J-98765432-1', 'J-12345678-9']
        } 
      }
    );

    console.log('\n✅ KYC aprobado para empresas activas');
    console.log(`📊 ${updated} empresa(s) actualizada(s)\n`);
    
    // Mostrar empresas verificadas
    const companies = await Company.findAll({
      where: { kycStatus: 'approved' },
      attributes: ['commercialName', 'businessName', 'rif', 'status', 'kycStatus'],
    });
    
    console.log('🎉 Empresas ahora disponibles para búsqueda:\n');
    companies.forEach(c => {
      console.log(`   ✅ ${c.commercialName || c.businessName}`);
      console.log(`      RIF: ${c.rif}`);
      console.log('');
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

approveCompanyKYC();
