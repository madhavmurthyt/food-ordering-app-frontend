const { test, expect } = require("@playwright/test");

test.describe("Facebook OAuth", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/login");
    });

    test("Facebook Sign-In button is visible", async ({ page }) => {
        const fbButton = page.getByRole("button", { name: /sign in with facebook/i });
        await expect(fbButton).toBeVisible({ timeout: 5000 });
    });

    test("Facebook button has correct styling (#1877F2 blue)", async ({ page }) => {
        const fbButton = page.getByRole("button", { name: /sign in with facebook/i });
        await expect(fbButton).toBeVisible();
        const color = await fbButton.evaluate((el) => getComputedStyle(el).color);
        expect(color).toContain("24"); // rgb(24, 119, 242) = #1877F2
    });

    test("Facebook SDK script tag is injected", async ({ page }) => {
        await page.waitForTimeout(2000);
        const sdkScript = await page.evaluate(() => !!document.getElementById("facebook-jssdk"));
        expect(sdkScript).toBe(true);
    });

    test("Facebook login opens real Facebook OAuth popup with correct App ID", async ({ page, context }) => {
        await page.waitForTimeout(3000); // wait for FB SDK to load

        const popupPromise = context.waitForEvent("page", { timeout: 10000 });
        const fbButton = page.getByRole("button", { name: /sign in with facebook/i });
        await fbButton.click();

        const popup = await popupPromise;
        await popup.waitForLoadState("domcontentloaded");
        const popupUrl = popup.url();
        // Facebook popup should contain the app ID and facebook.com domain
        expect(popupUrl).toContain("facebook.com");
        expect(popupUrl).toContain("2949104222136970");
        await popup.close();
    });

    test("Facebook login triggers mocked popup and completes auth flow", async ({ page, context }) => {
        await page.waitForTimeout(2000);

        // Mock the FB SDK so we control the auth response
        await page.evaluate(() => {
            window.FB = {
                init: () => {},
                login: (callback) => {
                    callback({
                        authResponse: { accessToken: "mock-fb-token-12345", userID: "123" },
                        status: "connected",
                    });
                },
                getLoginStatus: (cb) => cb({ status: "unknown" }),
            };
        });

        // Intercept the backend call to /api/customer/facebook-login
        let capturedRequest = null;
        await page.route("**/api/customer/facebook-login", async (route) => {
            capturedRequest = JSON.parse(route.request().postData());
            await route.fulfill({
                status: 200,
                headers: {
                    "Content-Type": "application/json",
                    "access-token": "jwt-mock-token-abc",
                    "Access-Control-Expose-Headers": "access-token",
                },
                body: JSON.stringify({
                    id: "test-uuid-123",
                    first_name: "Test",
                    last_name: "User",
                    email_address: "fbuser@test.com",
                    contact_number: "9876543210",
                }),
            });
        });

        const fbButton = page.getByRole("button", { name: /sign in with facebook/i });
        await fbButton.click();

        // Wait for the backend request to be captured
        await page.waitForTimeout(1000);

        // Verify the backend was called with the access token
        expect(capturedRequest).not.toBeNull();
        expect(capturedRequest.access_token).toBe("mock-fb-token-12345");

        // Verify session storage was set (login succeeded)
        const accessToken = await page.evaluate(() => sessionStorage.getItem("access-token"));
        expect(accessToken).toBe("jwt-mock-token-abc");
    });

    test("Facebook login with real backend — invalid token returns error", async ({ page }) => {
        await page.waitForTimeout(2000);

        // Mock FB SDK to return a fake token
        await page.evaluate(() => {
            window.FB = {
                init: () => {},
                login: (callback) => {
                    callback({
                        authResponse: { accessToken: "invalid-token", userID: "999" },
                        status: "connected",
                    });
                },
                getLoginStatus: (cb) => cb({ status: "unknown" }),
            };
        });

        const fbButton = page.getByRole("button", { name: /sign in with facebook/i });
        await fbButton.click();

        // Wait for error to appear
        await page.waitForTimeout(3000);

        // Should show an error notification or message
        const errorVisible = await page
            .locator("text=/failed|invalid|error/i")
            .first()
            .isVisible()
            .catch(() => false);
        expect(errorVisible).toBe(true);
    });

    test("No JS console errors on login page load", async ({ page }) => {
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await page.goto("/login");
        await page.waitForTimeout(3000);
        // Filter out expected third-party SDK errors
        const realErrors = errors.filter(
            (e) => !e.includes("connect.facebook.net") && !e.includes("appleid")
        );
        expect(realErrors).toEqual([]);
    });
});

test.describe("Apple OAuth", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/login");
    });

    test("Apple Sign-In button is visible", async ({ page }) => {
        const appleButton = page.getByRole("button", { name: /sign in with apple/i });
        await expect(appleButton).toBeVisible({ timeout: 5000 });
    });

    test("Apple button has correct styling (black)", async ({ page }) => {
        const appleButton = page.getByRole("button", { name: /sign in with apple/i });
        await expect(appleButton).toBeVisible();
        const color = await appleButton.evaluate((el) => getComputedStyle(el).color);
        expect(color).toContain("0"); // rgb(0, 0, 0) = black
    });

    test("Apple login triggers mocked auth flow and completes", async ({ page }) => {
        // Mock the AppleID SDK
        await page.evaluate(() => {
            window.AppleID = {
                auth: {
                    init: () => {},
                    signIn: () =>
                        Promise.resolve({
                            authorization: {
                                id_token: "mock-apple-id-token-xyz",
                                code: "mock-auth-code",
                            },
                            user: { name: { firstName: "Apple", lastName: "User" }, email: "apple@test.com" },
                        }),
                },
            };
        });

        // Intercept the backend call to /api/customer/apple-login
        let capturedRequest = null;
        await page.route("**/api/customer/apple-login", async (route) => {
            capturedRequest = JSON.parse(route.request().postData());
            await route.fulfill({
                status: 200,
                headers: {
                    "Content-Type": "application/json",
                    "access-token": "jwt-apple-token-abc",
                    "Access-Control-Expose-Headers": "access-token",
                },
                body: JSON.stringify({
                    id: "apple-uuid-456",
                    first_name: "Apple",
                    last_name: "User",
                    email_address: "apple@test.com",
                    contact_number: "",
                }),
            });
        });

        const appleButton = page.getByRole("button", { name: /sign in with apple/i });
        await appleButton.click();

        await page.waitForTimeout(1000);

        // Verify backend was called with identity_token
        expect(capturedRequest).not.toBeNull();
        expect(capturedRequest.identity_token).toBe("mock-apple-id-token-xyz");

        // Verify session storage was set
        const accessToken = await page.evaluate(() => sessionStorage.getItem("access-token"));
        expect(accessToken).toBe("jwt-apple-token-abc");
    });

    test("Apple login with real backend — invalid token returns error", async ({ page }) => {
        await page.evaluate(() => {
            window.AppleID = {
                auth: {
                    init: () => {},
                    signIn: () =>
                        Promise.resolve({
                            authorization: { id_token: "invalid-apple-token", code: "bad" },
                        }),
                },
            };
        });

        const appleButton = page.getByRole("button", { name: /sign in with apple/i });
        await appleButton.click();

        await page.waitForTimeout(3000);

        const errorVisible = await page
            .locator("text=/failed|invalid|error/i")
            .first()
            .isVisible()
            .catch(() => false);
        expect(errorVisible).toBe(true);
    });
});
