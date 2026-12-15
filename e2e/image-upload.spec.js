const { test, expect } = require("@playwright/test");
const path = require("path");

const OWNER_TOKEN = "owner-test-token";
const OWNER_NAME = "TestOwner";
const RESTAURANT_UUID = "rest-uuid-img-001";
const RESTAURANT_NAME = "Image Test Restaurant";
const ITEM_ID = "item-img-001";
const ITEM_NAME = "Test Burger";

const FIXTURES_DIR = path.join(__dirname, "fixtures");

/** Set session storage to simulate an authenticated restaurant owner. */
async function loginAsOwner(page) {
    await page.evaluate(({ token, name }) => {
        sessionStorage.setItem("access-token", token);
        sessionStorage.setItem("first-name", name);
        sessionStorage.setItem("role", "RESTAURANT_OWNER");
    }, { token: OWNER_TOKEN, name: OWNER_NAME });
}

/** Mock the Owner My Restaurants endpoint (/api/restaurant/mine). */
async function mockOwnerRestaurants(page) {
    await page.route("**/api/restaurant/mine", async (route) => {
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
                    customer_rating: 4.0,
                    number_of_customers_rated: 8,
                }],
            }),
        });
    });
}

/** Mock restaurant menu items. */
async function mockMenuItems(page, hasImage = false) {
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
                image_url: hasImage ? "/api/images/test-image.jpg" : null,
                thumbnail_url: hasImage ? "/api/images/test-thumb.jpg" : null,
            }]),
        });
    });
}

/** Navigate to the owner menu panel and open the edit dialog for the first item. */
async function navigateToMenuAndEditItem(page) {
    await page.goto("/my-restaurant");
    await page.waitForTimeout(2000);

    // Click Menu button on restaurant card
    const menuBtn = page.getByRole("button", { name: "Menu" });
    await expect(menuBtn).toBeVisible({ timeout: 5000 });
    await menuBtn.click();
    await page.waitForTimeout(1500);

    // Click Edit button on the first item row
    const editBtn = page.locator("[title='Edit']").first();
    await expect(editBtn).toBeVisible({ timeout: 5000 });
    await editBtn.click();
    await page.waitForTimeout(500);

    // Verify the edit dialog opened
    await expect(page.locator("text=Edit Item")).toBeVisible({ timeout: 3000 });
}

test.describe("Item Image Upload — Owner (f04-QA)", () => {
    test("owner uploads JPEG image — image appears in form preview", async ({ page }) => {
        await page.goto("/");
        await loginAsOwner(page);
        await mockOwnerRestaurants(page);

        let uploaded = false;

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

        await navigateToMenuAndEditItem(page);

        // The dialog should show the "Item Image" section with upload area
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

    test("upload rejected for file > 5 MB with clear error message", async ({ page }) => {
        await page.goto("/");
        await loginAsOwner(page);
        await mockOwnerRestaurants(page);
        await mockMenuItems(page, false);

        await navigateToMenuAndEditItem(page);

        // Upload oversized file
        const fileInput = page.locator("input[type='file']");
        await fileInput.setInputFiles(path.join(FIXTURES_DIR, "oversized-image.jpg"));
        await page.waitForTimeout(1000);

        // Verify error message about file size
        await expect(page.locator("text=/less than 5 MB|file size/i").first()).toBeVisible({ timeout: 3000 });
    });

    test("upload rejected for non-image file with clear error", async ({ page }) => {
        await page.goto("/");
        await loginAsOwner(page);
        await mockOwnerRestaurants(page);
        await mockMenuItems(page, false);

        await navigateToMenuAndEditItem(page);

        // Upload a .txt file — need to remove accept attribute first so Playwright can set it
        const fileInput = page.locator("input[type='file']");

        // Remove the accept attribute to allow setting a .txt file
        await page.evaluate(() => {
            const input = document.querySelector("input[type='file']");
            if (input) input.removeAttribute("accept");
        });

        await fileInput.setInputFiles(path.join(FIXTURES_DIR, "not-an-image.txt"));
        await page.waitForTimeout(1000);

        // Verify error message about file type
        await expect(page.locator("text=/JPEG, PNG.*WebP|only.*image/i").first()).toBeVisible({ timeout: 3000 });
    });

    test("owner deletes image — placeholder shown after deletion", async ({ page }) => {
        await page.goto("/");
        await loginAsOwner(page);
        await mockOwnerRestaurants(page);

        let imageDeleted = false;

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

        await navigateToMenuAndEditItem(page);

        // Verify the item image preview is shown in the dialog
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

test.describe("Item Image — Customer Display (f04-QA)", () => {
    test("customer sees thumbnail for item with image on detail page", async ({ page }) => {
        const restaurantId = "rest-cust-img-1";

        await page.route(`**/api/restaurant/${restaurantId}`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    id: restaurantId,
                    restaurant_name: "Thumbnail Test Restaurant",
                    photo_URL: "https://via.placeholder.com/300",
                    customer_rating: 4.0,
                    number_customers_rated: 10,
                    average_price: 400,
                    address: { locality: "Test Area" },
                    categories: [{
                        category_name: "Burgers",
                        item_list: [
                            {
                                id: "item-with-img",
                                item_name: "Photo Burger",
                                price: 250,
                                item_type: "NON_VEG",
                                thumbnail_url: "https://via.placeholder.com/80",
                            },
                        ],
                    }],
                }),
            });
        });

        await page.route(`**/api/item/restaurant/${restaurantId}**`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify([
                    {
                        id: "item-with-img",
                        item_name: "Photo Burger",
                        price: 250,
                        item_type: "NON_VEG",
                        thumbnail_url: "https://via.placeholder.com/80",
                    },
                ]),
            });
        });

        await page.route(`**/api/restaurants/${restaurantId}/hours`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ currently_open: true, hours: [] }),
            });
        });

        await page.goto(`/restaurant/${restaurantId}`);
        await page.waitForTimeout(2000);

        // Verify item thumbnail Avatar is rendered with an img tag (not placeholder icon)
        const thumbnailAvatar = page.locator("[class*=MuiAvatar-root] img[alt='Photo Burger']");
        await expect(thumbnailAvatar.first()).toBeVisible({ timeout: 5000 });
    });

    test("customer sees placeholder icon for item without image on detail page", async ({ page }) => {
        const restaurantId = "rest-cust-noimg-1";

        await page.route(`**/api/restaurant/${restaurantId}`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    id: restaurantId,
                    restaurant_name: "No Image Test Restaurant",
                    photo_URL: "https://via.placeholder.com/300",
                    customer_rating: 4.0,
                    number_customers_rated: 10,
                    average_price: 400,
                    address: { locality: "Test Area" },
                    categories: [{
                        category_name: "Salads",
                        item_list: [
                            {
                                id: "item-no-img",
                                item_name: "Plain Salad",
                                price: 150,
                                item_type: "VEG",
                                thumbnail_url: null,
                            },
                        ],
                    }],
                }),
            });
        });

        await page.route(`**/api/item/restaurant/${restaurantId}**`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify([
                    {
                        id: "item-no-img",
                        item_name: "Plain Salad",
                        price: 150,
                        item_type: "VEG",
                        thumbnail_url: null,
                    },
                ]),
            });
        });

        await page.route(`**/api/restaurants/${restaurantId}/hours`, async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ currently_open: true, hours: [] }),
            });
        });

        await page.goto(`/restaurant/${restaurantId}`);
        await page.waitForTimeout(2000);

        // Verify placeholder Avatar is shown (MuiAvatar without img, containing RestaurantMenuIcon)
        const placeholderAvatar = page.locator("[class*=MuiAvatar-root]").filter({
            has: page.locator("[data-testid='RestaurantMenuIcon']"),
        });
        await expect(placeholderAvatar.first()).toBeVisible({ timeout: 5000 });
    });
});

test.describe("Item Image — Owner Menu Table Thumbnail (f04-QA)", () => {
    test("menu table shows thumbnail for item with image", async ({ page }) => {
        await page.goto("/");
        await loginAsOwner(page);
        await mockOwnerRestaurants(page);

        // Mock items with an image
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
                    image_url: "https://via.placeholder.com/100",
                    thumbnail_url: "https://via.placeholder.com/40",
                }]),
            });
        });

        await page.goto("/my-restaurant");
        await page.waitForTimeout(2000);

        // Click Menu button
        const menuBtn = page.getByRole("button", { name: "Menu" });
        await expect(menuBtn).toBeVisible({ timeout: 5000 });
        await menuBtn.click();
        await page.waitForTimeout(1500);

        // Verify thumbnail Avatar with img is shown in the table
        const tableThumb = page.locator("table [class*=MuiAvatar-root] img").first();
        await expect(tableThumb).toBeVisible({ timeout: 5000 });
    });

    test("menu table shows placeholder icon for item without image", async ({ page }) => {
        await page.goto("/");
        await loginAsOwner(page);
        await mockOwnerRestaurants(page);

        // Mock items without image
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
                    image_url: null,
                    thumbnail_url: null,
                }]),
            });
        });

        await page.goto("/my-restaurant");
        await page.waitForTimeout(2000);

        // Click Menu button
        const menuBtn = page.getByRole("button", { name: "Menu" });
        await expect(menuBtn).toBeVisible({ timeout: 5000 });
        await menuBtn.click();
        await page.waitForTimeout(1500);

        // Verify placeholder icon (ImageIcon) is shown in Avatar
        const placeholderIcon = page.locator("table [class*=MuiAvatar-root]").filter({
            has: page.locator("[data-testid='ImageIcon']"),
        }).first();
        await expect(placeholderIcon).toBeVisible({ timeout: 5000 });
    });
});
