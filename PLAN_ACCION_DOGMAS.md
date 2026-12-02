# Plan de Acción: Auditoría de Dogmas, Refactor y Suite de Testing

> **Rama de trabajo:** `refactor/engineering-dogmas-and-tests` (aislada de `main`)
> **Objetivo:** Auditar `ARGLOG---JobBoard` contra los 7 Dogmas de Ingeniería, corregir las desviaciones de forma incremental y cubrir el proyecto con tests unitarios (Vitest) y E2E (Playwright) antes de mergear a `main`.

---

## 1. Decisiones de Arquitectura y Límites (Resolución de Tensiones)

Para evitar contradicciones entre los 7 dogmas, Next.js App Router y la cobertura de testing, se fijan estas reglas operativas:

1. **Screaming Domain pragmático (Dogma 1 + Dogma 2):**
   - `src/app/` conserva la estructura de rutas exigida por Next.js App Router, pero se mantiene como **capa delgada** (routing, auth check, lectura de params y renderizado).
   - `src/actions/` actúa únicamente como **adaptador de frontera** (`FormData`/inputs → validación Zod → llamada a dominio/DB → `revalidatePath` + `ActionResponse`).
   - La lógica de negocio no trivial (reglas, permisos, transiciones de estado, builders de consultas) se extrae a `src/domains/<dominio>/` (`auth`, `candidates`, `companies`, `jobs`, `admin`).
   - **Límite anti sobre-ingeniería:** No se crean interfaces/repositorios abstractos ni DTOs redundantes para CRUDs simples; Prisma se consume directo cuando no hay regla de negocio que justifique capa intermedia.

2. **Fail Fast controlado en Server Components y Actions (Dogma 5 + UX):**
   - Se prohíbe capturar excepciones con `catch {}` vacíos o devolver colecciones vacías (`[]`, `{ jobs: [], totalJobs: 0 }`) ocultando fallos de base de datos o red.
   - **Fallo de infraestructura:** se registra con `Logger.error(...)` (con `source`, `stack` y `metadata`) y se propaga explícitamente (`throw` hacia `error.tsx` en Server Components, HTTP `500`/`502` en Route Handlers, o `ActionResponse` de error en Server Actions).
   - **Estado vacío legítimo:** `0` resultados desde una consulta exitosa se maneja como estado vacío normal en la UI.
   - Cada segmento principal (`src/app/error.tsx`, `src/app/admin/error.tsx`, `src/app/dashboard/error.tsx`) debe contar con boundary `error.tsx` para evitar caídas sin recuperación.

3. **Pirámide de Testing y Aislamiento de Servicios Externos (E2E + Unitarios):**
   - **Base de datos de test:** Postgres local en Docker (`docker-compose.yml` / puerto `5433`) con seed determinista y reset controlado. **Prohibido** ejecutar tests destructivos contra Supabase de producción.
   - **Servicios externos (Cloudinary / Resend):** en modo test se reemplazan por stubs/adaptadores locales para evitar latencia, flakiness y escritura en servicios reales.
   - **Distribución de cobertura:**
     - **Vitest (Unitarios / Integración ligera):** schemas Zod, reglas puras en `src/domains/`, guards RBAC, `ActionResponse`, helpers y Route Handlers (`/api/cv/[id]`).
     - **Playwright (E2E):** flujos críticos completos de extremo a extremo por rol (público, auth, candidato, empresa, admin), evitando duplicar en browser edge cases ya cubiertos por Vitest.

---

## 2. Reglas de Análisis y Detección de Problemáticas

Cada archivo bajo `src/` se evaluará con criterios objetivos y verificables:

| Dogma | Regla de Auditoría (Qué buscamos) | Evidencia de Incumplimiento |
| :--- | :--- | :--- |
| **1. Screaming Domain & SoC** | Verificar separación entre routing/UI, adaptadores de frontera (`actions/`) y lógica de dominio (`domains/`). | Server Components con queries Prisma complejas; lógica de negocio mezclada con `FormData`, `redirect` o `revalidatePath`. |
| **2. KISS & YAGNI** | Detectar abstracciones especulativas, wrappers sin valor, flags muertos o código críptico. | Capas intermedias redundantes o helpers genéricos usados en un único lugar sin motivo de variación. |
| **3. DRY Semántico** | Distinguir duplicación accidental de duplicación de regla de negocio. | Reglas idénticas (validación de sesión/rol, cálculo de expiración, mapeo de errores) repetidas en múltiples archivos, o abstracciones que acoplan dominios distintos. |
| **4. Inmutabilidad & Pureza** | Identificar lógica determinista (reglas, filtros, validaciones, slugs, permisos) atrapada dentro de funciones con I/O. | Transiciones de estado o reglas de negocio imposibles de testear sin mockear Prisma, Next.js o Cloudinary. |
| **5. Fail Fast & Errores Explícitos** | Revisar todas las fronteras de entrada y todos los bloques `try/catch`. | `catch` vacíos o sin contexto (`catch {}`), retornos silenciosos (`null`, `[]`) ante fallos de infraestructura, falta de validación en fronteras. |
| **6. POLA & Observabilidad** | Verificar que nombres, contratos y efectos secundarios coincidan, y que `Logger` sea útil en producción. | Funciones que sorprenden por omisión o efecto oculto (ej. `dev` omitido en `Sidebar`), logs silenciados en `NODE_ENV === "production"`, errores sin `source` ni `metadata`. |
| **7. Predicate Pushdown** | Revisar toda consulta Prisma (`findMany`, `findFirst`) y uso de `.filter()`, `.map()`, `.sort()`, `.slice()` sobre resultados de DB. | Consultas sin `take`/`skip` (ej. `admin/dashboard`), carga de tablas no visibles según la `view`, conteos o filtros en memoria JS en lugar de `where`/`count`/`_count` en Postgres. |

---

## 3. Fases de Ejecución

### Fase 0 — Entorno de Testing Aislado
- Configurar **Vitest** para tests unitarios y scripts en `package.json` (`test:unit`, `test:e2e`, `typecheck`, `lint`).
- Levantar y validar **Postgres local en Docker** (`docker-compose.yml`, puerto `5433`) con migraciones y seed determinista de prueba.
- Configurar stubs de test para Cloudinary y Resend.

### Fase 1 — Auditoría Profunda por Dominio
Recorrido sistemático archivo por archivo de `src/`:
1. **Auth & Sesión:** `auth.ts`, `auth-guard.ts`, `session.ts`, `login`, `register`, `update-password`.
2. **Candidatos & CVs:** `upload-cv`, `delete-cv`, `upload-avatar`, `update-profile`, `apply-jobs`, `withdraw-application`, `/api/cv/[id]`.
3. **Empresas & Ofertas:** `company/*`, `create-job`, `update-job`, `delete-jobs`, `update-job-status`, `jobs/get-jobs`.
4. **Administración & Sistema:** `admin/dashboard`, `admin/*`, `system.ts`, `logger.ts`, `email.ts`, `proxy.ts`.

**Entregable de Fase 1:** Inventario priorizado (`Crítico` / `Alto` / `Medio`) con `archivo:línea`, dogma afectado y remediación concreta.

### Fase 2 — Remediación Incremental (en `refactor/engineering-dogmas-and-tests`)
1. **Observabilidad & Fail Fast (Dogmas 5 y 6):**
   - Habilitar salida estructurada JSON en `Logger` en producción (`console.error` / `console.warn`).
   - Eliminar `catch` silenciosos y fallbacks engañosos; agregar boundaries `error.tsx`.
2. **Predicate Pushdown & Performance en Admin (Dogma 7):**
   - En `admin/dashboard/page.tsx`: consultar únicamente la `view` activa + conteos (`prisma.*.count()`), con paginación real (`skip`/`take`) en Postgres.
   - Reemplazar conteos y filtros en memoria por agregaciones/predicados SQL vía Prisma.
3. **Pureza, SoC y Screaming Domain (Dogmas 1, 2, 3 y 4):**
   - Extraer lógica pura y reglas de negocio a `src/domains/<dominio>/` manteniendo Server Actions y App Router delgados.

### Fase 3 — Cobertura de Tests (Vitest + Playwright)
- **Vitest:** schemas Zod, reglas puras de dominio, guards RBAC, `ActionResponse`, sanitización y Route Handlers (`/api/cv/[id]`).
- **Playwright E2E:**
  - Público: home, búsqueda/filtros de ofertas, detalle.
  - Auth: login híbrido (email/CUIT), registro candidato/empresa, protección de rutas.
  - Candidato: perfil, subir/descargar/borrar CV, postular y retirar postulación.
  - Empresa: crear/editar/pausar oferta, ver postulantes y buscar candidatos.
  - Admin: aprobar/rechazar empresas, paginación/búsqueda de candidatos, descarga de CV, moderación de ofertas/tags.

### Fase 4 — Verificación Final y Merge a `main`
- Ejecutar suite completa: `tsc --noEmit`, `eslint`, `test:unit`, `test:e2e` y `next build`.
- Revisar diff completo antes de mergear a `main`.
