import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const adminPass = await bcrypt.hash("admin123", 10);
  const cashierPass = await bcrypt.hash("cashier123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@factoryshop.pk" },
    update: {},
    create: {
      name: "Shop Admin",
      email: "admin@factoryshop.pk",
      passwordHash: adminPass,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "cashier@factoryshop.pk" },
    update: {},
    create: {
      name: "Counter Cashier",
      email: "cashier@factoryshop.pk",
      passwordHash: cashierPass,
      role: "CASHIER",
    },
  });

  const categories: { name: string; slug: string; children?: string[] }[] = [
    { name: "Pants", slug: "pants" },
    { name: "Shirts", slug: "shirts" },
    { name: "T-Shirts", slug: "t-shirts" },
    { name: "Track Suits", slug: "track-suits" },
    { name: "Trousers", slug: "trousers" },
    { name: "Baby Frocks", slug: "baby-frocks" },
    {
      name: "School Uniforms",
      slug: "school-uniforms",
      children: ["Boys", "Girls"],
    },
    { name: "Accessories", slug: "accessories", children: ["Belts", "Ties"] },
    { name: "Summer Collection", slug: "summer-collection" },
    { name: "Winter Collection", slug: "winter-collection" },
  ];

  for (const cat of categories) {
    const parent = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { name: cat.name, slug: cat.slug },
    });
    if (cat.children) {
      for (const childName of cat.children) {
        const childSlug = `${cat.slug}-${childName.toLowerCase()}`;
        await prisma.category.upsert({
          where: { slug: childSlug },
          update: {},
          create: { name: childName, slug: childSlug, parentId: parent.id },
        });
      }
    }
  }

  const pantsCat = await prisma.category.findUnique({ where: { slug: "pants" } });
  const shirtsCat = await prisma.category.findUnique({ where: { slug: "shirts" } });
  const uniformBoys = await prisma.category.findUnique({ where: { slug: "school-uniforms-boys" } });

  if (pantsCat) {
    const pant = await prisma.product.upsert({
      where: { id: "seed-prod-pant-1" },
      update: {},
      create: {
        id: "seed-prod-pant-1",
        name: "Cotton Dress Pant",
        description: "Formal cotton pant, slim fit",
        categoryId: pantsCat.id,
        costPrice: 800,
        sellingPrice: 1500,
      },
    });
    for (const size of ["30", "32", "34", "36"]) {
      for (const color of ["Black", "Navy"]) {
        const sku = `PANT-${size}-${color.toUpperCase()}`;
        await prisma.productVariant.upsert({
          where: { sku },
          update: {},
          create: {
            productId: pant.id,
            sku,
            size,
            color,
            stockQty: 25,
            lowStockThreshold: 5,
          },
        });
      }
    }
  }

  if (shirtsCat) {
    const shirt = await prisma.product.upsert({
      where: { id: "seed-prod-shirt-1" },
      update: {},
      create: {
        id: "seed-prod-shirt-1",
        name: "Formal Cotton Shirt",
        description: "Full-sleeve formal shirt",
        categoryId: shirtsCat.id,
        costPrice: 600,
        sellingPrice: 1200,
      },
    });
    for (const size of ["S", "M", "L", "XL"]) {
      for (const color of ["White", "Sky Blue"]) {
        const sku = `SHIRT-${size}-${color.replace(" ", "").toUpperCase()}`;
        await prisma.productVariant.upsert({
          where: { sku },
          update: {},
          create: {
            productId: shirt.id,
            sku,
            size,
            color,
            stockQty: 30,
            lowStockThreshold: 5,
          },
        });
      }
    }
  }

  if (uniformBoys) {
    const uniform = await prisma.product.upsert({
      where: { id: "seed-prod-uniform-boys-1" },
      update: {},
      create: {
        id: "seed-prod-uniform-boys-1",
        name: "Boys School Uniform Set",
        description: "Shirt + pant set for school",
        categoryId: uniformBoys.id,
        costPrice: 900,
        sellingPrice: 1800,
      },
    });
    for (const size of ["Kids-5", "Kids-7", "Kids-9", "Kids-11", "Kids-13"]) {
      const sku = `UNI-B-${size.toUpperCase()}`;
      await prisma.productVariant.upsert({
        where: { sku },
        update: {},
        create: {
          productId: uniform.id,
          sku,
          size,
          color: "White/Navy",
          stockQty: 15,
          lowStockThreshold: 3,
        },
      });
    }
  }

  console.log("Seed complete.");
  console.log("Admin:   admin@factoryshop.pk / admin123");
  console.log("Cashier: cashier@factoryshop.pk / cashier123");
  console.log(`Seeded admin user id: ${admin.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
