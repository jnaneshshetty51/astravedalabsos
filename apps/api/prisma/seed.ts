import { PrismaClient, UserRole, ChannelType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Super Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@astravedalabs.com' },
    update: {
      passwordHash,
    },
    create: {
      email: 'admin@astravedalabs.com',
      name: 'Super Admin',
      passwordHash,
      role: UserRole.SUPER_ADMIN,
    },
  });

  console.log('Created Super Admin:', admin.email);

  // 2. Create a Client
  const clientCompany = await prisma.client.upsert({
    where: { id: 'default-client' },
    update: {},
    create: {
      id: 'default-client',
      companyName: 'Default Client Corp',
      email: 'contact@defaultclient.com',
      phone: '1234567890',
    },
  });

  console.log('Created Client Company:', clientCompany.companyName);

  // 3. Create a Client Portal User
  const portalUser = await prisma.clientPortalUser.upsert({
    where: { email: 'client@astravedalabs.com' },
    update: {
      passwordHash,
    },
    create: {
      email: 'client@astravedalabs.com',
      name: 'Test Client',
      passwordHash,
      clientId: clientCompany.id,
    },
  });

  console.log('Created Client Portal User:', portalUser.email);

  // 4. Create Default Channels
  const channels = [
    { name: 'general', type: ChannelType.INTERNAL, isPrivate: false },
    { name: 'marketing-sync', type: ChannelType.INTERNAL, isPrivate: false },
    { name: 'client-support', type: ChannelType.CLIENT, isPrivate: true, clientId: clientCompany.id },
  ];

  for (const ch of channels) {
    await prisma.channel.upsert({
      where: { id: `channel-${ch.name}` },
      update: {},
      create: {
        id: `channel-${ch.name}`,
        ...ch,
      },
    });
  }

  console.log('Created Default Channels');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
