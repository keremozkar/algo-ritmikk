import { PrismaClient } from '@prisma/client';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import ws from 'ws';

// Enable WebSocket for Neon in Node.js environments (local dev)
// Cloudflare Workers has native WebSocket support, so we skip this there
if (typeof WebSocket === 'undefined') {
    neonConfig.webSocketConstructor = ws;
}

const connectionString = process.env.DATABASE_URL;

const prismaClientSingleton = () => {
    const pool = new Pool({ connectionString });
    const adapter = new PrismaNeon(pool);
    return new PrismaClient({ adapter });
};

declare global {
    var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma;
