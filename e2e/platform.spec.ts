import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/login",
  "/signup",
  "/dashboard",
  "/events",
  "/events/new",
  "/events/evt_future",
  "/events/evt_future/landing",
  "/events/evt_future/form",
  "/events/evt_future/tickets",
  "/events/evt_future/participants",
  "/events/evt_future/settings",
  "/participants",
  "/analytics",
  "/settings",
  "/help",
  "/admin",
  "/e/futureforward-2027",
  "/design-atlas",
];

for (const route of routes) {
  test(`renders ${route}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page.locator("body")).toBeVisible();
    // First *visible* h1: auth pages render a desktop-only brand panel h1
    // that is hidden on mobile viewports.
    await expect(page.locator("h1:visible").first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("creates an event through the wizard", async ({ page }) => {
  await page.goto("/events/new");
  await page.getByLabel("Event name").fill("Community Design Night");
  await page
    .getByLabel("Description")
    .fill("An evening of thoughtful conversation and collaborative design.");
  // Accessible name includes the required asterisk rendered by Field.
  await page.getByLabel("Date*").fill("2027-05-20");
  await page.getByLabel("Venue / location").fill("The Studio, Oakland");
  await expect(async () => {
    if ((await page.getByText("Give it a face").count()) === 0) {
      await page.getByRole("button", { name: "Continue" }).click({ timeout: 3_000 });
    }
    await expect(page.getByText("Give it a face")).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page).toHaveURL(/\/events\/evt_/);
  await expect(
    page.getByRole("heading", { name: "Community Design Night" }).first(),
  ).toBeVisible();
});

test("registers for a public event", async ({ page }) => {
  await page.goto("/e/futureforward-2027");
  // Clicks can land before hydration attaches handlers in dev; retry the
  // click until the dialog actually opens.
  await expect(async () => {
    if ((await page.getByRole("dialog").count()) === 0) {
      await page
        .getByRole("button", { name: /Save your seat/i })
        .first()
        .click({ timeout: 3_000 });
    }
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  await page.getByLabel("Full name").fill("Test Participant");
  await page.getByLabel("Email address").fill("test@example.com");
  await page.getByLabel("Phone number").fill("+1 415 555 0199");
  await page.getByLabel(/What best describes you/).selectOption("Designer");
  await page.getByLabel(/I agree to the event terms/).check();
  await page.getByRole("button", { name: /Complete registration/i }).click();
  await expect(page).toHaveURL(/\/confirmation\//);
  await expect(page.getByText("Registration confirmed")).toBeVisible();
});

test("design atlas filters and opens a specification", async ({ page }) => {
  await page.goto("/design-atlas");
  await page.getByPlaceholder(/Search screens/).fill("Landing builder");
  // Card preview (h4) and card title (h3) share the name; take the first.
  const heading = page
    .getByRole("heading", { name: "Landing builder", exact: true })
    .first();
  await expect(heading).toBeVisible();
  await expect(async () => {
    if ((await page.getByText("State coverage").count()) === 0) {
      await heading.click({ timeout: 3_000 });
    }
    await expect(page.getByText("State coverage")).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
});
