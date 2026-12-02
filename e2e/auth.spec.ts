import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {

    // Generamos un email único para cada ejecución del test de registro
    const uniqueEmail = `test.candidate.${Date.now()}@example.com`;

    test('should register a new candidate successfully', async ({ page }) => {
        await page.goto('/register');

        // Seleccionar Rol (Candidato)
        await page.locator('a[href="/register/candidate"]').first().click();
        
        // Verificar que estamos en la sub-ruta
        await expect(page).toHaveURL(/\/register\/candidate/);

        // Llenar formulario
        await page.getByRole('textbox', { name: 'Ej: Juan Pérez' }).fill('Test Automation User');
        await page.getByRole('textbox', { name: 'nombre@ejemplo.com' }).fill(uniqueEmail);
        await page.getByRole('textbox', { name: '••••••••' }).fill('password123!');

        // Esperamos el umbral mínimo humano del time-trap anti-bot
        await page.waitForTimeout(900);

        // Submit
        await page.getByRole('button', { name: 'Registrarme Ahora' }).click();

        // Verificación: El sistema redirige al login después de registrarse
        await expect(page).toHaveURL(/.*login/);
    });

    test('should login with existing credentials', async ({ page }) => {
        const knownEmail = 'candidate1@test.com';
        const knownPass = 'axlrose91';

        await page.goto('/login');

        await page.locator('input[name="identifier"]').fill(knownEmail);
        await page.locator('input[name="password"]').fill(knownPass);

        await page.getByRole('main').getByRole('button', { name: 'Ingresar' }).click();

        // Assert Dashboard
        await expect(page).toHaveURL(/\/dashboard/);
    });

    test('should login a company using its CUIT (hybrid login)', async ({ page }) => {
        await page.goto('/login');

        await page.locator('input[name="identifier"]').fill('30-11223344-5');
        await page.locator('input[name="password"]').fill('axlrose91');
        await page.getByRole('main').getByRole('button', { name: 'Ingresar' }).click();

        await expect(page).toHaveURL(/\/dashboard/);
    });

    test('should reject unauthenticated CV proxy requests with 401', async ({ request }) => {
        const res = await request.get('/api/cv/1');
        expect(res.status()).toBe(401);
    });

    test('should validate form inputs', async ({ page }) => {
        await page.goto('/register/candidate');

        // 1. Submit vacío
        await page.getByRole('button', { name: 'Registrarme Ahora' }).click();

        // Validar que NO navegamos (seguimos en /candidate)
        await expect(page).toHaveURL(/\/register\/candidate/);

        // 2. Email inválido
        await page.locator('input[name="email"]').fill('correo-invalido');
        await page.getByRole('button', { name: 'Registrarme Ahora' }).click();

        await expect(page).toHaveURL(/\/register\/candidate/);
    });

});
