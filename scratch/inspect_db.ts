import { prisma } from '../api/src/auth';

async function main() {
  console.log("=== ALL PROMOTIONS ===");
  const promos = await prisma.promotion.findMany({
    include: {
      influencer: {
        include: {
          user: true
        }
      }
    }
  });
  console.dir(promos, { depth: null });
  
  console.log("\n=== ALL INFLUENCER PROFILES ===");
  const profiles = await prisma.influencerProfile.findMany({
    include: {
      user: true
    }
  });
  console.dir(profiles, { depth: null });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
