import React from 'react';
import { describe, expect, it } from 'vitest';

import { Recipes, type Tab } from './CookidooRecipes';
import { hueOf } from './RecipePicture';
import { type FakeSocket, fakeSocket } from './test/fakeSocket';
import { button, mount, settle, type } from './test/mount';

const ALL: Tab[] = ['search', 'own', 'collections'];
const hit = (id: string, title: string, image: string | null = null): object => ({ id, title, image });
const OWN = JSON.stringify([
    hit('r1', 'Apple pie', 'https://x/1'),
    hit('r2', 'Bread', 'https://x/2'),
    hit('r3', 'Cake'),
]);
const tiles = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-replacement], img')].map(
        picture => picture.closest('button')?.textContent ?? '',
    );
const titles = (container: HTMLElement): string[] => [...new Set(tiles(container))];
const submit = (container: HTMLElement): Promise<void> =>
    settle(() => {
        container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
const openFirst = async (socket: FakeSocket): Promise<HTMLElement> => {
    const container = await mount(socket, <Recipes tabs={['own']} />);
    await settle(() => container.querySelector<HTMLElement>('button')?.click());
    return document.querySelector<HTMLElement>('[role="dialog"]')!;
};

describe('Recipes', () => {
    it('searches on submit only and shows hits or that there are none', async () => {
        const socket = fakeSocket();
        socket.answer = () => ({ ok: true, recipes: [hit('r1', 'Soup'), null] });
        const container = await mount(socket, <Recipes tabs={ALL} />);
        await type(container.querySelector('input'), ' soup ');
        expect(socket.sent).toEqual([]);
        await submit(container);
        expect(socket.sent[0]).toMatchObject({ command: 'search.recipes', data: { query: 'soup' } });
        expect(titles(container)).toEqual(['Soup']);
        socket.answer = () => ({ ok: true, recipes: [] });
        await submit(container);
        expect(container.textContent).toContain('vis_2_widgets_cookidoo_noHits');
    });

    it('searches once on Enter, also from an on-screen keyboard', async () => {
        const socket = fakeSocket();
        const container = await mount(socket, <Recipes tabs={['search']} />);
        const input = container.querySelector('input');
        const press = (init: KeyboardEventInit): KeyboardEvent =>
            new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
        const enter = press({ key: 'Enter' });
        await settle(() => input?.dispatchEvent(enter));
        expect(socket.sent).toEqual([]);
        await type(input, 'soup');
        await settle(() => input?.dispatchEvent(press({ key: 'p' })));
        await settle(() => input?.dispatchEvent(press({ key: 'Enter', isComposing: true })));
        expect(socket.sent).toEqual([]);
        const second = press({ key: 'Enter' });
        await settle(() => input?.dispatchEvent(second));
        expect(socket.sent).toHaveLength(1);
        // Otherwise the browser submits the form as well after a real key.
        expect(second.defaultPrevented).toBe(true);
    });

    it('ignores the answer of an older search', async () => {
        const socket = fakeSocket();
        const answers: Array<(value: unknown) => void> = [];
        socket.answer = () => new Promise(resolve => answers.push(resolve));
        const container = await mount(socket, <Recipes tabs={['search']} />);
        await type(container.querySelector('input'), 'a');
        await submit(container);
        await type(container.querySelector('input'), 'b');
        await submit(container);
        await settle(() => answers[1]({ ok: true, recipes: [hit('r2', 'New')] }));
        await settle(() => answers[0]({ ok: true, recipes: [hit('r1', 'Old')] }));
        expect(titles(container)).toEqual(['New']);
    });

    it('filters own recipes and hides the tab bar with one tab', async () => {
        const container = await mount(fakeSocket({ 'recipes.json': OWN }), <Recipes tabs={['own']} />);
        expect(container.querySelector('[role="group"]')).toBeNull();
        expect(titles(container)).toEqual(['Apple pie', 'Bread', 'Cake']);
        await type(container.querySelector('input'), 'BRE');
        expect(titles(container)).toEqual(['Bread']);
    });

    it('opens a collection with its chapters and goes back', async () => {
        const chapters = [{ title: 'Sweet', recipes: [hit('r3', 'Cake')] }];
        const socket = fakeSocket({
            'collections.custom': JSON.stringify([{ id: 'a', title: 'Mine', chapters }]),
            'collections.managed': JSON.stringify([{ id: 'b', title: 'Theirs', chapters: [] }]),
        });
        const container = await mount(socket, <Recipes tabs={ALL} />);
        await settle(() => button('tab_collections').click());
        await settle(() => button('Mine1').click());
        expect(container.querySelector('h3')?.textContent).toBe('Sweet');
        expect(titles(container)).toEqual(['Cake']);
        await settle(() => button('back').click());
        expect(button('Theirs0')).toBeTruthy();
    });

    it('names what is switched off', async () => {
        expect((await mount(fakeSocket(), <Recipes tabs={[]} />)).textContent).toContain('noTabs');
        expect((await mount(fakeSocket(), <Recipes tabs={['own']} />)).textContent).toContain('area_recipes');
        const collections = await mount(fakeSocket(), <Recipes tabs={['collections']} />);
        expect(collections.textContent).toContain('area_collections');
    });
});

describe('RecipePicture', () => {
    it('replaces only the picture that fails and tries it again after a reconnect', async () => {
        const socket = fakeSocket({ 'recipes.json': OWN });
        const container = await mount(socket, <Recipes tabs={['own']} />);
        const [first, second] = container.querySelectorAll('img');
        await settle(() => {
            first.dispatchEvent(new Event('load'));
            second.dispatchEvent(new Event('error'));
        });
        expect(container.querySelectorAll('img')).toHaveLength(1);
        // Bread failed, Cake has no picture.
        expect(container.querySelectorAll('[data-replacement]')).toHaveLength(2);
        await settle(() => socket.disconnect());
        await settle(() => socket.reconnect());
        expect(container.querySelectorAll('img')).toHaveLength(2);
        expect(first.isConnected).toBe(true);
    });

    it('shows a drawing for every recipe when no picture loads', async () => {
        const container = await mount(fakeSocket({ 'recipes.json': OWN }), <Recipes tabs={['own']} />);
        await settle(() => container.querySelectorAll('img').forEach(img => img.dispatchEvent(new Event('error'))));
        expect(container.querySelectorAll('img')).toHaveLength(0);
        expect(container.querySelectorAll('[data-replacement]')).toHaveLength(3);
        expect(hueOf('r1')).toBe(hueOf('r1'));
        // Neighbours in a list often have IDs that differ in the last digit only.
        expect(Math.abs(hueOf('r1') - hueOf('r2'))).toBeGreaterThan(60);
    });
});

describe('RecipeDialog', () => {
    const details = {
        ok: true,
        recipe: {
            ...hit('r1', 'Apple pie'),
            url: 'https://cookidoo.de/r1',
            totalTime: 3600,
            servings: 4,
            ingredients: [
                {
                    title: '',
                    items: [
                        { name: 'Apples', quantity: 2, quantityTo: 3, optional: false, alternative: { name: 'Pears' } },
                        { name: 'Nuts', optional: true },
                    ],
                },
            ],
        },
    };

    it('shows the ingredients and a safe link', async () => {
        const socket = fakeSocket({ 'recipes.json': OWN });
        socket.answer = () => details;
        const dialog = await openFirst(socket);
        expect(socket.sent).toEqual([{ instance: 'cookidoo.0', command: 'recipes.details', data: { recipe: 'r1' } }]);
        expect([...dialog.querySelectorAll('li')].map(line => line.textContent)).toEqual([
            '2–3 Apples vis_2_widgets_cookidoo_or:Pears',
            'Nuts (vis_2_widgets_cookidoo_optional)',
        ]);
        expect(dialog.querySelector('a')?.rel).toContain('noopener');
        expect(dialog.querySelector('a')?.href).toBe('https://cookidoo.de/r1');
    });

    it('keeps title and actions without details, and loads them after a reconnect', async () => {
        const socket = fakeSocket({ 'recipes.json': OWN });
        socket.answer = () => ({ ok: false, error: 'unknown command' });
        const dialog = await openFirst(socket);
        expect(dialog.textContent).toContain('Apple pie');
        expect(dialog.textContent).toContain('noDetails');
        expect(dialog.querySelector('a')).toBeNull();
        expect(button('addToList').disabled).toBe(false);
        socket.answer = () => details;
        await settle(() => socket.disconnect());
        expect(button('addToList').disabled).toBe(true);
        await settle(() => socket.reconnect());
        expect(dialog.querySelectorAll('li')).toHaveLength(2);
        expect(dialog.textContent).not.toContain('noDetails');
    });

    it('plans for a day and puts the ingredients on the list', async () => {
        const socket = fakeSocket({ 'recipes.json': OWN });
        const dialog = await openFirst(socket);
        await settle(() => button('addToList').click());
        expect(socket.sent.at(-1)).toMatchObject({ command: 'shoppingList.addRecipe', data: { recipe: 'r1' } });
        expect(dialog.textContent).toContain('addedToList');
        await settle(() => button('plan').click());
        await settle(() => button('today').click());
        const sent = socket.sent.at(-1);
        expect(sent?.command).toBe('calendar.addRecipe');
        expect((sent?.data as { date: string }).date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(dialog.textContent).toContain('planned:');
        await settle(() => button('plan').click());
        await type(dialog.querySelector('input'), '2001-01-01');
        expect(button('planDay').disabled).toBe(true);
    });

    it('leaves out the shopping list when the setting hides it', async () => {
        const socket = fakeSocket({ 'recipes.json': OWN });
        const container = await mount(
            socket,
            <Recipes
                tabs={['own']}
                hideAddToList
            />,
        );
        await settle(() => container.querySelector<HTMLElement>('button')?.click());
        expect(() => button('addToList')).toThrow('0 buttons');
        expect(button('plan').disabled).toBe(false);
    });

    it('closes on Escape and gives the focus back', async () => {
        const socket = fakeSocket({ 'recipes.json': OWN });
        const container = await mount(socket, <Recipes tabs={['own']} />);
        const tile = container.querySelector<HTMLElement>('button')!;
        tile.focus();
        await settle(() => tile.click());
        expect(document.activeElement?.getAttribute('role')).toBe('dialog');
        await settle(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(tile);
    });
});
