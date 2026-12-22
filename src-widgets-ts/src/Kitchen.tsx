import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { t } from './i18n';
import { type Answer, errorKey, runCommand } from './lib/command';
import { isRecord } from './lib/data';
import { useLink } from './lib/hooks';
import type { LinkSocket } from './lib/link';

/** Colours of the vis-2 theme. */
export interface Look {
    /** Dark theme. */
    dark: boolean;
    /** Background of widget and dialog. */
    paper: string;
    /** Text. */
    text: string;
    /** Secondary text. */
    muted: string;
    /** Buttons and highlights. */
    accent: string;
    /** Text on the accent colour. */
    onAccent: string;
    /** Lines. */
    border: string;
    /** Errors. */
    error: string;
}

/**
 * Takes the colours out of the theme that vis-2 hands to its widgets.
 *
 * @param theme `context.theme`
 * @returns The colours, with a fallback for each
 */
export function lookOf(theme: unknown): Look {
    const palette = isRecord(theme) && isRecord(theme.palette) ? theme.palette : {};
    const color = (group: string, name: string, def: string): string => {
        const set = palette[group];
        const value = isRecord(set) ? set[name] : undefined;
        return typeof value === 'string' && value ? value : def;
    };
    const dark = palette.mode === 'dark';
    return {
        dark,
        paper: color('background', 'paper', dark ? '#1e1e1e' : '#ffffff'),
        text: color('text', 'primary', dark ? '#ffffff' : '#212121'),
        muted: color('text', 'secondary', dark ? '#b5b5b5' : '#616161'),
        accent: color('primary', 'main', '#4c8c5c'),
        onAccent: color('primary', 'contrastText', '#ffffff'),
        border: typeof palette.divider === 'string' ? palette.divider : dark ? '#444444' : '#dddddd',
        error: color('error', 'main', '#d32f2f'),
    };
}

/** What every part of a widget needs. */
export interface KitchenContext {
    /** vis-2 socket. */
    socket: LinkSocket;
    /** e.g. `cookidoo.0` */
    instance: string;
    /** vis-2 language. */
    language: string;
    /** Colours. */
    look: Look;
    /** The vis-2 editor is open. */
    editMode: boolean;
    /** Commands can run: adapter online and no editor. */
    canAct: boolean;
    /** Counts the reconnects of the page. */
    epoch: number;
    /** Hides the whole widget. */
    setHidden: (hidden: boolean) => void;
}

const Context = createContext<KitchenContext | null>(null);

/** The context of the widget around the calling component. */
export function useKitchen(): KitchenContext {
    const context = useContext(Context);
    if (!context) {
        throw new Error('outside of Kitchen');
    }
    return context;
}

/** Props of Kitchen. */
export interface KitchenProps {
    /** vis-2 socket. */
    socket: LinkSocket;
    /** e.g. `cookidoo.0` */
    instance: string;
    /** vis-2 language. */
    language: string;
    /** `context.theme` of vis-2. */
    theme?: unknown;
    /** The vis-2 editor is open. */
    editMode: boolean;
    /** Content of the widget. */
    children: React.ReactNode;
}

/**
 * The frame of every widget: colours, scrolling, the notice when the adapter is offline.
 *
 * @param props Socket, instance and content
 * @returns The frame
 */
export function Kitchen(props: KitchenProps): React.JSX.Element {
    const { socket, instance, language, theme, editMode } = props;
    const { online, epoch } = useLink(socket, instance);
    const look = useMemo(() => lookOf(theme), [theme]);
    const canAct = online === true && !editMode;
    const [hidden, setHidden] = useState(false);
    const context = useMemo(
        () => ({ socket, instance, language, look, editMode, canAct, epoch, setHidden }),
        [socket, instance, language, look, editMode, canAct, epoch],
    );
    return (
        <Context.Provider value={context}>
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    boxSizing: 'border-box',
                    display: hidden ? 'none' : 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: 12,
                    overflow: 'hidden',
                    borderRadius: 12,
                    background: look.paper,
                    color: look.text,
                    fontSize: 16,
                }}
            >
                {online === false && !editMode ? <Notice>{t('offline')}</Notice> : null}
                {props.children}
            </div>
        </Context.Provider>
    );
}

/** Style of a part that takes the remaining height and scrolls. */
export const scroller: React.CSSProperties = { flex: 1, minHeight: 0, overflowY: 'auto' };

/**
 * One line of information or an error.
 *
 * @param props Content
 * @param props.error Draw it as an error
 * @param props.children Text
 * @returns The line
 */
export function Notice(props: { error?: boolean; children: React.ReactNode }): React.JSX.Element {
    const { look } = useKitchen();
    const color = props.error ? look.error : look.muted;
    return (
        <div
            role={props.error ? 'alert' : 'status'}
            style={{
                padding: '8px 12px',
                borderLeft: `4px solid ${color}`,
                color: props.error ? color : look.text,
                textAlign: 'left',
            }}
        >
            {props.children}
        </div>
    );
}

/** Props of Button. */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    /** Filled with the accent colour. */
    primary?: boolean;
}

/**
 * A button large enough for a finger.
 *
 * @param props Attributes of the button
 * @param props.primary Filled with the accent colour
 * @param props.style Changes to the style
 * @returns The button
 */
export function Button({ primary, style, ...props }: ButtonProps): React.JSX.Element {
    const { look } = useKitchen();
    return (
        <button
            type="button"
            {...props}
            style={{
                minWidth: 48,
                minHeight: 48,
                padding: '0 16px',
                border: `1px solid ${primary ? look.accent : look.border}`,
                borderRadius: 24,
                background: primary ? look.accent : 'transparent',
                color: primary ? look.onAccent : look.text,
                font: 'inherit',
                cursor: props.disabled ? 'default' : 'pointer',
                opacity: props.disabled ? 0.5 : 1,
                ...style,
            }}
        />
    );
}

/**
 * Style of a text or date field.
 *
 * @param look Colours
 * @returns The style
 */
export const fieldStyle = (look: Look): React.CSSProperties => ({
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    boxSizing: 'border-box',
    padding: '0 16px',
    border: `1px solid ${look.border}`,
    borderRadius: 24,
    background: 'transparent',
    color: look.text,
    // Below 16 px iOS zooms into the page when the field gets the focus.
    font: 'inherit',
    fontSize: 16,
    colorScheme: look.dark ? 'dark' : 'light',
});

/** Runs commands and keeps their state. */
export interface Commander {
    /** A command is running. */
    busy: boolean;
    /** Text of the last error, empty without. */
    error: string;
    /** Runs a command; clears the last error. */
    run(command: string, message: object): Promise<Answer>;
}

/** The commands of one part of a widget. */
export function useCommands(): Commander {
    const { socket, instance } = useKitchen();
    const [running, setRunning] = useState(0);
    const [error, setError] = useState('');
    const run = useCallback(
        async (command: string, message: object): Promise<Answer> => {
            setError('');
            setRunning(previous => previous + 1);
            const answer = await runCommand(socket, instance, command, message);
            setRunning(previous => previous - 1);
            if (!answer.ok) {
                const key = errorKey(answer.error);
                setError(key ? t(key) : t('error_other', answer.error));
            }
            return answer;
        },
        [socket, instance],
    );
    return { busy: running > 0, error, run };
}
