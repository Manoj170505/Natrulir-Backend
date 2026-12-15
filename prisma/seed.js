const { PrismaClient } = require('@prisma/client');
const { DEFAULT_CATEGORIES } = require('../src/controllers/categoryController');

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing all sample and dummy products, orders, categories, and insights...');
  await prisma.order.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.insight.deleteMany({});

  console.log('Seeding official Natrulir segments & categories...');
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.create({ data: cat });
  }

  console.log('Database reset complete: 0 dummy products, 0 dummy orders, 12 official categories ready.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
