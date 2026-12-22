import React from 'react';

import { useKitchen } from './Kitchen';
import type { Recipe } from './lib/data';
import { duration } from './lib/format';
import { RecipePicture } from './RecipePicture';

/** Style of a grid of tiles: one column below 480 px, more when there is room. */
export const tileGrid: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))',
    gap: 12,
    alignContent: 'start',
};

/**
 * A recipe with picture, title, time and rating.
 *
 * @param props Recipe and handler
 * @param props.recipe The recipe
 * @param props.onOpen Called on a tap
 * @returns The tile
 */
export function RecipeTile(props: { recipe: Recipe; onOpen: (recipe: Recipe) => void }): React.JSX.Element {
    const { look, language } = useKitchen();
    const { recipe } = props;
    const rating =
        recipe.rating === null
            ? ''
            : `★ ${recipe.rating.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
    const facts = [duration(recipe.totalTime), rating].filter(Boolean).join(' · ');
    return (
        <button
            type="button"
            onClick={() => props.onOpen(recipe)}
            style={{
                // A button centres its content when the grid stretches it; a column starts at the top.
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
                width: '100%',
                padding: 0,
                overflow: 'hidden',
                border: `1px solid ${look.border}`,
                borderRadius: 12,
                background: 'transparent',
                color: look.text,
                font: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
            }}
        >
            <RecipePicture
                id={recipe.id}
                image={recipe.image}
            />
            <div style={{ padding: '8px 12px 12px' }}>
                <div
                    lang={language}
                    style={{ fontWeight: 600, overflowWrap: 'anywhere', hyphens: 'auto' }}
                >
                    {recipe.title}
                </div>
                {facts ? <div style={{ marginTop: 4, fontSize: 14, color: look.muted }}>{facts}</div> : null}
            </div>
        </button>
    );
}
