const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const conversations = await prisma.conversation.findMany({
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true } },
        messages: true
      }
    });
    console.log("CONVERSATIONS FOUND:", conversations.length);
    for (const c of conversations) {
      console.log(`\nConv ID: ${c.id}`);
      console.log(`Buyer: ${c.buyer.name} (${c.buyer.email})`);
      console.log(`Org: ${c.organization.name}`);
      console.log(`Messages Count: ${c.messages.length}`);
      for (const m of c.messages) {
        console.log(`  - [${m.senderType}] ${m.content} (status: ${m.status}, date: ${m.createdAt})`);
      }
    }
  } catch (err) {
    console.error("Error checking db:", err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
