import { describe, expect, it } from 'vitest';

import CookidooCooking from './CookidooCooking';
import CookidooRecipes from './CookidooRecipes';
import CookidooShoppingList from './CookidooShoppingList';
import CookidooWeekPlan from './CookidooWeekPlan';
import { lookOf } from './Kitchen';
import translations from './translations';
import { instanceOf, isOn } from './widgetInfo';

const LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ru', 'uk', 'zh-cn'];
const PREFIX = 'vis_2_widgets_cookidoo_';
const dictionaries = translations as Record<string, Record<string, string>>;
const english = dictionaries.en;
const placeholders = (text: string): number => text.split('%s').length - 1;
const WIDGETS = [CookidooShoppingList, CookidooWeekPlan, CookidooRecipes, CookidooCooking];

describe('widget info', () => {
    it.each(WIDGETS)('%o has an icon and texts for everything the editor shows', widget => {
        const info = widget.getWidgetInfo();
        expect(info.visPrev).toMatch(/^<svg [^>]*viewBox="0 0 24 24"[^>]*><path d="[Mm][^"]+"/);
        const fields = info.visAttrs.flatMap(group => group.fields ?? []) as { label?: string; tooltip?: string }[];
        const keys = [info.visSetLabel, info.visWidgetLabel, info.visHelp];
        for (const key of [...keys, ...fields.flatMap(field => [field.label, field.tooltip].filter(Boolean))]) {
            expect(english[key as string], String(key)).toBeTruthy();
        }
        expect(fields[0]).toMatchObject({ name: 'instance', type: 'instance', adapter: 'cookidoo' });
    });

    it('gives each widget its own ID and icon', () => {
        expect(new Set(WIDGETS.map(widget => widget.getWidgetInfo().id)).size).toBe(4);
        expect(new Set(WIDGETS.map(widget => widget.getWidgetInfo().visPrev)).size).toBe(4);
    });

    it('reads attributes, also unusable ones', () => {
        expect([true, 'true', false, 'false', undefined, 5].map(value => isOn(value, true))).toEqual([
            true,
            true,
            false,
            false,
            true,
            true,
        ]);
        expect(instanceOf('cookidoo.2')).toBe('cookidoo.2');
        for (const bad of [undefined, 1, '', 'cookidoo', 'admin.0', 'cookidoo.0.x']) {
            expect(instanceOf(bad)).toBe('cookidoo.0');
        }
    });

    it('takes the colours of the theme and falls back for each', () => {
        const palette = { mode: 'dark', background: { paper: '#123' }, primary: { main: 5 } };
        expect(lookOf({ palette })).toMatchObject({ dark: true, paper: '#123', accent: '#4c8c5c', text: '#ffffff' });
        expect(lookOf(undefined)).toMatchObject({ dark: false, paper: '#ffffff' });
    });
});

describe('translations', () => {
    it('has every key in every language, with the same placeholders', () => {
        // vis-2 reads { en, de, ... } per language only when en, de and ru exist.
        expect(Object.keys(translations).sort()).toEqual(LANGUAGES);
        for (const language of LANGUAGES) {
            const dictionary = dictionaries[language];
            expect(Object.keys(dictionary).sort(), language).toEqual(Object.keys(english).sort());
            for (const [key, text] of Object.entries(dictionary)) {
                expect(key.startsWith(PREFIX)).toBe(true);
                expect(text.trim(), `${language} ${key}`).not.toBe('');
                expect(placeholders(text), `${language} ${key}`).toBe(placeholders(english[key]));
            }
        }
    });

    it('leaves no text in English by accident', () => {
        for (const language of LANGUAGES.filter(entry => entry !== 'en')) {
            const same = Object.keys(english).filter(key => dictionaries[language][key] === english[key]);
            expect(same, language).toEqual([`${PREFIX}set`]);
        }
    });
});
