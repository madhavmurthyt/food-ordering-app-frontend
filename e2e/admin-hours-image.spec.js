const { test, expect } = require("@playwright/test");
const path = require("path");

const ADMIN_TOKEN = "admin-test-token";
const ADMIN_NAME = "TestAdmin";
const RESTAURANT_UUID = "rest-admin-001";
const RESTAURANT_NAME = "Admin Test Restaurant";
const ITEM_ID = "item-admin-001";
const ITEM_NAME = "Admin Test Burger";

const FIXTURES_DIR = path.join(__dirname, "fixtures");

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Set session storage to simulate an authenticated admin user. */
async function loginAsAdmin(page) {
    await page.evaluate(({ token, name }) => {
        sessionStorage.setItem("access-token", token);
        sessionStorage.setItem("first-name", name);
        sessionStorage.setItem("role", "ADMIN");
    }, { token: ADMIN_TOKEN, name: ADMIN_NAME });
}

/** Default hours response (all days open 09:00-22:00). */
function defaultHoursResponse(open = true) {
    return {
        currently_open: open,
        hours: DAY_NAMES.map((_, i) => ({
            day_of_week: i,
            open_time: "09:00",
            close_time: "22:00",
            is_closed: false,
        })),
    };
}

/** Mock the Admin Restaurants list endpoint. */
async function mockAdminRestaurants(page) {
    await page.route("**/api/admin/restaurants**", async (route) => {
        const url = route.request().url();
        const method = route.request().method();
        // Only handle GET list requests (with page/size params), not sub-paths
        if (method === "GET" && (url.includes("page=") || url.includes("size="))) {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    restaurants: [{
                        id: RESTAURANT_UUID,
                        restaurant_name: RESTAURANT_NAME,
                        status: "ACTIVE",
                        photo_url: "",
                        average_price_for_two: 500,
                        customer_rating: 4.2,
                        number_of_customers_rated: 10,
                    }],
                    total: 1,
                }),
            });
        } else {
            await route.continue();
        }
    });
}

/** Mock the admin dashboard endpoint. */
async function mockAdminDashboard(page) {
    await page.route("**/api/admin/dashboard", async (route) => {
        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                totalUsers: 10,
                totalRestaurants: 5,
                totalOrders: 100,
                revenue: 50000,
            }),
        });
    });
}

test.describe("BUG-018-QA: Admin sets restaurant hours", () => {
    test("admin opens Hours panel from restaurants tab, saves hours, and verifies persistence", async ({ page }) => {
        await page.goto("/");
        await loginAsAdmin(page);

        let savedPayload = null;

        await mockAdminDashboard(page);
        await mockAdminRestaurants(page);

        // Mock GET hours for the restaurant
        await page.route(`**/api/restaurants/${RESTAURANT_UUID}/hours`, async (route) => {
            const resp = savedPayload
                ? { currently_open: true, hours: savedPayload.hours }
                : defaultHoursResponse();
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(resp),
            });
        });

        // Mock PUT hours (owner endpoint — used by OwnerHoursPanel shared component)
        await page.route(`**/api/owner/restaurants/${RESTAURANT_UUID}/hours`, async (route) => {
            if (route.request().method() === "PUT") {
                savedPayload = JSON.parse(route.request().postData());
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({ message: "Hours saved successfully!" }),
                });
            } else {
                await route.continue();
            }
        });

        // Navigate to admin page
        await page.goto("/admin");
        await page.waitForTimeout(2000);

        // Click the Restaurants nav item (second item, index 1)
        const restaurantsNav = page.locator("text=Restaurants").first();
        await expect(restaurantsNav).toBeVisible({ timeout: 5000 });
        await restaurantsNav.click();
        await page.waitForTimeout(2000);

        // Verify restaurant table is loaded
        await expect(page.locator(`text=${RESTAURANT_NAME}`).first()).toBeVisible({ timeout: 5000 });

        // Click the Hours button on the restaurant row
        const hoursBtn = page.getByRole("button", { name: "Hours" });
        await expect(hoursBtn).toBeVisible({ timeout: 5000 });
        await hoursBtn.click();
        await page.waitForTimeout(1500);

        // Verify OwnerHoursPanel is showing all 7 days
        for (const day of DAY_NAMES) {
            await expect(page.locator(`text=${day}`).first()).toBeVisible();
        }

        // Verify 14 time inputs (open + close for each day)
        const timeInputs = page.locator("input[type='time']");
        await expect(timeInputs.first()).toBeVisible();
        const count = await timeInputs.count();
        expect(count).toBe(14);

        // Modify Monday open time to 10:00
        const mondayOpenInput = timeInputs.nth(2); // index 2 = Monday open
        await mondayOpenInput.fill("10:00");
        await page.waitForTimeout(500);

        // Click Save Hours
        await page.getByRole("button", { name: /Save Hours/ }).click();
        await page.waitForTimeout(1000);

        // Verify save was called
        expect(savedPayload).not.toBeNull();
        expect(savedPayload.hours).toHaveLength(7);

        // Verify snackbar confirmation
        await expect(page.locator("text=Hours saved successfully!")).toBeVisible({ timeout: 3000 });

        // Go back to restaurant list
        const backBtn = page.locator("[data-testid='ArrowBackIcon']").first().locator("..");
        await backBtn.click();
        await page.waitForTimeout(1500);

        // Re-open Hours panel to verify persistence
        const hoursBtn2 = page.getByRole("button", { name: "Hours" });
        await expect(hoursBtn2).toBeVisible({ timeout: 5000 });
        await hoursBtn2.click();
        await page.waitForTimeout(1500);

        // Verify all 7 days are still visible (hours persisted via mock)
        for (const day of DAY_NAMES) {
            await expect(page.locator(`text=${day}`).first()).toBeVisible();
        }

        // Verify the saved payload had Monday's modified time
        const mondayEntry = savedPayload.hours.find((h) => h.day_of_week === 1);
        expect(mondayEntry.open_time).toBe("10:00");
    });
});

test.describe("BUG-018-QA: Admin uploads and deletes menu item image", () => {
    test("admin uploads JPEG image for menu item — thumbnail appears in table", async ({ page }) => {
        await page.goto("/");
        await loginAsAdmin(page);

        let uploaded = false;

        await mockAdminDashboard(page);
        await mockAdminRestaurants(page);

        // Dynamic mock: after upload, items API returns item with image
        await page.route(`**/api/item/restaurant/${RESTAURANT_UUID}`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify([{
                    id: ITEM_ID,
                    item_name: ITEM_NAME,
                    price: 250,
                    item_type: "NON_VEG",
                    type: "NON_VEG",
                    image_url: uploaded ? "https://via.placeholder.com/100" : null,
                    thumbnail_url: uploaded ? "https://via.placeholder.com/40" : null,
                }]),
            });
        });

        // Mock image upload endpoint
        await page.route(`**/api/owner/menu-items/${ITEM_ID}/image`, async (route) => {
            if (route.request().method() === "POST") {
                uploaded = true;
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({
                        image_url: "https://via.placeholder.com/100",
                        thumbnail_url: "https://via.placeholder.com/40",
                    }),
                });
            } else {
                await route.continue();
            }
        });

        // Navigate to admin > Restaurants tab
        await page.goto("/admin");
        await page.waitForTimeout(2000);
        const restaurantsNav = page.locator("text=Restaurants").first();
        await expect(restaurantsNav).toBeVisible({ timeout: 5000 });
        await restaurantsNav.click();
        await page.waitForTimeout(2000);

        // Click on the restaurant row to open MenuItemsPanel
        await page.locator(`text=${RESTAURANT_NAME}`).first().click();
        await page.waitForTimeout(2000);

        // Click Edit button on the first item row
        const editBtn = page.locator("[title='Edit']").first();
        await expect(editBtn).toBeVisible({ timeout: 5000 });
        await editBtn.click();
        await page.waitForTimeout(500);

        // Verify the edit dialog opened
        await expect(page.locator("text=Edit Item")).toBeVisible({ timeout: 3000 });

        // Verify the "Item Image" section exists
        await expect(page.locator("text=Item Image")).toBeVisible({ timeout: 3000 });

        // Upload a JPEG file
        const fileInput = page.locator("input[type='file']");
        await fileInput.setInputFiles(path.join(FIXTURES_DIR, "test-image.jpg"));
        await page.waitForTimeout(3000);

        // Verify upload endpoint was called
        expect(uploaded).toBe(true);

        // Close the dialog
        await page.getByRole("button", { name: "Cancel" }).click();
        await page.waitForTimeout(500);

        // After upload + fetchItems, the table should now show the thumbnail
        const tableThumb = page.locator("table [class*=MuiAvatar-root] img").first();
        await expect(tableThumb).toBeVisible({ timeout: 5000 });
    });

    test("admin deletes menu item image — placeholder icon shown", async ({ page }) => {
        await page.goto("/");
        await loginAsAdmin(page);

        let imageDeleted = false;

        await mockAdminDashboard(page);
        await mockAdminRestaurants(page);

        // Dynamic mock: starts with image, after delete returns no image
        await page.route(`**/api/item/restaurant/${RESTAURANT_UUID}`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify([{
                    id: ITEM_ID,
                    item_name: ITEM_NAME,
                    price: 250,
                    item_type: "NON_VEG",
                    type: "NON_VEG",
                    image_url: imageDeleted ? null : "https://via.placeholder.com/100",
                    thumbnail_url: imageDeleted ? null : "https://via.placeholder.com/40",
                }]),
            });
        });

        // Mock DELETE image
        await page.route(`**/api/owner/menu-items/${ITEM_ID}/image`, async (route) => {
            if (route.request().method() === "DELETE") {
                imageDeleted = true;
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({ message: "Image deleted successfully." }),
                });
            } else {
                await route.continue();
            }
        });

        // Navigate to admin > Restaurants tab > restaurant > menu items
        await page.goto("/admin");
        await page.waitForTimeout(2000);
        const restaurantsNav = page.locator("text=Restaurants").first();
        await expect(restaurantsNav).toBeVisible({ timeout: 5000 });
        await restaurantsNav.click();
        await page.waitForTimeout(2000);

        await page.locator(`text=${RESTAURANT_NAME}`).first().click();
        await page.waitForTimeout(2000);

        // Click Edit button on the first item row
        const editBtn = page.locator("[title='Edit']").first();
        await expect(editBtn).toBeVisible({ timeout: 5000 });
        await editBtn.click();
        await page.waitForTimeout(500);

        // Verify the edit dialog shows the item image preview
        const previewImg = page.locator("[role='dialog'] img[alt='Item']");
        await expect(previewImg).toBeVisible({ timeout: 5000 });

        // Click the Remove button
        const removeBtn = page.getByRole("button", { name: /Remove/i });
        await expect(removeBtn).toBeVisible({ timeout: 3000 });
        await removeBtn.click();
        await page.waitForTimeout(2000);

        // Verify delete endpoint was called
        expect(imageDeleted).toBe(true);

        // Close the dialog
        await page.getByRole("button", { name: "Cancel" }).click();
        await page.waitForTimeout(500);

        // After delete + fetchItems, the table should now show the placeholder icon
        const placeholderIcon = page.locator("table [class*=MuiAvatar-root]").filter({
            has: page.locator("[data-testid='ImageIcon']"),
        }).first();
        await expect(placeholderIcon).toBeVisible({ timeout: 5000 });
    });
});
