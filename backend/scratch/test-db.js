require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

console.log('DATABASE_URL:', process.env.DATABASE_URL);
console.log('DIRECT_URL:', process.env.DIRECT_URL);

const p = new PrismaClient();
p.$connect()
  .then(() => {
    console.log('✅ CONNECTED OK');
    process.exit(0);
  })
  .catch((e) => {
    console.error('❌ CONNECTION ERROR:', e.message);
    console.error('Error code:', e.code);
    console.error('Full error:', JSON.stringify(e, null, 2));
    process.exit(1);
  });
