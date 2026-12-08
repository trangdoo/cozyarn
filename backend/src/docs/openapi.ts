export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CozyYarn V3 API',
    version: '3.0.0',
    description:
      'REST API cho CozyYarn V3 (Phương án C: Express + TypeScript + Zod + MySQL Raw SQL).',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': {
      get: {
        summary: 'Liveness probe',
        tags: ['System'],
        responses: {
          '200': {
            description: 'API process is alive',
          },
        },
      },
    },
    '/ready': {
      get: {
        summary: 'Readiness probe (MySQL connectivity)',
        tags: ['System'],
        responses: {
          '200': { description: 'Ready to receive traffic' },
          '503': { description: 'Database unavailable' },
        },
      },
    },
  },
};
