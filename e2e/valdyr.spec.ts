import { expect, test, type Browser, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectCleanAxe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const summary = results.violations.map((violation) => `${violation.id}(${violation.nodes.length})`).join(", ");
  expect(summary, `violations axe sur ${label}`).toBe("");
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `debordement horizontal sur ${label}`).toBeLessThanOrEqual(1);
}

async function mobileContext(browser: Browser, width: number, height: number) {
  return browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
}

async function smallControls(page: Page) {
  return page.evaluate(() => {
    return Array.from(document.querySelectorAll('button, input, select, [role="button"], a[href]'))
      .filter((node) => {
        if (node.closest("[inert]")) return false;
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        if (rect.width < 1 || rect.height < 1) return false;
        if (style.display === "none" || style.visibility === "hidden") return false;
        const check = (node as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true });
        if (check === false) return false;
        return Math.round(rect.width) < 44 || Math.round(rect.height) < 44;
      })
      .map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          label: (node.getAttribute("aria-label") || node.textContent || "").replace(/\s+/g, " ").trim().slice(0, 32),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        };
      });
  });
}

async function enterSanctuary(page: Page) {
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Entrer dans le Sanctuaire/ }).click({ force: true });
  await expect(page.getByRole("button", { name: /Entrer dans le Sanctuaire/ })).toHaveCount(0);
  await page.waitForTimeout(1800);
}

test("overlay, sanctuaire et credits accessibles sur trois formats", async ({ browser }) => {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ] as const) {
    const context = await mobileContext(browser, width, height);
    const page = await context.newPage();
    await page.goto("./", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main")).toHaveCount(1);
    await expectCleanAxe(page, `overlay ${width}x${height}`);
    await expectNoHorizontalOverflow(page, `overlay ${width}x${height}`);
    expect(await smallControls(page), `petites commandes overlay ${width}x${height}`).toEqual([]);

    await enterSanctuary(page);
    await expectCleanAxe(page, `sanctuaire ${width}x${height}`);
    await expectNoHorizontalOverflow(page, `sanctuaire ${width}x${height}`);
    expect(await smallControls(page), `petites commandes sanctuaire ${width}x${height}`).toEqual([]);
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Espace");
    expect(text).not.toContain("Vol libre");
    expect(text).not.toContain("Souris :");
    await context.close();
  }

  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await desktop.newPage();
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("main")).toHaveCount(1);
  await expectCleanAxe(page, "overlay 1440x900");
  expect(await smallControls(page), "petites commandes overlay 1440x900").toEqual([]);
  await enterSanctuary(page);
  await expectCleanAxe(page, "sanctuaire 1440x900");
  await expectNoHorizontalOverflow(page, "sanctuaire 1440x900");
  expect(await smallControls(page), "petites commandes sanctuaire 1440x900").toEqual([]);
  const sliders = page.locator('input[type="range"]');
  await expect(sliders).toHaveCount(3);
  for (let index = 0; index < 3; index++) {
    const box = await sliders.nth(index).boundingBox();
    expect(box, `curseur ${index}`).not.toBeNull();
    expect((box as { height: number }).height).toBeGreaterThanOrEqual(44);
  }
  const desktopText = await page.evaluate(() => document.body.innerText);
  expect(desktopText).toContain("Espace");
  expect(desktopText).toContain("Vol libre");

  await page.getByRole("button", { name: "Crédits" }).click({ force: true });
  const credits = page.getByRole("dialog", { name: "Crédits" });
  await expect(credits).toBeVisible();
  await expectCleanAxe(page, "credits");
  const close = credits.getByRole("button", { name: "Fermer" });
  const closeBox = await close.boundingBox();
  expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  await close.click();
  await expect(credits).toHaveCount(0);
  await desktop.close();
});

test("mode immersif : interface inerte et retour", async ({ browser }) => {
  const context = await mobileContext(browser, 390, 844);
  const page = await context.newPage();
  await enterSanctuary(page);
  await page.getByRole("button", { name: /Mode immersif/ }).click({ force: true });
  await page.waitForTimeout(700);
  await expect(page.locator("[inert]")).not.toHaveCount(0);
  await expectCleanAxe(page, "mode immersif");
  expect(await smallControls(page), "petites commandes immersif").toEqual([]);
  for (let index = 0; index < 4; index++) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
    expect(focused).not.toBe("Titan cornu");
    expect(focused).not.toBe("Souffle de Braise");
  }
  await page.getByRole("button", { name: /Afficher l'interface/ }).click({ force: true });
  await page.waitForTimeout(700);
  await expect(page.locator("[inert]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Titan cornu" })).toBeVisible();
  await context.close();
});

test("variantes, souffle maintenu et rugir sans erreur", async ({ browser }) => {
  const context = await mobileContext(browser, 390, 844);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  await enterSanctuary(page);
  await page.getByRole("button", { name: "Wyverne brasier" }).click({ force: true });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wyverne brasier");
  const breath = page.getByRole("button", { name: /Souffle de Braise/ });
  const box = await breath.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await expect(page.getByRole("button", { name: /Souffle actif/ })).toBeVisible();
  await page.mouse.up();
  await expect(page.getByRole("button", { name: /Souffle de Braise/ })).toBeVisible();
  await page.getByRole("button", { name: "Rugir" }).click({ force: true });
  await expectCleanAxe(page, "variante et souffle");
  expect(errors).toEqual([]);
  await context.close();
});
