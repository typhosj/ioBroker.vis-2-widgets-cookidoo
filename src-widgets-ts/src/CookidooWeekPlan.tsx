import React, { useEffect, useRef, useState } from 'react';
import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';
import type VisRxWidget from '@iobroker/types-vis-2/visRxWidget';

import { t } from './i18n';
import { Kitchen, Notice, scroller, useKitchen } from './Kitchen';
import { isRecord, parseWeek, type Recipe } from './lib/data';
import { addDays, dayLabel, localDay, monday } from './lib/format';
import { useMissing, useNow, useStates } from './lib/hooks';
import { RecipeDialog } from './RecipeDialog';
import { RecipeTile } from './RecipeTile';
import { sampleWeek } from './sample';
import { colorsOf, createInfo, instanceOf, checkbox, isOn } from './widgetInfo';

/** Narrower than this, the days stand below each other. */
const NARROW_PX = 480;
/** From this width on, a week fits into one row. */
const WEEK_PX = 900;

/**
 * Columns of the plan for the width of the widget.
 *
 * @param width Width in px, 0 when unknown
 * @returns 1, 3 or 7
 */
export function columnsFor(width: number): number {
    return width >= WEEK_PX ? 7 : width === 0 || width >= NARROW_PX ? 3 : 1;
}

/**
 * The week plan from Monday on.
 *
 * @param props Settings
 * @param props.hidePast Leave out the days before today
 * @param props.hideAddToList Do not offer the shopping list in the recipe dialog
 * @returns The plan
 */
export function WeekPlan(props: { hidePast: boolean; hideAddToList?: boolean }): React.JSX.Element {
    const { socket, instance, language, look, editMode, epoch } = useKitchen();
    const id = `${instance}.calendar.week`;
    const state = useStates(socket, [id])[id];
    const missing = useMissing(socket, id, state);
    const today = localDay(useNow(30_000));
    const [weeksAhead, setWeeksAhead] = useState(0);
    const [open, setOpen] = useState<{ recipe: Recipe; date: string } | null>(null);
    const [width, setWidth] = useState(0);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let closed = false;
        socket.getObject(`system.adapter.${instance}`).then(
            object => {
                const native = isRecord(object) && isRecord(object.native) ? object.native : {};
                const weeks = Number(native.weeksAhead);
                if (!closed) {
                    setWeeksAhead(Number.isInteger(weeks) && weeks >= 0 && weeks <= 4 ? weeks : 0);
                }
            },
            // Without the right to read the instance only the current week is certain.
            () => undefined,
        );
        return () => {
            closed = true;
        };
    }, [socket, instance, epoch]);

    useEffect(() => {
        const element = root.current;
        if (!element || typeof ResizeObserver === 'undefined') {
            return undefined;
        }
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(element);
        return () => observer.disconnect();
    }, [missing]);

    if (missing && !editMode) {
        return <Notice>{t('area_calendar')}</Notice>;
    }
    const plan = parseWeek(state?.val) ?? (editMode ? sampleWeek(today) : []);
    const first = monday(today);
    const days = Array.from({ length: 7 * (weeksAhead + 1) }, (_, index) => addDays(first, index)).filter(
        day => !props.hidePast || day >= today,
    );
    return (
        <>
            {state === undefined && !editMode ? <Notice>{t('loading')}</Notice> : null}
            <div
                ref={root}
                style={{
                    ...scroller,
                    display: 'grid',
                    gridTemplateColumns: `repeat(${columnsFor(width)}, minmax(0, 1fr))`,
                    // Without it the rows shrink to the height of the widget and squash the tiles.
                    gridAutoRows: 'max-content',
                    gap: 8,
                    alignContent: 'start',
                }}
            >
                {days.map(day => (
                    <section
                        key={day}
                        aria-current={day === today ? 'date' : undefined}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            minHeight: 64,
                            padding: 8,
                            border: `2px solid ${day === today ? look.accent : look.border}`,
                            borderRadius: 12,
                            opacity: day < today ? 0.6 : 1,
                        }}
                    >
                        <div style={{ fontWeight: 600, color: day === today ? look.accent : look.text }}>
                            {dayLabel(day, language)}
                        </div>
                        {plan
                            .filter(entry => entry.date === day)
                            .flatMap(entry => entry.recipes)
                            .map((recipe, index) => (
                                <RecipeTile
                                    key={`${recipe.id} ${index}`}
                                    recipe={recipe}
                                    onOpen={chosen => !editMode && setOpen({ recipe: chosen, date: day })}
                                />
                            ))}
                    </section>
                ))}
            </div>
            {open ? (
                <RecipeDialog
                    recipe={open.recipe}
                    date={open.date}
                    hideAddToList={props.hideAddToList}
                    onClose={() => setOpen(null)}
                />
            ) : null}
        </>
    );
}

const Base: typeof VisRxWidget<Record<string, unknown>> = window.visRxWidget;

/** Week plan with the recipes of each day. */
export default class CookidooWeekPlan extends Base {
    /** Attributes and name of the widget in the vis-2 editor. */
    static getWidgetInfo(): RxWidgetInfo {
        return createInfo('tplVis2CookidooWeekPlan', [checkbox('hidePast', false), checkbox('hideAddToList', false)]);
    }

    /** Instance access to the static widget info, which vis-2 calls. */
    getWidgetInfo(): RxWidgetInfo {
        return CookidooWeekPlan.getWidgetInfo();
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
                <WeekPlan
                    hidePast={isOn(data.hidePast, false)}
                    hideAddToList={isOn(data.hideAddToList, false)}
                />
            </Kitchen>
        );
    }
}
