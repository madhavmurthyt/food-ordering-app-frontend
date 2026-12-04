const { test, expect } = require("@playwright/test");

test.describe("Forgot Password Flow", () => {
    test("login page has 'Forgot password?' link", async ({ page }) => {
        await page.goto("/login");
        const link = page.locator("a[href='/forgot-password']", { hasText: /forgot password/i });
        await expect(link).toBeVisible();
    });

    test("forgot password link navigates to /forgot-password", async ({ page }) => {
        await page.goto("/login");
        await page.locator("a[href='/forgot-password']").click();
        await expect(page).toHaveURL(/forgot-password/);
    });

    test("forgot password page renders email form", async ({ page }) => {
        await page.goto("/forgot-password");
        await expect(page.getByLabel(/email/i)).toBeVisible();
        await expect(page.getByRole("button", { name: /send reset link/i })).toBeVisible();
        await expect(page.locator("text=/forgot password/i").first()).toBeVisible();
    });

    test("forgot password — empty email shows validation error", async ({ page }) => {
        await page.goto("/forgot-password");
        await page.getByRole("button", { name: /send reset link/i }).click();
        await expect(page.locator("text=/required/i").first()).toBeVisible();
    });

    test("forgot password — invalid email shows validation error", async ({ page }) => {
        await page.goto("/forgot-password");
        await page.getByLabel(/email/i).fill("not-an-email");
        await page.getByRole("button", { name: /send reset link/i }).click();
        await expect(page.locator("text=/invalid/i").first()).toBeVisible();
    });

    test("forgot password — valid email shows success message", async ({ page }) => {
        await page.goto("/forgot-password");

        // Intercept the API call
        await page.route("**/api/auth/forgot-password", async (route) => {
            await route.fulfill({
                status: 200,
                body: JSON.stringify({
                    message: "If an account with that email exists, a password reset link has been sent.",
                }),
            });
        });

        await page.getByLabel(/email/i).fill("test@example.com");
        await page.getByRole("button", { name: /send reset link/i }).click();

        // Should show success message
        await expect(page.locator("text=/check your email/i")).toBeVisible({ timeout: 5000 });
        await expect(page.getByRole("link", { name: /back to login/i })).toBeVisible();
    });

    test("forgot password — success message has Back to Login link", async ({ page }) => {
        await page.goto("/forgot-password");

        await page.route("**/api/auth/forgot-password", async (route) => {
            await route.fulfill({
                status: 200,
                body: JSON.stringify({ message: "Link sent." }),
            });
        });

        await page.getByLabel(/email/i).fill("test@example.com");
        await page.getByRole("button", { name: /send reset link/i }).click();
        await expect(page.locator("text=/check your email/i")).toBeVisible({ timeout: 5000 });

        const loginLink = page.getByRole("link", { name: /back to login/i });
        await expect(loginLink).toBeVisible();
        await loginLink.click();
        await expect(page).toHaveURL(/login/);
    });

    test("forgot password — real backend: valid email returns 200", async ({ page }) => {
        await page.goto("/forgot-password");
        await page.getByLabel(/email/i).fill("qaadmin@test.com");
        await page.getByRole("button", { name: /send reset link/i }).click();
        await expect(page.locator("text=/check your email/i")).toBeVisible({ timeout: 5000 });
    });

    test("forgot password — real backend: non-existent email also shows success (no leak)", async ({ page }) => {
        await page.goto("/forgot-password");
        await page.getByLabel(/email/i).fill("nobody@nowhere.com");
        await page.getByRole("button", { name: /send reset link/i }).click();
        await expect(page.locator("text=/check your email/i")).toBeVisible({ timeout: 5000 });
    });
});

test.describe("Reset Password Page", () => {
    test("reset password page renders with valid token in URL", async ({ page }) => {
        await page.goto("/reset-password/some-valid-token-uuid");
        await expect(page.locator("text=/set new password/i")).toBeVisible();
        await expect(page.getByLabel(/new password/i)).toBeVisible();
        await expect(page.getByLabel(/confirm password/i)).toBeVisible();
        await expect(page.getByRole("button", { name: /reset password/i })).toBeVisible();
    });

    test("reset password — empty fields show required errors", async ({ page }) => {
        await page.goto("/reset-password/test-token");
        await page.getByRole("button", { name: /reset password/i }).click();
        const requiredErrors = page.locator("text=/required/i");
        await expect(requiredErrors.first()).toBeVisible();
    });

    test("reset password — short password shows min length error", async ({ page }) => {
        await page.goto("/reset-password/test-token");
        await page.getByLabel(/new password/i).fill("Ab1!");
        await page.getByLabel(/confirm password/i).fill("Ab1!");
        await page.getByRole("button", { name: /reset password/i }).click();
        await expect(page.locator("text=/at least 8/i").first()).toBeVisible();
    });

    test("reset password — mismatched passwords show error", async ({ page }) => {
        await page.goto("/reset-password/test-token");
        await page.getByLabel(/new password/i).fill("StrongPass1!");
        await page.getByLabel(/confirm password/i).fill("DifferentPass2@");
        await page.getByRole("button", { name: /reset password/i }).click();
        await expect(page.locator("text=/do not match/i").first()).toBeVisible();
    });

    test("reset password — weak password (no special char) shows error", async ({ page }) => {
        await page.goto("/reset-password/test-token");
        await page.getByLabel(/new password/i).fill("WeakPass1");
        await page.getByLabel(/confirm password/i).fill("WeakPass1");
        await page.getByRole("button", { name: /reset password/i }).click();
        await expect(page.locator("text=/uppercase.*lowercase.*number.*special|special/i").first()).toBeVisible();
    });

    test("reset password — successful reset shows confirmation", async ({ page }) => {
        await page.goto("/reset-password/valid-test-token");

        await page.route("**/api/auth/reset-password", async (route) => {
            await route.fulfill({
                status: 200,
                body: JSON.stringify({ message: "PASSWORD RESET SUCCESSFULLY" }),
            });
        });

        await page.getByLabel(/new password/i).fill("NewPass@123");
        await page.getByLabel(/confirm password/i).fill("NewPass@123");
        await page.getByRole("button", { name: /reset password/i }).click();

        await expect(page.locator("text=/password reset successfully/i")).toBeVisible({ timeout: 5000 });
        await expect(page.getByRole("link", { name: /go to login/i }).or(page.getByRole("button", { name: /go to login/i }))).toBeVisible();
    });

    test("reset password — expired/used token shows error with 'Request new link'", async ({ page }) => {
        await page.goto("/reset-password/expired-token");

        await page.route("**/api/auth/reset-password", async (route) => {
            await route.fulfill({
                status: 400,
                body: JSON.stringify({ code: "RPW-004", message: "Invalid or expired reset token" }),
            });
        });

        await page.getByLabel(/new password/i).fill("NewPass@123");
        await page.getByLabel(/confirm password/i).fill("NewPass@123");
        await page.getByRole("button", { name: /reset password/i }).click();

        await expect(page.locator("text=/expired|already been used/i").first()).toBeVisible({ timeout: 5000 });
        await expect(page.getByRole("link", { name: /request new link/i }).or(page.getByRole("button", { name: /request new link/i }))).toBeVisible();
    });

    test("reset password — 'Request new link' navigates to /forgot-password", async ({ page }) => {
        await page.goto("/reset-password/expired-token");

        await page.route("**/api/auth/reset-password", async (route) => {
            await route.fulfill({
                status: 400,
                body: JSON.stringify({ code: "RPW-004", message: "Invalid or expired reset token" }),
            });
        });

        await page.getByLabel(/new password/i).fill("NewPass@123");
        await page.getByLabel(/confirm password/i).fill("NewPass@123");
        await page.getByRole("button", { name: /reset password/i }).click();

        await page.locator("text=/expired|already been used/i").first().waitFor({ timeout: 5000 });

        const reqLink = page.getByRole("link", { name: /request new link/i })
            .or(page.getByRole("button", { name: /request new link/i }));
        await reqLink.click();
        await expect(page).toHaveURL(/forgot-password/);
    });

    test("no JS console errors on forgot-password page", async ({ page }) => {
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await page.goto("/forgot-password");
        await page.waitForTimeout(2000);
        expect(errors).toEqual([]);
    });

    test("no JS console errors on reset-password page", async ({ page }) => {
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await page.goto("/reset-password/some-token");
        await page.waitForTimeout(2000);
        expect(errors).toEqual([]);
    });
});
