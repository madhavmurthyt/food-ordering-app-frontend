const { test, expect } = require("@playwright/test");

/**
 * f06-QA: Search by Cuisine Type E2E Tests
 *
 * Tests the CategoryBar cuisine filter chips (src/common/home/CategoryBar.js)
 * and the browse page filtering logic (src/screens/home/Home.js).
 */

const MOCK_CUISINE_CATEGORIES = {
    categories: [
        { id: "cuisine-1", category_name: "Indian" },
        { id: "cuisine-2", category_name: "Italian" },
        { id: "cuisine-3", category_name: "Chinese" },
    ],
};

const MOCK_ALL_RESTAURANTS = {
    restaurants: [
        {
            id: "rest-001",
            restaurant_name: "Spice Garden",
            photo_URL: "https://via.placeholder.com/300x200",
            categories: "Indian, Biryani",
            customer_rating: 4.5,
            number_customers_rated: 120,
            average_price: 350,
        },
        {
            id: "rest-002",
            restaurant_name: "Pizza Palace",
            photo_URL: "https://via.placeholder.com/300x200",
            categories: "Italian, Pizza",
            customer_rating: 4.2,
            number_customers_rated: 90,
            average_price: 500,
        },
        {
            id: "rest-003",
            restaurant_name: "Dragon Wok",
            photo_URL: "https://via.placeholder.com/300x200",
            categories: "Chinese, Noodles",
            customer_rating: 4.0,
            number_customers_rated: 65,
            average_price: 400,
        },
    ],
};

const MOCK_INDIAN_RESTAURANTS = {
    restaurants: [
        {
            id: "rest-001",
            restaurant_name: "Spice Garden",
            photo_URL: "https://via.placeholder.com/300x200",
            categories: "Indian, Biryani",
            customer_rating: 4.5,
            number_customers_rated: 120,
            average_price: 350,
        },
    ],
};

async function setupRoutes(page) {
    // Mock cuisine categories
    await page.route("**/api/categories", async (route) => {
        await route.fulfill({
            status: 200,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(MOCK_CUISINE_CATEGORIES),
        });
    });
    // Mock restaurants — use regex to match with or without query string
    await page.route(/\/api\/restaurant(\?.*)?$/, async (route) => {
        const url = route.request().url();
        if (url.includes("cuisine=cuisine-1")) {
            // Filtered by Indian cuisine
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_INDIAN_RESTAURANTS),
            });
        } else if (url.includes("cuisine=")) {
            // Other cuisine filter — return empty
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ restaurants: [] }),
            });
        } else {
            // All restaurants (no cuisine filter)
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ALL_RESTAURANTS),
            });
        }
    });
    // Mock category endpoint (old-style categories)
    await page.route("**/api/category", async (route) => {
        await route.fulfill({
            status: 200,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ categories: [] }),
        });
    });
    // Mock hours endpoints to avoid 404 noise
    await page.route("**/api/restaurants/*/hours", async (route) => {
        await route.fulfill({
            status: 200,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currently_open: true, hours: [] }),
        });
    });
    // Mock restaurant name search
    await page.route("**/api/restaurant/name/**", async (route) => {
        await route.fulfill({
            status: 200,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(MOCK_ALL_RESTAURANTS),
        });
    });
    // Mock restaurant by category
    await page.route("**/api/restaurant/category/**", async (route) => {
        await route.fulfill({
            status: 200,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(MOCK_ALL_RESTAURANTS),
        });
    });
}

test.describe("Search by Cuisine Type (f06)", () => {
    test("cuisine chips appear on browse page", async ({ page }) => {
        await setupRoutes(page);
        await page.goto("/");

        // Wait for cuisine chips to render
        await page.waitForTimeout(2000);

        // The "All" chip should always be present
        const allChip = page.locator("[class*=MuiChip-root]").filter({ hasText: "All" });
        await expect(allChip).toBeVisible({ timeout: 5000 });

        // Verify cuisine category chips from API
        await expect(page.locator("[class*=MuiChip-root]").filter({ hasText: "Indian" })).toBeVisible();
        await expect(page.locator("[class*=MuiChip-root]").filter({ hasText: "Italian" })).toBeVisible();
        await expect(page.locator("[class*=MuiChip-root]").filter({ hasText: "Chinese" })).toBeVisible();
    });

    test("selecting a cuisine filters restaurants correctly", async ({ page }) => {
        await setupRoutes(page);
        await page.goto("/");

        // Wait for all restaurants to load
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });
        await expect(page.locator("text=Pizza Palace").first()).toBeVisible();
        await expect(page.locator("text=Dragon Wok").first()).toBeVisible();

        // Click the "Indian" cuisine chip
        const indianChip = page.locator("[class*=MuiChip-root]").filter({ hasText: "Indian" });
        await indianChip.click();

        // Wait for filtered results
        await page.waitForTimeout(1000);

        // Should show only Indian restaurants
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });

        // Other restaurants should not be visible
        await expect(page.locator("text=Pizza Palace")).toHaveCount(0, { timeout: 3000 });
        await expect(page.locator("text=Dragon Wok")).toHaveCount(0);
    });

    test("clearing cuisine filter restores all restaurants", async ({ page }) => {
        await setupRoutes(page);
        await page.goto("/");

        // Wait for all restaurants
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });

        // Click Indian chip to filter
        const indianChip = page.locator("[class*=MuiChip-root]").filter({ hasText: "Indian" });
        await indianChip.click();
        await page.waitForTimeout(1000);

        // Verify filtered state
        await expect(page.locator("text=Pizza Palace")).toHaveCount(0, { timeout: 3000 });

        // Click "All" chip to clear filters
        const allChip = page.locator("[class*=MuiChip-root]").filter({ hasText: "All" });
        await allChip.click();
        await page.waitForTimeout(1000);

        // All restaurants should be back
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });
        await expect(page.locator("text=Pizza Palace").first()).toBeVisible();
        await expect(page.locator("text=Dragon Wok").first()).toBeVisible();
    });

    test("restaurant card displays cuisine tags", async ({ page }) => {
        await setupRoutes(page);
        await page.goto("/");

        // Wait for restaurant cards to load
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });

        // Verify category text on restaurant cards
        // HomeRCard renders restaurant.categories as a text string
        await expect(page.locator("text=Indian, Biryani").first()).toBeVisible();
        await expect(page.locator("text=Italian, Pizza").first()).toBeVisible();
        await expect(page.locator("text=Chinese, Noodles").first()).toBeVisible();
    });

    test("cuisine filter does not crash on API error", async ({ page }) => {
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));

        // Mock categories to fail
        await page.route("**/api/categories", async (route) => {
            await route.fulfill({ status: 500, body: "Server Error" });
        });
        await page.route(/\/api\/restaurant(\?.*)?$/, async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ALL_RESTAURANTS),
            });
        });
        await page.route("**/api/category", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ categories: [] }),
            });
        });
        await page.route("**/api/restaurants/*/hours", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currently_open: true, hours: [] }),
            });
        });

        await page.goto("/");
        await page.waitForTimeout(3000);

        // No JS errors should occur
        expect(errors).toEqual([]);
    });

    test("selected cuisine chip shows filled style", async ({ page }) => {
        await setupRoutes(page);
        await page.goto("/");

        // Wait for chips to render
        const indianChip = page.locator("[class*=MuiChip-root]").filter({ hasText: "Indian" });
        await expect(indianChip).toBeVisible({ timeout: 5000 });

        // Before selection, chip should be outlined variant
        const classBefore = await indianChip.getAttribute("class");
        expect(classBefore).toContain("outlined");

        // Click to select
        await indianChip.click();
        await page.waitForTimeout(500);

        // After selection, chip should be filled variant
        const classAfter = await indianChip.getAttribute("class");
        expect(classAfter).toContain("filled");
    });
});
