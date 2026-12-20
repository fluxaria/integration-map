import { createServer } from '@/app';
import { installService } from '@/config/infrastructure/container';
import { connectDB, db } from '@/config/infrastructure/sqlite.db';

connectDB();
installService.ensureInstalled();

const httpServer = createServer().listen();

// Give in-flight requests a chance to finish, then close the DB so the WAL
// is checkpointed. The timeout stops a stuck connection from blocking exit.
function shutdown(signal: string): void {
    console.log(`[server] ${signal} received, shutting down`);
    const timer = setTimeout(() => {
        console.error('[server] forced exit after 10s');
        process.exit(1);
    }, 10_000);
    httpServer.close(() => {
        clearTimeout(timer);
        db.close();
        console.log('[server] closed');
        process.exit(0);
    });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
