const { test, expect } = require("@playwright/test");

/**
 * f13-QA: Customer Order History E2E Tests
 *
 * Tests the My Orders page (src/screens/orders/MyOrders.js) and the
 * "My Orders" link in the user dropdown menu (Header.js).
 */

const MOCK_ORDERS = {
    orders: [
        {
            id: "order-001",
            restaurant_name: "Spice Garden",
            restaurant_id: "rest-001",
            status: "DELIVERED",
            total: 450,
            created_at: "2026-12-15T12:30:00Z",
            items: [
                { item_name: "Butter Chicken", quantity: 2, price: 350 },
                { item_name: "Naan", quantity: 2, price: 100 },
            ],
        },
        {
            id: "order-002",
            restaurant_name: "Pizza Palace",
            restaurant_id: "rest-002",
            status: "PLACED",
            total: 600,
            created_at: "2026-12-16T18:00:00Z",
            items: [
                { item_name: "Margherita Pizza", quantity: 1, price: 400 },
                { item_name: "Garlic Bread", quantity: 1, price: 200 },
            ],
        },
    ],
    total_pages: 1,
};

const MOCK_ORDER_DETAIL = {
    id: "order-001",
    restaurant_name: "Spice Garden",
    restaurant_id: "rest-001",
    status: "DELIVERED",
    total: 450,
    discount: 0,
    created_at: "2026-12-15T12:30:00Z",
    payment: "Credit Card",
    address: {
        flat_building_name: "12A Tower",
        locality: "MG Road",
        city: "Bangalore",
        pincode: "560001",
    },
    items: [
        { item_name: "Butter Chicken", quantity: 2, price: 350 },
        { item_name: "Naan", quantity: 2, price: 100 },
    ],
};

const MOCK_RESTAURANT = {
    id: "rest-001",
    restaurant_name: "Spice Garden",
    categories: [
        {
            id: "cat-1",
            category_name: "Main Course",
            items: [
                { id: "item-1", item_name: "Butter Chicken", item_type: "NON_VEG", price: 175 },
                { id: "item-2", item_name: "Naan", item_type: "VEG", price: 50 },
            ],
        },
    ],
};

function setupLoggedInSession(page) {
    return page.evaluate(() => {
        sessionStorage.setItem("access-token", "mock-jwt-token");
        sessionStorage.setItem("first-name", "TestUser");
        sessionStorage.setItem("uuid", "user-uuid-123");
        sessionStorage.setItem("role", "CUSTOMER");
    });
}

test.describe("Customer Order History (f13)", () => {
    test("unauthenticated user is redirected to /login", async ({ page }) => {
        await page.goto("/my-orders");
        await expect(page).toHaveURL(/\/login/);
    });

    test("customer sees past orders on My Orders page", async ({ page }) => {
        // Mock the orders API
        await page.route("**/api/customer/orders?**", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ORDERS),
            });
        });

        await page.goto("/");
        await setupLoggedInSession(page);
        await page.goto("/my-orders");

        // Verify the page heading
        await expect(page.locator("text=My Orders").first()).toBeVisible({ timeout: 5000 });

        // Verify order cards appear with restaurant name, total, status
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });
        await expect(page.locator("text=Pizza Palace").first()).toBeVisible();

        // Verify totals are displayed (₹450, ₹600)
        await expect(page.locator("text=450").first()).toBeVisible();
        await expect(page.locator("text=600").first()).toBeVisible();

        // Verify status chips are shown
        await expect(page.locator("text=DELIVERED").first()).toBeVisible();
        await expect(page.locator("text=PLACED").first()).toBeVisible();
    });

    test("navigate to My Orders via header menu", async ({ page }) => {
        // Mock the orders API
        await page.route("**/api/customer/orders?**", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ORDERS),
            });
        });

        await page.goto("/");
        await setupLoggedInSession(page);
        await page.goto("/");

        // Open user dropdown menu
        const userButton = page.locator("text=TestUser");
        await expect(userButton).toBeVisible({ timeout: 5000 });
        await userButton.click();

        // Click My Orders menu item
        const myOrdersLink = page.getByRole("menuitem", { name: "My Orders" });
        await expect(myOrdersLink).toBeVisible();
        await myOrdersLink.click();

        await expect(page).toHaveURL(/\/my-orders/);
        await expect(page.locator("text=My Orders").first()).toBeVisible({ timeout: 5000 });
    });

    test("order detail shows items, total, status", async ({ page }) => {
        // Mock the orders list
        await page.route("**/api/customer/orders?**", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ORDERS),
            });
        });

        // Mock the order detail endpoint
        await page.route("**/api/customer/orders/order-001", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ORDER_DETAIL),
            });
        });

        await page.goto("/");
        await setupLoggedInSession(page);
        await page.goto("/my-orders");

        // Wait for order cards to load
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });

        // Click on the first order card to view detail
        const firstCard = page.locator("[class*=MuiCardActionArea-root]").first();
        await firstCard.click();

        // Verify detail view shows item breakdown
        await page.waitForTimeout(1000);
        await expect(page.locator("text=Butter Chicken").first()).toBeVisible({ timeout: 5000 });
        await expect(page.locator("text=Naan").first()).toBeVisible();

        // Verify total
        await expect(page.locator("text=Total").first()).toBeVisible();
        await expect(page.locator("text=450").first()).toBeVisible();

        // Verify status chip in detail view
        await expect(page.locator("text=DELIVERED").first()).toBeVisible();

        // Verify payment info
        await expect(page.locator("text=Credit Card").first()).toBeVisible();
    });

    test("re-order button navigates to checkout with cart populated", async ({ page }) => {
        // Mock the orders list
        await page.route("**/api/customer/orders?**", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ORDERS),
            });
        });

        // Mock the order detail endpoint
        await page.route("**/api/customer/orders/order-001", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_ORDER_DETAIL),
            });
        });

        // Mock the restaurant detail endpoint (for re-order)
        await page.route("**/api/restaurant/rest-001", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_RESTAURANT),
            });
        });

        await page.goto("/");
        await setupLoggedInSession(page);
        await page.goto("/my-orders");

        // Wait and click first order card
        await expect(page.locator("text=Spice Garden").first()).toBeVisible({ timeout: 5000 });
        const firstCard = page.locator("[class*=MuiCardActionArea-root]").first();
        await firstCard.click();

        // Wait for detail to load
        await expect(page.locator("text=Butter Chicken").first()).toBeVisible({ timeout: 5000 });

        // Click Re-order button
        const reorderButton = page.getByRole("button", { name: /re-order/i });
        await expect(reorderButton).toBeVisible();
        await reorderButton.click();

        // Should navigate to checkout
        await expect(page).toHaveURL(/\/checkout/, { timeout: 5000 });
    });

    test("empty order history shows no-orders state", async ({ page }) => {
        // Mock empty orders response
        await page.route("**/api/customer/orders?**", async (route) => {
            await route.fulfill({
                status: 200,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orders: [], total_pages: 0 }),
            });
        });

        await page.goto("/");
        await setupLoggedInSession(page);
        await page.goto("/my-orders");

        // Verify empty state
        await expect(page.locator("text=No orders yet")).toBeVisible({ timeout: 5000 });
        await expect(page.getByRole("button", { name: /browse restaurants/i })).toBeVisible();
    });

    test("order history API error does not crash the page", async ({ page }) => {
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));

        // Mock a failed orders API
        await page.route("**/api/customer/orders?**", async (route) => {
            await route.fulfill({ status: 500, body: "Internal Server Error" });
        });

        await page.goto("/");
        await setupLoggedInSession(page);
        await page.goto("/my-orders");

        await page.waitForTimeout(2000);
        expect(errors).toEqual([]);
    });
});
