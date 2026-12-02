import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

function groupCard(list, restaurant) {
    return list.getByRole('article').filter({ hasText: restaurant });
}

function availableGroups(page) {
    return page.getByRole('group').filter({
        has: page.getByRole('heading', { name: 'Available Groups' }),
    });
}

async function signUpAndLogIn(page) {
    const email = `e2e-${randomUUID()}@ucla.edu`;
    const password = 'BruinTest9!';
    await page.goto('/');
    await page.getByLabel('Name', { exact: true }).fill('Bruin Tester');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign Up', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Log In', exact: true })).toBeVisible();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Create a Group' })).toBeVisible();
}

async function createGroup(page, restaurant) {
    const date = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await page.getByRole('textbox', { name: 'Restaurant', exact: true }).fill(restaurant);
    await page.getByLabel('Pickup Location').fill('Sproul Hall');
    await page.getByLabel('Order Date').fill(date);
    await page.getByLabel('Order Time').fill('18:00');
    await page.getByRole('button', { name: 'Create Group', exact: true }).click();
    await expect(page.getByText('Group created!', { exact: true })).toBeVisible();
}

test('a student can create a delivery group and find it through server search', async ({ page }) => {
    await signUpAndLogIn(page);
    const restaurant = `Bruin Cafe ${randomUUID()}`;
    await createGroup(page, restaurant);

    // Reload so the group has to come from the server.
    await page.reload();
    const list = availableGroups(page);
    await expect(groupCard(list, restaurant)).toBeVisible();
    const search = list.getByRole('searchbox', { name: 'Search by restaurant or location' });
    await search.fill(`unmatched-${randomUUID()}`);
    await expect(list.getByText('No matching groups found.')).toBeVisible();
    await expect(groupCard(list, restaurant)).toHaveCount(0);

    await search.fill(restaurant);
    await expect(groupCard(list, restaurant)).toContainText('Sproul Hall');
});

test('an empty group disappears and a second student cannot join it from a stale list', async ({ page, browser, baseURL }) => {
    await signUpAndLogIn(page);
    const restaurant = `Westwood Pizza ${randomUUID()}`;
    await createGroup(page, restaurant);
    await expect(groupCard(availableGroups(page), restaurant)).toBeVisible();

    const otherPage = await browser.newPage({ baseURL });
    await signUpAndLogIn(otherPage);
    const staleGroup = groupCard(availableGroups(otherPage), restaurant);
    const joinButton = staleGroup.getByRole('button', { name: 'Join group' });
    await expect(joinButton).toBeEnabled();

    await page.getByRole('button', { name: 'Leave Group' }).click();
    await expect(page.getByRole('heading', { name: 'My Groups (0)', exact: true })).toBeVisible();
    await expect(groupCard(availableGroups(page), restaurant)).toHaveCount(0);

    await joinButton.click();
    await expect(otherPage.getByRole('alert')).toHaveText('This group is no longer available');

    await otherPage.reload();
    await otherPage.getByRole('searchbox', { name: 'Search by restaurant or location' }).fill(restaurant);
    await expect(otherPage.getByText('No matching groups found.')).toBeVisible();
    await otherPage.close();
});

test('a group member receives a chat message without refreshing', async ({ page, browser, baseURL }) => {
    await signUpAndLogIn(page);
    const restaurant = `Chat Cafe ${randomUUID()}`;
    await createGroup(page, restaurant);
    await page.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(page.getByText('No messages yet. Start the conversation!')).toBeVisible();

    const otherPage = await browser.newPage({ baseURL });
    await signUpAndLogIn(otherPage);
    await groupCard(availableGroups(otherPage), restaurant)
        .getByRole('button', { name: 'Join group' }).click();
    await otherPage.getByRole('button', { name: 'Chat', exact: true }).click();

    const message = 'Meet at Sproul Hall at six!';
    await otherPage.getByPlaceholder('Type a message...').fill(message);
    await otherPage.getByRole('button', { name: 'Send', exact: true }).click();

    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await otherPage.close();
});
