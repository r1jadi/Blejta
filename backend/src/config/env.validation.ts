import * as Joi from 'joi';

/** Fail fast on boot if required configuration is missing or unsafe. */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(7058),
  DATABASE_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required(),
  // Only used by the Prisma CLI for migrations (see prisma.config.ts).
  DIRECT_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).allow('').optional(),
  DB_POOL_MAX: Joi.number().integer().min(1).max(50).optional(),
  TRUST_PROXY: Joi.string().valid('true', 'false').optional(),
  JWT_SECRET: Joi.string().min(32).required().messages({
    'string.min': 'JWT_SECRET must be at least 32 characters. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"',
  }),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),
  // Comma-separated list of extra origins allowed by CORS (FRONTEND_URL is always allowed).
  CORS_ORIGINS: Joi.string().allow('').default(''),
  STRIPE_SECRET_KEY: Joi.string().allow('').optional(),
  STRIPE_WEBHOOK_SECRET: Joi.string().allow('').optional(),
  SHIPPING_COST: Joi.number().min(0).default(0),
}).unknown(true);
