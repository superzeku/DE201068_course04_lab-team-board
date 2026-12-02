import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../lib/prisma.js';

beforeEach(async () => {
  await prisma.task.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
