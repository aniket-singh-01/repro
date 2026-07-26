import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const repoUrl = process.env.SEED_REPO_URL;
  if (!repoUrl) {
    throw new Error('Set SEED_REPO_URL to the GitHub repo the agent should work on');
  }

  const installKey = `pk_${randomBytes(12).toString('hex')}`;
  const project = await prisma.project.create({
    data: {
      name: process.env.SEED_PROJECT_NAME ?? 'Demo Store',
      repoUrl,
      installKey,
      defaultRef: process.env.SEED_REPO_REF ?? 'main',
    },
  });

  console.log(`Project ${project.name} created.`);
  console.log(`\n<script src="<your-app-url>/repro.js" data-install-key="${installKey}"></script>\n`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
