import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config();

/**
 * Окремий DataSource для TypeORM CLI (міграції).
 * Не використовується NestJS-застосунком — лише командами migration:*.
 */
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER || 'nest_user',
  password: process.env.DB_PASSWORD || 'nest_password',
  database: process.env.DB_NAME || 'store_db',
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
