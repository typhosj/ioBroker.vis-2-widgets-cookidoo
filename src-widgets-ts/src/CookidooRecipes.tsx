import React, { useRef, useState } from 'react';
import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';
import type VisRxWidget from '@iobroker/types-vis-2/visRxWidget';

import { t } from './i18n';
import { Button, fieldStyle, Kitchen, Notice, scroller, useCommands, useKitchen } from './Kitchen';
import { type Collection, parseCollections, parseHits, parseRecipes, type Recipe } from './lib/data';
import { useMissing, useStates } from './lib/hooks';
import { RecipeDialog } from './RecipeDialog';
import { RecipeTile, tileGrid } from './RecipeTile';
import { SAMPLE_RECIPES } from './sample';
import { colorsOf, createInfo, instanceOf, checkbox, isOn } from './widgetInfo';

/** A tab of the recipe widget. */
export type Tab = 'search' | 'own' | 'collections';
const TABS: readonly Tab[] = ['search', 'own', 'collections'];

/** Props of a tab. */
interface TabProps {
    /** Opens the recipe dialog. */
    onOpen: (recipe: Recipe) => void;
}

function Tiles(props: TabProps & { recipes: readonly Recipe[] }): React.JSX.Element {
    return (
        <div style={tileGrid}>
            {props.recipes.map((recipe, index) => (
                <RecipeTile
                    key={`${recipe.id} ${index}`}
                    recipe={recipe}
                    onOpen={props.onOpen}
                />
            ))}
        </div>
    );
}

function SearchTab(props: TabProps): React.JSX.Element {
    const { look, canAct, editMode } = useKitchen();
    const { busy, error, run } = useCommands();
    const [query, setQuery] = useState('');
    const [hits, setHits] = useState<Recipe[] | null>(null);
    const latest = useRef(0);
    const search = async (event: React.SyntheticEvent): Promise<void> => {
        event.preventDefault();
        const text = query.trim();
        if (!text || !canAct) {
            return;
        }
        const turn = ++latest.current;
        const answer = await run('search.recipes', { query: text });
        // An older answer never replaces a newer one.
        if (answer.ok && turn === latest.current) {
            setHits(parseHits(answer.data.recipes));
        }
    };
    const shown = hits ?? (editMode ? SAMPLE_RECIPES : null);
    return (
        <>
            <form
                style={{ display: 'flex', gap: 8 }}
                onSubmit={event => void search(event)}
            >
                <input
                    type="search"
                    enterKeyHint="search"
                    value={query}
                    maxLength={100}
                    placeholder={t('searchFor')}
                    aria-label={t('searchFor')}
                    disabled={!canAct}
                    onChange={event => setQuery(event.target.value)}
                    // An on-screen keyboard sends Enter as a scripted event, which submits no form by itself.
                    onKeyDown={event => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                            void search(event);
                        }
                    }}
                    style={fieldStyle(look)}
                />
                <Button
                    primary
                    type="submit"
                    disabled={!canAct || !query.trim()}
                >
                    {t('search')}
                </Button>
            </form>
            {error ? <Notice error>{error}</Notice> : null}
            {busy ? <Notice>{t('loading')}</Notice> : null}
            <div style={scroller}>
                {shown?.length === 0 && !busy ? <Notice>{t('noHits')}</Notice> : null}
                <Tiles
                    recipes={shown ?? []}
                    onOpen={props.onOpen}
                />
            </div>
        </>
    );
}

function OwnTab(props: TabProps): React.JSX.Element {
    const { socket, instance, language, look, editMode } = useKitchen();
    const id = `${instance}.recipes.json`;
    const state = useStates(socket, [id])[id];
    const missing = useMissing(socket, id, state);
    const [filter, setFilter] = useState('');
    if (missing && !editMode) {
        return <Notice>{t('area_recipes')}</Notice>;
    }
    const all = parseRecipes(state?.val) ?? (editMode ? SAMPLE_RECIPES : null);
    const wanted = filter.trim().toLocaleLowerCase(language);
    const shown = (all ?? []).filter(recipe => recipe.title.toLocaleLowerCase(language).includes(wanted));
    return (
        <>
            <input
                type="search"
                value={filter}
                placeholder={t('filter')}
                aria-label={t('filter')}
                onChange={event => setFilter(event.target.value)}
                style={{ ...fieldStyle(look), flex: 'none' }}
            />
            <div style={scroller}>
                {state === undefined && !editMode ? <Notice>{t('loading')}</Notice> : null}
                {all && !shown.length ? <Notice>{t('noHits')}</Notice> : null}
                <Tiles
                    recipes={shown}
                    onOpen={props.onOpen}
                />
            </div>
        </>
    );
}

function CollectionsTab(props: TabProps): React.JSX.Element {
    const { socket, instance, look, editMode } = useKitchen();
    const customId = `${instance}.collections.custom`;
    const managedId = `${instance}.collections.managed`;
    const states = useStates(socket, [customId, managedId]);
    const missing = useMissing(socket, customId, states[customId]);
    const [chosen, setChosen] = useState('');
    if (missing && !editMode) {
        return <Notice>{t('area_collections')}</Notice>;
    }
    const sample: Collection[] = [
        { id: 'sample', title: t('tab_collections'), chapters: [{ title: '', recipes: SAMPLE_RECIPES }] },
    ];
    const custom = parseCollections(states[customId]?.val);
    const managed = parseCollections(states[managedId]?.val);
    const all = custom || managed ? [...(custom ?? []), ...(managed ?? [])] : editMode ? sample : [];
    const collection = all.find(entry => entry.id === chosen);
    if (collection) {
        return (
            <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Button
                        aria-label={t('back')}
                        style={{ padding: 0 }}
                        onClick={() => setChosen('')}
                    >
                        ←
                    </Button>
                    <strong style={{ overflowWrap: 'anywhere' }}>{collection.title}</strong>
                </div>
                <div style={scroller}>
                    {collection.chapters.map((chapter, index) => (
                        <section key={index}>
                            {chapter.title ? (
                                <h3 style={{ margin: '12px 0 8px', fontSize: 17 }}>{chapter.title}</h3>
                            ) : null}
                            <Tiles
                                recipes={chapter.recipes}
                                onOpen={props.onOpen}
                            />
                        </section>
                    ))}
                    {collection.chapters.every(chapter => !chapter.recipes.length) ? (
                        <Notice>{t('noHits')}</Notice>
                    ) : null}
                </div>
            </>
        );
    }
    const loading = states[customId] === undefined && !editMode;
    return (
        <div style={scroller}>
            {loading ? <Notice>{t('loading')}</Notice> : null}
            {!loading && !all.length ? <Notice>{t('noHits')}</Notice> : null}
            {all.map(entry => (
                <button
                    key={entry.id}
                    type="button"
                    onClick={() => setChosen(entry.id)}
                    style={{
                        display: 'flex',
                        width: '100%',
                        minHeight: 52,
                        alignItems: 'center',
                        gap: 12,
                        padding: '4px 8px',
                        border: 0,
                        borderBottom: `1px solid ${look.border}`,
                        background: 'transparent',
                        color: look.text,
                        font: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                    }}
                >
                    <span style={{ flex: 1, overflowWrap: 'anywhere' }}>{entry.title}</span>
                    <span style={{ color: look.muted }}>
                        {entry.chapters.reduce((sum, chapter) => sum + chapter.recipes.length, 0)}
                    </span>
                </button>
            ))}
        </div>
    );
}

const CONTENT = { search: SearchTab, own: OwnTab, collections: CollectionsTab };

/**
 * Search, own recipes and collections.
 *
 * @param props Settings
 * @param props.tabs The tabs that are switched on
 * @param props.hideAddToList Do not offer the shopping list in the recipe dialog
 * @returns The widget content
 */
export function Recipes(props: { tabs: readonly Tab[]; hideAddToList?: boolean }): React.JSX.Element {
    const { look, editMode } = useKitchen();
    const [tab, setTab] = useState<Tab>('search');
    const [open, setOpen] = useState<Recipe | null>(null);
    const current = props.tabs.includes(tab) ? tab : props.tabs[0];
    if (!current) {
        return <Notice>{t('noTabs')}</Notice>;
    }
    const Content = CONTENT[current];
    return (
        <>
            {props.tabs.length > 1 ? (
                <div
                    role="group"
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
                >
                    {props.tabs.map(name => (
                        <Button
                            key={name}
                            aria-pressed={name === current}
                            style={
                                name === current
                                    ? { border: `1px solid ${look.accent}`, color: look.accent }
                                    : undefined
                            }
                            onClick={() => setTab(name)}
                        >
                            {t(`tab_${name}`)}
                        </Button>
                    ))}
                </div>
            ) : null}
            <Content onOpen={recipe => !editMode && setOpen(recipe)} />
            {open ? (
                <RecipeDialog
                    recipe={open}
                    hideAddToList={props.hideAddToList}
                    onClose={() => setOpen(null)}
                />
            ) : null}
        </>
    );
}

const Base: typeof VisRxWidget<Record<string, unknown>> = window.visRxWidget;

/** Recipe search, own recipes and collections. */
export default class CookidooRecipes extends Base {
    /** Attributes and name of the widget in the vis-2 editor. */
    static getWidgetInfo(): RxWidgetInfo {
        return createInfo('tplVis2CookidooRecipes', [
            checkbox('tabSearch', true),
            checkbox('tabOwn', true),
            checkbox('tabCollections', true),
            checkbox('hideAddToList', false),
        ]);
    }

    /** Instance access to the static widget info, which vis-2 calls. */
    getWidgetInfo(): RxWidgetInfo {
        return CookidooRecipes.getWidgetInfo();
    }

    /**
     * Renders the widget.
     *
     * @param props Render props of vis-2
     */
    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element {
        super.renderWidgetBody(props);
        const data = this.state.rxData;
        return (
            <Kitchen
                socket={this.props.context.socket}
                instance={instanceOf(data.instance)}
                language={Base.getLanguage()}
                theme={this.props.context.theme}
                colors={colorsOf(data)}
                editMode={!!this.props.editMode}
            >
                <Recipes
                    tabs={TABS.filter(tab => isOn(data[`tab${tab[0].toUpperCase()}${tab.slice(1)}`], true))}
                    hideAddToList={isOn(data.hideAddToList, false)}
                />
            </Kitchen>
        );
    }
}
