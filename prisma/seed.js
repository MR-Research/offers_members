import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { join, resolve } from 'path';

const prisma = new PrismaClient();

// Resolve data directory (absolute; relative values resolve against the current working directory)
const MOCK_DATA_DIR = process.env.MOCK_DATA_DIR
  ? resolve(process.env.MOCK_DATA_DIR)
  : join(process.cwd(), 'mock-data');

// Table mappings: [jsonFilename, prismaModelName]
const tables = [
  ['members.json',      'gR_ClubPrecios'],
  ['locations.json',    'gC_Almacenes'],
  ['products.json',     'iM_Productos_Presentacion'],
  ['images.json',       'iM_Imagenes_Productos'],
  ['offers.json',       'iA_ofertas_clusters'],
];

async function seed() {
  try {
    for (const [file, model] of tables) {
      const raw = readFileSync(join(MOCK_DATA_DIR, file), 'utf-8');
      const data = JSON.parse(raw);

      // Delete all existing rows
      await prisma[model].deleteMany();

      // Insert all rows
      await prisma[model].createMany({ data });

      console.log(`${model}: ${data.length} rows inserted`);
    }
  } catch (err) {
    console.error('Seed failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
