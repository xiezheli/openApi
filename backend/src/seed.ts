import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: adminPassword,
      name: 'Admin',
      role: 'ADMIN',
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      password: userPassword,
      name: 'Test User',
      role: 'USER',
    },
  });

  console.log('Created users:', admin.email, user.email);

  const anthropicProvider = await prisma.provider.upsert({
    where: { name: 'Anthropic Official' },
    update: {},
    create: {
      name: 'Anthropic Official',
      type: 'ANTHROPIC',
      baseUrl: 'https://api.anthropic.com',
      priority: 100,
      isActive: true,
    },
  });

  const openaiProvider = await prisma.provider.upsert({
    where: { name: 'OpenAI' },
    update: {},
    create: {
      name: 'OpenAI',
      type: 'OPENAI',
      baseUrl: 'https://api.openai.com',
      priority: 50,
      isActive: true,
    },
  });

  console.log('Created providers');

  const models = [
    { name: 'claude-sonnet-4-5-20250514', providerId: anthropicProvider.id },
    { name: 'claude-opus-4-5-20250514', providerId: anthropicProvider.id },
    { name: 'claude-haiku-3-5-20241022', providerId: anthropicProvider.id },
    { name: 'gpt-4o', providerId: openaiProvider.id },
    { name: 'gpt-4o-mini', providerId: openaiProvider.id },
  ];

  for (const model of models) {
    await prisma.model.upsert({
      where: { name_providerId: { name: model.name, providerId: model.providerId } },
      update: {},
      create: model,
    });
  }

  console.log('Created models');

  await prisma.setting.upsert({
    where: { key: 'site_config' },
    update: {},
    create: {
      key: 'site_config',
      value: {
        siteName: 'Claude Relay Service',
        logo: '/logo.png',
      },
    },
  });

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
