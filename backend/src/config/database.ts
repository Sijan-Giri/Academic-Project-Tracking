import { PrismaClient } from '@prisma/client';
import { getCurrentInstitutionId } from '../lib/tenant-context';

const UNSCOPED_MODELS = new Set([
  'Institution',
  'SubscriptionPayment',
  'RefreshToken',
  'PasswordResetToken',
]);

const injectInstitutionIntoData = (data: any, institutionId: string): any => {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data.map((item) => injectInstitutionIntoData(item, institutionId));
  }

  const next: Record<string, any> = { ...data };
  if (next.institutionId === undefined && next.institution === undefined) {
    next.institutionId = institutionId;
  }

  for (const key of Object.keys(next)) {
    const val = next[key];
    if (!val || typeof val !== 'object' || val instanceof Date || Array.isArray(val)) continue;

    // Recursively tag nested relation writes (e.g., studentProfile: { create: ... }, scores: { create: [...] })
    if ('create' in val || 'createMany' in val || 'connectOrCreate' in val) {
      const nested = { ...val };
      if (nested.create) {
        nested.create = injectInstitutionIntoData(nested.create, institutionId);
      }
      if (nested.createMany && nested.createMany.data) {
        nested.createMany = {
          ...nested.createMany,
          data: injectInstitutionIntoData(nested.createMany.data, institutionId),
        };
      }
      if (nested.connectOrCreate) {
        const handleCoc = (c: any) =>
          c && typeof c === 'object'
            ? { ...c, create: injectInstitutionIntoData(c.create, institutionId) }
            : c;
        nested.connectOrCreate = Array.isArray(nested.connectOrCreate)
          ? nested.connectOrCreate.map(handleCoc)
          : handleCoc(nested.connectOrCreate);
      }
      next[key] = nested;
    }
  }

  return next;
};

const createExtendedPrisma = (client: PrismaClient) =>
  client.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!model || UNSCOPED_MODELS.has(model)) {
            return query(args);
          }

          const institutionId = getCurrentInstitutionId();
          if (!institutionId) {
            return query(args);
          }

          const nextArgs: any = args ? { ...args } : {};

          switch (operation) {
            case 'findMany':
            case 'findFirst':
            case 'findFirstOrThrow':
            case 'findUnique':
            case 'findUniqueOrThrow':
            case 'count':
            case 'aggregate':
            case 'groupBy':
            case 'update':
            case 'updateMany':
            case 'delete':
            case 'deleteMany':
              nextArgs.where = { ...(nextArgs.where || {}), institutionId };
              if (operation === 'update' && nextArgs.data) {
                // Inject institutionId into any nested create/createMany inside update.data
                for (const key of Object.keys(nextArgs.data)) {
                  const val = nextArgs.data[key];
                  if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
                    if ('create' in val || 'createMany' in val) {
                      nextArgs.data = {
                        ...nextArgs.data,
                        [key]: {
                          ...val,
                          ...(val.create ? { create: injectInstitutionIntoData(val.create, institutionId) } : {}),
                          ...(val.createMany?.data
                            ? { createMany: { ...val.createMany, data: injectInstitutionIntoData(val.createMany.data, institutionId) } }
                            : {}),
                        },
                      };
                    }
                  }
                }
              }
              break;

            case 'create':
              nextArgs.data = injectInstitutionIntoData(nextArgs.data, institutionId);
              break;

            case 'createMany':
            case 'createManyAndReturn':
              nextArgs.data = injectInstitutionIntoData(nextArgs.data, institutionId);
              break;

            case 'upsert':
              nextArgs.where = { ...(nextArgs.where || {}), institutionId };
              nextArgs.create = injectInstitutionIntoData(nextArgs.create, institutionId);
              break;

            default:
              break;
          }

          return query(nextArgs);
        },
      },
    },
  });

const globalForPrisma = globalThis as unknown as {
  basePrisma?: PrismaClient;
  prisma?: ReturnType<typeof createExtendedPrisma>;
};

export const basePrisma =
  globalForPrisma.basePrisma ||
  new PrismaClient({
    log: ['error'],
  });

export const prisma = globalForPrisma.prisma || createExtendedPrisma(basePrisma);

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.basePrisma = basePrisma;
  globalForPrisma.prisma = prisma;
}

export default prisma;
