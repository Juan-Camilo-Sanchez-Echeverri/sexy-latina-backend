# AGENTS.md

## Comandos de verificación

```bash
pnpm lint        # ESLint + Prettier — debe pasar antes de build
pnpm build       # Compila TypeScript
pnpm test        # Tests unitarios (requiere MongoDB + Redis o mocks)
```

El orden es `lint` y luego `build`; ambos deben pasar antes de commitear. No hay CI configurado.

## Linting estricto — sin `any`

`@typescript-eslint/no-explicit-any` está configurado como **error**. Evitar tipos `any` por completo. Usar `unknown` o tipos adecuados.

TypeScript también habilita `noUnusedLocals` y `noUnusedParameters` — imports/variables no usadas fallarán el build.

## Path aliases

TypeScript y Jest usan estos aliases — mantenerlos sincronizados:
- `@common/*` → `src/common/*`
- `@modules/*` → `src/modules/*`
- `@configs/*` → `src/configs/*`

## Patrón de capas por módulo

Cada módulo bajo `src/modules/` sigue:

- `controller.ts` — handlers HTTP, decoradores Swagger, guards
- `service.ts` — lógica de negocio, implementa `ICrudService<T>`
- `repositories/<nombre>.repository.ts` — acceso a datos, extiende `EntityRepository<T>`
- `schemas/<nombre>.schema.ts` — esquema Mongoose, debe extender `BaseSchema` para `createdAt`/`updatedAt`
- `dto/` — validación de request/response (class-validator)
- `errors/` — strings centralizados de errores
- `responses/` — shapes de respuesta estandarizados
- `swagger/` — decoradores de ejemplos Swagger
- `guards/` — autorización específica del módulo

Los repositorios envuelven `EntityRepository<T>` (en `src/common/database/entity.repository.ts`). Provee `findOne`, `find`, `findPaginate`, `create`, `findOneAndUpdate`, `deleteMany`, `aggregate` — todos con preferencia de lectura de replica-set (`secondaryPreferred`).

## Guards globales — todas las rutas están protegidas

`AppModule` registra globalmente: `ThrottlerGuard` (50 req/60s), `AuthGuard` (JWT), `RolesGuard`. Cada ruta requiere auth salvo que se exima explícitamente.

ValidationPipe: `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`. Campos DTO desconocidos son rechazados.

## CommonModule es @Global

`src/common/common.module.ts` exporta `LogModule`, `EventEmitterModule`, `CacheModule` (Redis via Keyv), `StorageModule`. Todos los módulos de negocio los reciben automáticamente — no importar.

## Carga de variables de entorno

`NODE_ENV` determina qué archivo `.env` se carga en `src/configs/envs.config.ts`:
- `local` → `.env.local`
- `development` → `.env.development`
- `production` → `.env`

Los tests cargan `.env.test` vía `test/jest-setup.ts` (puede no existir en el repo).

`ALLOWED_ORIGINS` se separa por `,` antes de validación.

## Auto-generación de Swagger

El plugin NestJS Swagger en `nest-cli.json` genera docs automáticamente de:
- `*.dto.ts` — clases DTO
- `*.schema.ts` — esquemas Mongoose
- `*.response.ts` — clases de respuesta

Los comentarios en estas clases se convierten en descripciones Swagger via `dtoKeyOfComment` y `controllerKeyOfComment`.

## Scripts Windows vs Unix

`start:dev` usa sintaxis Windows `set NODE_ENV=local&&`. Los scripts PM2 usan `export`. En Linux/macOS, usar comandos Docker o PM2 en vez de los scripts `start:*`.

## Requiere MongoDB Replica Set

Transacciones y sesiones requieren un Replica Set de MongoDB. `pnpm docker:local` levanta Mongo, Redis y redis-commander con el replica set configurado. Clusters Atlas ya son replicados.

## Gestor de paquetes

El proyecto usa **pnpm** (v11+). No usar npm. Las dependencias no-hoisteadas deben declararse explícitamente en `package.json` — no confiar en el hoisting de npm.
