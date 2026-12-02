# Auditoría Arquitectónica (Fase 1) — 7 Dogmas de Ingeniería

> **Rama:** `refactor/engineering-dogmas-and-tests`
> **Alcance:** Auditoría completa sobre `src/` en los dominios `Auth & Sesión`, `Candidatos & CVs`, `Empresas & Ofertas` y `Administración & Sistema`.

---

## Severidad: Crítico

### 1. Corrupción / fallo garantizado de sesión al subir avatar o logo (Dogmas 5, 6)
- **Dónde:** `src/actions/upload-avatar.ts:58-73`, `src/actions/company/upload-logo.ts:74-88`
- **Problema:** Leen la cookie `user_session` (un JWT firmado) y ejecutan `JSON.parse(currentSessionString)`. Siempre lanza `SyntaxError` después de subir la imagen a Cloudinary y actualizar la DB, devolviendo `success: false` al usuario (y si no fallara, sobrescribiría el JWT con JSON plano rompiendo `verifyJWT`).
- **Remediación:** Eliminar la mutación manual de JSON; leer avatar/logo desde DB o re-firmar con `signJWT(...)` desde un helper centralizado de sesión.

### 2. Fuga de datos sensibles y falta de autenticación en búsqueda de candidatos (Dogmas 5, 6, 7)
- **Dónde:** `src/actions/company/search-candidates.ts:13-64`
- **Problema:** Server Action pública sin `getSession()` / `requireRole()`. Ejecuta `prisma.user.findMany` con `include: { tags: true }` sin `select`, exponiendo todos los campos escalares de `User` (incluyendo `password` hash, `email`, `phone`, `resumeUrl`) a cualquier invocación no autenticada. Además, `catch` (`:60-63`) oculta fallos de DB retornando `{ candidates: [], total: 0 }`.
- **Remediación:** Exigir `requireRole(["company", "admin", "dev"])` (verificando empresa `ACTIVE`), usar `select` explícito excluyendo `password`, y propagar/loguear errores con `Logger.error`.

### 3. Exposición de `password` hash en props hacia Client Components (Dogmas 5, 6)
- **Dónde:** `src/app/dashboard/page.tsx:18-24`, `src/app/dashboard/jobs/[id]/page.tsx:24`, `src/app/admin/dashboard/page.tsx:71-81,90`, `src/app/admin/candidates/[id]/edit/page.tsx:17`, `src/app/admin/companies/[id]/edit/page.tsx:17`, `src/app/admin/jobs/[id]/page.tsx:28`
- **Problema:** Consultas Prisma sobre `user` sin `select` pasan objetos completos (con `password`) como props a Client Components (`CandidateView`, `JobCandidates`, `CompaniesView`, `CandidatesView`, `JobsView`, `EditCandidateForm`, `EditCompanyForm`).
- **Remediación:** Definir `select` explícito sin `password` en toda consulta que alimente UI/Client Components.

### 4. Secreto JWT con fallback hardcodeado (Dogma 5 — Fail Fast)
- **Dónde:** `src/lib/auth.ts:5-7`
- **Problema:** `process.env.SESSION_SECRET || "default_iron_dome_secret_change_me_in_production"` permite firmar y verificar tokens con una clave pública conocida si falta la variable en producción.
- **Remediación:** Validar `SESSION_SECRET` al arranque (Fail Fast lanzando error si falta en `NODE_ENV === "production"`).

### 5. Renderizado HTML sin sanitizar en detalle de oferta admin (Dogma 5)
- **Dónde:** `src/app/admin/jobs/[id]/page.tsx:92`
- **Problema:** `dangerouslySetInnerHTML={{ __html: job.description }}` sin sanitización previa.
- **Remediación:** Sanitizar `description` al persistir o antes de renderizar con un sanitizador dedicado en `src/domains/jobs/`.

---

## Severidad: Alto

### 6. Ausencia total de `Logger` en producción y de boundaries `error.tsx` (Dogmas 5, 6)
- **Dónde:** `src/lib/logger.ts:53-57`; ausencia de `src/app/error.tsx`, `src/app/admin/error.tsx`, `src/app/dashboard/error.tsx`.
- **Problema:** `Logger.log` solo escribe en consola cuando `NODE_ENV !== "production"`; en producción si falla DB o se revisan logs de Vercel, el fallo es invisible. Además no existen `error.tsx` para recuperación controlada.
- **Remediación:** Emitir JSON estructurado por `console.error` / `console.warn` también en producción en `Logger`, y crear `error.tsx` en `src/app/`, `src/app/admin/` y `src/app/dashboard/`.

### 7. Carga masiva sin paginación ni filtrado por vista en Admin Dashboard (Dogma 7)
- **Dónde:** `src/app/admin/dashboard/page.tsx:71-92`, `src/components/admin/views/companies-view.tsx:29-30`, `src/app/admin/companies/[id]/page.tsx:43-45`
- **Problema:** `admin/dashboard/page.tsx` ejecuta 4 `findMany` sin `take`/`skip` (todas las empresas, candidatos, tags y ofertas) en cada carga aunque solo se renderice una `view`. `companies-view.tsx` filtra `PENDING` vs `ACTIVE` en memoria y `admin/companies/[id]/page.tsx` calcula métricas en JS sobre todos los `jobs`.
- **Remediación:** Consultar únicamente la `view` activa con paginación SQL (`skip`/`take`) + `prisma.*.count()` para las tarjetas resumen, moviendo builders de queries a `src/domains/admin/`.

### 8. Fallos de infraestructura silenciados o usando `console.error` sin `Logger` (Dogmas 5, 6)
- **Dónde:**
  - Retornos vacíos ocultando fallos DB: `src/actions/jobs/get-jobs.ts:92-95,119-122`, `src/actions/company/search-candidates.ts:60-63`.
  - `catch` completamente vacíos: `src/actions/admin/delete-tag.ts:21-23`, `src/app/api/cv/[id]/route.ts:55-57,83-87`.
  - `console.error` sin `Logger.error`: `src/lib/email.ts:126-129`, `src/actions/create-job.ts:58-60`, `src/actions/update-job-status.ts:45-48`, `src/actions/withdraw-application.ts:43-46`, `src/actions/admin/update-company.ts:47-51`, `delete-company.ts:32-35`, `update-candidate.ts:44-47`, `delete-candidate.ts:39-43`, `create-tag.ts:29-32`, `delete-job.ts:24-27`, `toggle-job-status.ts:30-34`.
- **Remediación:** Reemplazar `console.error` y `catch` vacíos por `Logger.error(..., "SERVER_ACTION" | "API", error, metadata)`. En `get-jobs.ts`, propagar el error hacia `error.tsx` en lugar de devolver `[]`.

### 9. Falta de validación Zod / validación de parámetros en fronteras (Dogma 5)
- **Dónde:** `src/actions/admin/update-company.ts:16-24`, `update-candidate.ts:12-24`, `create-tag.ts:14-17`, `toggle-job-status.ts:14-18`, `src/actions/update-job-status.ts:9-36`, `withdraw-application.ts:7-19`, `upload-cv.ts:14-33`, `upload-avatar.ts:19-20`, `company/upload-logo.ts:19-20`; `parseInt(id)` sin `isNaN` en `src/app/dashboard/jobs/[id]/page.tsx:16` y `src/app/dashboard/jobs/[id]/edit/page.tsx:19`.
- **Problema:** Campos de `FormData` casteados con `as string` / `as File` sin esquema Zod; `NaN` llega directo a Prisma `findUnique`; `uploadCV` confía solo en `file.type` del cliente sin validar magic bytes PDF (`%PDF-`).
- **Remediación:** Validar todos los inputs con esquemas Zod en la frontera de cada Server Action y validar `Number.isInteger(id) && id > 0` antes de consultar Prisma.

### 10. Lógica de negocio y transición de estados acoplada a Server Actions (Dogmas 1, 4)
- **Dónde:** `src/actions/login.ts:26-68`, `apply-jobs.ts:32-75`, `withdraw-application.ts:28-36`, `update-job.ts:51-60`, `delete-jobs.ts:38-47`, `update-job-status.ts:25-30`, `admin/approve-company.ts:18-40`, `admin/reject-company.ts:18-40`, `lib/utils.ts:8-20`.
- **Problema:** Reglas de negocio puras (elegibilidad de perfil, transiciones `PENDING -> ACTIVE/REJECTED`, permisos de propiedad, expiración de ofertas) mezcladas con `FormData`, Prisma, `cookies()`, `revalidatePath` y `sendEmail`, impidiendo testearlas en Vitest sin mockear Next.js/Prisma.
- **Remediación:** Extraer reglas puras y casos de uso a `src/domains/auth/`, `src/domains/candidates/`, `src/domains/companies/`, `src/domains/jobs/`, `src/domains/admin/`, dejando `src/actions/` como adaptador fino.

---

## Severidad: Medio

### 11. Inconsistencia de contratos Auth/RBAC y omisión de rol `dev` (Dogmas 3, 6)
- **Dónde:** `src/lib/auth.ts:38-54` vs `src/lib/session.ts:5-14` vs `src/lib/auth-guard.ts:8-39`; `src/actions/create-job.ts:12`, `delete-jobs.ts:15,39`, `update-job.ts:52`, `apply-jobs.ts:17`.
- **Problema:** `requireRole` duplica la lectura de cookies de `getSession()`, redirige si falta token pero lanza `Error` si falla el rol; algunas actions usan `requireRole` y otras `getSession()`. Además `dev` está omitido en `createJob`, `deleteJob`, `updateJob` y `applyToJob`.
- **Remediación:** Unificar guards en `src/domains/auth/` (separando guard de página con `redirect` vs guard de acción con error tipado) e incluir consistentemente `dev` donde aplica `admin`.

### 12. Contratos de respuesta heterogéneos en Server Actions (Dogmas 3, 6)
- **Dónde:** `src/actions/update-password.ts:16-59`, `withdraw-application.ts:11-45`, `src/actions/admin/*.ts` vs `ActionResponse` en `login.ts`, `register.ts`, `create-job.ts`, `update-job.ts`.
- **Remediación:** Estandarizar todas las Server Actions sobre `ActionResponse<T>`.

### 13. Sobre-fetching y código muerto menor (Dogmas 2, 7)
- **Dónde:** `src/app/dashboard/page.tsx:27-29,60-70` (consulta `allTags` antes de redirigir `admin`/`dev`, y trae `applications: true` en lugar de `_count`); `src/actions/admin/update-candidate.ts:8` (`if (!await requireAdminAction())` es rama muerta); `src/actions/create-job.ts:51` (`revalidatePath("/dashboard/company")` apunta a ruta inexistente).
- **Remediación:** Mover `allTags` solo a los branches que lo renderizan, usar `_count` en `myJobs`, eliminar rama muerta en `updateCandidate` y corregir `revalidatePath` a `/dashboard`.
