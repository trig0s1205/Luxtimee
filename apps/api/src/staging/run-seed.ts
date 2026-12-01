import { PrismaClient, OrderSource, OrderStage, OrderStatus, PriceType, ReceiptChannel, Role } from '@prisma/client';
import { hashPassword } from '../auth/password.util';
import { assertStagingSeedAllowed } from './staging-seed.guard';

assertStagingSeedAllowed(process.env);

const prisma = new PrismaClient();
const seedPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
if (!seedPassword) {
  console.error('SEED_ADMIN_PASSWORD es obligatoria en el seed de staging.');
  process.exit(1);
}

async function main() {
  const passwordHash = hashPassword(seedPassword!);
  const users = [
    { email: 'staging-superadmin@example.test', name: 'Staging Super', role: Role.SUPER_ADMIN },
    { email: 'staging-admin@example.test', name: 'Staging Admin', role: Role.ADMIN },
    { email: 'staging-vendedor@example.test', name: 'Staging Vendedor', role: Role.VENDEDOR_LOCAL },
    { email: 'staging-cliente@example.test', name: 'Staging Cliente', role: Role.CUSTOMER },
  ];
  const created: Record<string, string> = {};
  for (const user of users) {
    const row = await prisma.user.upsert({
      where: { email: user.email },
      update: { role: user.role, name: user.name, passwordHash },
      create: { ...user, passwordHash },
    });
    created[user.role] = row.id;
  }

  const zones = [
    { name: 'Zona falsa Piedecuesta', cost: 0, isNational: false },
    { name: 'Zona falsa Nacional', cost: 17000, isNational: true },
  ];
  let localZoneId = '';
  for (const zone of zones) {
    const row = await prisma.shippingZone.upsert({
      where: { name: zone.name },
      update: { cost: zone.cost, isNational: zone.isNational },
      create: zone,
    });
    if (!zone.isNational) localZoneId = row.id;
  }

  const settings = [
    { key: 'whatsapp_link', value: { url: '', messagePrefix: 'SOLO PRUEBAS' } },
    { key: 'commission_percent', value: { percent: 5 } },
    { key: 'profit_config', value: { reinvestmentPercent: 35, ownerProfitPercent: 65 } },
    {
      key: 'payroll_config',
      value: { workers: [{ name: 'Persona Falsa Nómina', monthlySalary: 1_000_000 }] },
    },
    {
      key: 'platform_config',
      value: {
        supportEmail: 'staging-ayuda@example.test',
        city: 'Ciudad ficticia — staging',
        instagramUrl: '',
        tiktokUrl: '',
        facebookUrl: '',
      },
    },
  ];
  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }

  const brand = await prisma.brand.upsert({
    where: { slug: 'marca-ficticia-staging' },
    update: {},
    create: { name: 'Marca Ficticia', slug: 'marca-ficticia-staging' },
  });
  const category = await prisma.category.upsert({
    where: { slug: 'estilo-falso-staging' },
    update: {},
    create: { name: 'Estilo falso', slug: 'estilo-falso-staging' },
  });
  const care = await prisma.careTemplate.upsert({
    where: { id: 'seed-care-staging' },
    update: {},
    create: {
      id: 'seed-care-staging',
      name: 'Cuidados falsos staging',
      instructions: 'Texto de prueba. No es un reloj real.',
    },
  });

  const watches = [
    {
      sku: 'STG-FAKE-001',
      model: 'Alfa de mentira',
      slug: 'reloj-falso-alfa',
      retailPrice: 500_000,
      wholesalePrice: 400_000,
      cost: 250_000,
    },
    {
      sku: 'STG-FAKE-002',
      model: 'Beta de mentira',
      slug: 'reloj-falso-beta',
      retailPrice: 800_000,
      wholesalePrice: 640_000,
      cost: 400_000,
    },
  ];
  const watchIds: string[] = [];
  for (const watch of watches) {
    const row = await prisma.watch.upsert({
      where: { slug: watch.slug },
      update: {
        isActive: true,
        isPublished: true,
        deletedAt: null,
        stock: 4,
        retailPrice: watch.retailPrice,
        wholesalePrice: watch.wholesalePrice,
        cost: watch.cost,
      },
      create: {
        sku: watch.sku,
        brand: { connect: { id: brand.id } },
        category: { connect: { id: category.id } },
        model: watch.model,
        slug: watch.slug,
        movementType: 'Cuarzo falso',
        specs: { note: 'dato ficticio de staging' },
        retailPrice: watch.retailPrice,
        wholesalePrice: watch.wholesalePrice,
        cost: watch.cost,
        profitPercent: 35,
        stock: 4,
        isPublished: true,
        careTemplate: { connect: { id: care.id } },
      },
    });
    watchIds.push(row.id);
  }

  const sellerId = created[Role.VENDEDOR_LOCAL];
  const samples = [
    {
      readableId: 'STG-WEB-0001',
      source: OrderSource.WEB,
      channel: ReceiptChannel.WEB,
      customerName: 'Cliente Falso Web',
      customerEmail: 'comprador-web@example.test',
      unitPrice: 500_000,
      watchIndex: 0,
    },
    {
      readableId: 'STG-LOC-0001',
      source: OrderSource.LOCAL,
      channel: ReceiptChannel.LOCAL,
      customerName: 'Cliente Falso Local',
      customerEmail: 'comprador-local@example.test',
      unitPrice: 800_000,
      watchIndex: 1,
    },
  ];
  for (const sample of samples) {
    const order = await prisma.order.upsert({
      where: { readableId: sample.readableId },
      update: {},
      create: {
        readableId: sample.readableId,
        stage: OrderStage.ORDER,
        status: OrderStatus.ENTREGADO,
        source: sample.source,
        customerName: sample.customerName,
        customerAddress: 'Calle Falsa 123, ciudad de pruebas',
        customerEmail: sample.customerEmail,
        shippingZoneId: localZoneId || undefined,
        subtotal: sample.unitPrice,
        total: sample.unitPrice,
        sellerId,
        paidAt: new Date('2026-01-15T15:00:00.000Z'),
        deliveredAt: new Date('2026-01-16T15:00:00.000Z'),
        items: {
          create: {
            watchId: watchIds[sample.watchIndex],
            productName: watches[sample.watchIndex].model,
            productSku: watches[sample.watchIndex].sku,
            productRef: 'FAKE',
            quantity: 1,
            unitPrice: sample.unitPrice,
            unitCostSnapshot: watches[sample.watchIndex].cost,
            priceType: PriceType.RETAIL,
          },
        },
      },
    });
    await prisma.saleReceipt.upsert({
      where: { number: `R-${sample.readableId}` },
      update: {},
      create: {
        number: `R-${sample.readableId}`,
        sequence: sample.watchIndex + 1,
        orderId: order.id,
        orderReadableId: sample.readableId,
        channel: sample.channel,
        saleDate: new Date('2026-01-15T15:00:00.000Z'),
        customerName: sample.customerName,
        customerEmail: sample.customerEmail,
        sellerId,
        sellerName: 'Staging Vendedor',
        subtotal: sample.unitPrice,
        total: sample.unitPrice,
        businessSnapshot: { name: 'LUXTIMEE STAGING' },
        warrantyTerms: 'Texto falso de garantía para pruebas.',
        paymentsSnapshot: [],
        items: {
          create: {
            position: 1,
            productName: watches[sample.watchIndex].model,
            brandName: 'Marca Ficticia',
            model: watches[sample.watchIndex].model,
            sku: watches[sample.watchIndex].sku,
            quantity: 1,
            unitPrice: sample.unitPrice,
            lineTotal: sample.unitPrice,
            warrantyMonths: 12,
            warrantyStartsAt: new Date('2026-01-15T15:00:00.000Z'),
          },
        },
      },
    });
  }

  const expenseActor = created[Role.ADMIN];
  const expenseNames = [
    { name: 'Gasto falso local', origin: 'LOCAL' as const, amount: 20_000 },
    { name: 'Gasto falso plataforma', origin: 'PLATAFORMA' as const, amount: 15_000 },
  ];
  for (const expense of expenseNames) {
    const existing = await prisma.expense.findFirst({ where: { name: expense.name } });
    if (!existing) {
      await prisma.expense.create({
        data: {
          name: expense.name,
          description: 'Solo datos de staging',
          amount: expense.amount,
          spentAt: new Date('2026-01-10T15:00:00.000Z'),
          origin: expense.origin,
          createdById: expenseActor,
        },
      });
    }
  }

  console.log('Seed de staging listo. Usuarios @example.test. No son cuentas reales.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
