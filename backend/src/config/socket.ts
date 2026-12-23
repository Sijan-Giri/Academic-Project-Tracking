import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './env';
import { getCurrentInstitutionId, runWithTenant } from '../lib/tenant-context';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  role?: string;
  institutionId?: string;
}

let io: Server | null = null;

const scopedRoom = (institutionId: string | undefined, suffix: string) =>
  institutionId ? `inst:${institutionId}:${suffix}` : suffix;

export const initSocket = (httpServer: HttpServer): Server => {
  const allowedOrigins = (env.CORSORIGIN || 'http://localhost:5173').split(',').map(o => o.trim());

  io = new Server(httpServer, {
    pingInterval: 20_000,
    pingTimeout: 10_000,
    maxHttpBufferSize: 1e6,
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes(origin) ||
          allowedOrigins.includes('*') ||
          process.env.NODE_ENV === 'development' ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:')
        ) {
          return callback(null, true);
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    },
  });

  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
        userId: string;
        role: string;
        institutionId?: string;
      };
      if (!decoded.institutionId) {
        return next(new Error('Invalid socket authentication token: missing institution'));
      }
      socket.userId = decoded.userId;
      socket.role = decoded.role;
      socket.institutionId = decoded.institutionId;
      next();
    } catch (err) {
      next(new Error('Invalid socket authentication token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    if (socket.role && socket.institutionId) {
      socket.join(scopedRoom(socket.institutionId, `role:${socket.role}`));
    }

    socket.on('join:team', (teamId: string) => {
      if (teamId && socket.institutionId) {
        socket.join(scopedRoom(socket.institutionId, `team:${teamId}`));
      }
    });

    socket.on('leave:team', (teamId: string) => {
      if (teamId && socket.institutionId) {
        socket.leave(scopedRoom(socket.institutionId, `team:${teamId}`));
      }
    });

    socket.on('join:conversation', async (conversationId: string) => {
      if (!socket.userId || !socket.institutionId) {
        socket.emit('chat:error', { code: 'UNAUTHORIZED', message: 'Not authenticated' });
        return;
      }

      if (socket.role === 'ADMIN') {
        socket.emit('chat:error', { code: 'FORBIDDEN', message: 'Admin users cannot access conversations' });
        console.warn(`[Socket] Admin user ${socket.userId} attempted join:conversation ${conversationId}`);
        return;
      }

      if (!conversationId) {
        socket.emit('chat:error', { code: 'BAD_REQUEST', message: 'conversationId is required' });
        return;
      }

      try {
        const { isParticipant } = await import('../modules/chat/chat.service');
        const allowed = await runWithTenant({ institutionId: socket.institutionId }, () =>
          isParticipant(conversationId, socket.userId!)
        );

        if (!allowed) {
          socket.emit('chat:error', { code: 'FORBIDDEN', message: 'Not a participant in this conversation' });
          console.warn(`[Socket] Unauthorized join:conversation by user ${socket.userId} for conversation ${conversationId}`);
          return;
        }

        socket.join(scopedRoom(socket.institutionId, `conversation:${conversationId}`));
      } catch (err: any) {
        socket.emit('chat:error', { code: 'INTERNAL_ERROR', message: 'Failed to join conversation' });
        console.error(`[Socket] join:conversation error for user ${socket.userId}:`, err?.message);
      }
    });

    socket.on('leave:conversation', (conversationId: string) => {
      if (conversationId && socket.institutionId) {
        socket.leave(scopedRoom(socket.institutionId, `conversation:${conversationId}`));
      }
    });
  });

  console.log('⚡ Socket.IO initialized successfully');
  return io;
};

export const getIO = (): Server => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

export const emitToUser = (userId: string, event: string, data: any) => {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
};

export const emitToRole = (role: string, event: string, data: any, institutionId?: string) => {
  if (!io) return;
  const instId = institutionId || getCurrentInstitutionId();
  if (!instId) return;
  io.to(scopedRoom(instId, `role:${role}`)).emit(event, data);
};

export const emitToTeam = (teamId: string, event: string, data: any, institutionId?: string) => {
  if (!io) return;
  const instId = institutionId || getCurrentInstitutionId();
  if (!instId) return;
  io.to(scopedRoom(instId, `team:${teamId}`)).emit(event, data);
};

export const emitToConversation = (conversationId: string, event: string, data: any, institutionId?: string) => {
  if (!io) return;
  const instId = institutionId || getCurrentInstitutionId();
  if (!instId) return;
  io.to(scopedRoom(instId, `conversation:${conversationId}`)).emit(event, data);
};

export const broadcastEvent = (event: string, data: any, room?: string, institutionId?: string) => {
  if (!io) return;
  const instId = institutionId || getCurrentInstitutionId();
  if (!instId) return;
  if (room) {
    const targetRoom = room.startsWith('inst:') || room.startsWith('user:') ? room : scopedRoom(instId, room);
    io.to(targetRoom).emit(event, data);
  } else {
    io.to(scopedRoom(instId, 'role:COORDINATOR'))
      .to(scopedRoom(instId, 'role:ADMIN'))
      .emit(event, data);
  }
};
