import { Button, Input, Modal, Select } from '@fluxui-dev/react';
import { Form, Link, router, usePoll } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import CollectionImage from '../../components/CollectionImage';
import SafeInlineHtml from '../../components/SafeInlineHtml';
import type { Collection, Column, Item, Screen } from '../../types/menu';

const IDLE_TIMEOUT_MS = 3000;
const MIN_ITEM_FONT_SIZE = 10;
const MAX_ITEM_FONT_SIZE = 80;
const AUTO_GROWTH_FACTOR = 1.5;
const ITEM_LINE_HEIGHT = 1.15;
const MEASUREMENT_FONT_SIZE = 100;

function useAutoFitFontSize(serializedNames: string, baseSize: number) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [fontSize, setFontSize] = useState(baseSize);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) return;

        const names = JSON.parse(serializedNames) as string[];
        const base = Math.max(MIN_ITEM_FONT_SIZE, baseSize);
        const maximum = Math.min(MAX_ITEM_FONT_SIZE, base * AUTO_GROWTH_FACTOR);
        const context = document.createElement('canvas').getContext('2d');
        let cancelled = false;

        const update = () => {
            if (cancelled) return;

            const width = element.clientWidth - 8;
            const height = element.clientHeight - 4;

            if (width <= 0 || height <= 0 || names.length === 0) {
                setFontSize(maximum);
                return;
            }

            let widthFit = maximum;
            if (context) {
                const style = window.getComputedStyle(element);
                context.font = `700 ${MEASUREMENT_FONT_SIZE}px ${style.fontFamily}`;
                const widest = Math.max(...names.map((name) => context.measureText(name).width), 1);
                widthFit = (width * MEASUREMENT_FONT_SIZE) / widest;
            }

            const heightFit = height / (names.length * ITEM_LINE_HEIGHT);
            const next = Math.max(MIN_ITEM_FONT_SIZE, Math.min(maximum, widthFit, heightFit));
            const quantized = Math.floor(next * 2) / 2;
            setFontSize((current) => (Math.abs(current - quantized) >= 0.5 ? quantized : current));
        };

        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        void document.fonts.ready.then(update);

        return () => {
            cancelled = true;
            observer.disconnect();
        };
    }, [serializedNames, baseSize]);

    return { containerRef, fontSize };
}

function ItemRow({ item }: { item: Item }) {
    const [name, setName] = useState(item.name);
    useEffect(() => setName(item.name), [item.name]);
    const save = () => {
        if (name.trim() && name !== item.name)
            router.patch(`/viewer/items/${item.id}`, { name }, { preserveScroll: true });
    };
    return (
        <div className="flex items-center gap-1 rounded bg-white/10 px-1">
            <button
                className={item.active ? 'text-green-400' : 'text-zinc-500'}
                title={item.active ? 'Hide item' : 'Show item'}
                onClick={() =>
                    router.patch(`/viewer/items/${item.id}`, { active: !item.active }, { preserveScroll: true })
                }
            >
                {item.active ? '●' : '○'}
            </button>
            <input
                className="min-w-0 flex-1 bg-transparent text-xs outline-none"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={save}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') save();
                }}
            />
            <button
                className="text-red-400"
                title="Delete item"
                onClick={() => {
                    if (confirm('Delete item?')) router.delete(`/viewer/items/${item.id}`, { preserveScroll: true });
                }}
            >
                ×
            </button>
        </div>
    );
}
function CollectionColumn({ column, collections, idle }: { column: Column; collections: Collection[]; idle: boolean }) {
    const c = column.collection!;
    const active = (c.items ?? []).filter((i) => i.active);
    const baseSize = c.font_size ?? 30;
    const serializedNames = JSON.stringify(active.map((i) => i.name));
    const { containerRef, fontSize } = useAutoFitFontSize(serializedNames, baseSize);
    return (
        <div className="flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded px-2 py-3 text-center">
            <Modal
                name={`collection-${column.id}`}
                trigger={
                    <button className="mx-auto cursor-pointer">
                        <CollectionImage collection={c} className="w-64 max-w-full" />
                    </button>
                }
            >
                <h2 className="mb-4 text-lg font-semibold">Edit collection</h2>
                <Form action={`/viewer/collections/${c.id}`} method="patch" className="space-y-3">
                    <Input name="name" label="Name" defaultValue={c.name} required />
                    <Input name="puff_count" label="Puff count" defaultValue={c.puff_count ?? ''} />
                    <Input name="volume" label="Volume" defaultValue={c.volume ?? ''} />
                    <Input
                        name="font_size"
                        type="number"
                        min="10"
                        max="80"
                        label="Base font size"
                        defaultValue={String(baseSize)}
                    />
                    <Input name="image" type="file" label="Replacement image" accept="image/jpeg,image/png" />
                    <Button type="submit" variant="primary">
                        Save
                    </Button>
                </Form>
                <div className="mt-5 border-t pt-4 dark:border-zinc-700">
                    <Select
                        label="Change collection"
                        value={String(c.id)}
                        onValueChange={(v) =>
                            router.patch(
                                `/viewer/columns/${column.id}`,
                                { collection_id: Number(v) },
                                { preserveScroll: true },
                            )
                        }
                    >
                        {collections.map((x) => (
                            <Select.Option key={x.id} value={String(x.id)}>
                                {x.name}
                            </Select.Option>
                        ))}
                    </Select>
                </div>
            </Modal>
            {c.puff_count && <div className="mt-3 text-4xl font-bold">{c.puff_count}</div>}
            {c.volume && (
                <div className="text-3xl font-bold">
                    <SafeInlineHtml html={c.volume} />
                </div>
            )}
            <div
                ref={containerRef}
                className="mt-4 min-h-0 w-full flex-1 overflow-hidden"
                style={{ fontSize, lineHeight: ITEM_LINE_HEIGHT }}
            >
                {active.length === 0 ? (
                    <div className="text-2xl font-bold whitespace-nowrap text-red-500">Out of Stock</div>
                ) : (
                    active.map((i) => (
                        <button
                            key={i.id}
                            className={`block w-full truncate ${idle ? '' : 'hover:font-bold'}`}
                            title="Click to hide"
                            onClick={() =>
                                router.patch(`/viewer/items/${i.id}`, { active: false }, { preserveScroll: true })
                            }
                        >
                            {i.name}
                        </button>
                    ))
                )}
            </div>
            <div
                className={`mt-2 flex justify-center gap-1 transition ${idle ? 'pointer-events-none opacity-0' : 'opacity-0 hover:opacity-100'}`}
            >
                <Button
                    size="xs"
                    onClick={() =>
                        router.patch(
                            `/viewer/collections/${c.id}`,
                            { font_size: Math.max(10, baseSize - 1) },
                            { preserveScroll: true },
                        )
                    }
                >
                    - Base size
                </Button>
                <Button
                    size="xs"
                    onClick={() =>
                        router.patch(
                            `/viewer/collections/${c.id}`,
                            { font_size: Math.min(80, baseSize + 1) },
                            { preserveScroll: true },
                        )
                    }
                >
                    + Base size
                </Button>
                <Modal
                    name={`items-${c.id}`}
                    trigger={
                        <Button size="xs" variant="primary">
                            Edit items
                        </Button>
                    }
                >
                    <h2 className="mb-4 text-lg font-semibold">Items for {c.name}</h2>
                    <Form action={`/viewer/collections/${c.id}/items`} method="post" className="mb-4 flex gap-2">
                        <Input name="name" placeholder="Enter item name" required />
                        <Button type="submit" variant="primary">
                            Add
                        </Button>
                    </Form>
                    <div className="space-y-1">
                        {(c.items ?? []).map((i) => (
                            <ItemRow key={i.id} item={i} />
                        ))}
                    </div>
                </Modal>
                <Button
                    size="xs"
                    variant="danger"
                    onClick={() => {
                        if (confirm(`Delete ${column.name}?`))
                            router.delete(`/viewer/columns/${column.id}`, { preserveScroll: true });
                    }}
                >
                    Delete column
                </Button>
            </div>
        </div>
    );
}
function EmptyColumn({ column, collections }: { column: Column; collections: Collection[] }) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-4 text-center">
            <h2 className="text-2xl font-bold">Select a collection</h2>
            <Select
                value={column.collection_id?.toString() ?? ''}
                onValueChange={(v) =>
                    router.patch(
                        `/viewer/columns/${column.id}`,
                        { collection_id: v ? Number(v) : null },
                        { preserveScroll: true },
                    )
                }
            >
                <Select.Option value="">Choose...</Select.Option>
                {collections.map((c) => (
                    <Select.Option key={c.id} value={String(c.id)}>
                        {c.name}
                    </Select.Option>
                ))}
            </Select>
            <Modal name={`new-collection-${column.id}`} trigger={<Button variant="primary">Add new collection</Button>}>
                <h2 className="mb-4 text-lg font-semibold">Add collection</h2>
                <Form action="/viewer/collections" method="post" className="space-y-3">
                    <input type="hidden" name="column_id" value={column.id} />
                    <Input name="name" label="Name" required />
                    <Input name="puff_count" label="Puff count" />
                    <Input name="volume" label="Volume" />
                    <Input name="font_size" type="number" label="Base font size" defaultValue="32" />
                    <Input name="image" type="file" label="Image" accept="image/jpeg,image/png" />
                    <Button type="submit" variant="primary">
                        Create
                    </Button>
                </Form>
            </Modal>
            <Button
                variant="danger"
                onClick={() => {
                    if (confirm(`Delete ${column.name}?`))
                        router.delete(`/viewer/columns/${column.id}`, { preserveScroll: true });
                }}
            >
                Delete column {column.name}
            </Button>
        </div>
    );
}
export default function ViewerIndex({
    screens,
    screen,
    collections,
    errorMessage,
}: {
    screens: Screen[];
    screen: Screen | null;
    collections: Collection[];
    errorMessage?: string;
}) {
    usePoll(1000, { only: ['screen', 'screens', 'collections'] });
    const [controlsVisible, setControlsVisible] = useState(false);
    const hideTimer = useRef<number | null>(null);
    const screenId = screen?.id ?? null;

    useEffect(() => {
        if (screenId === null) {
            setControlsVisible(false);
            return;
        }

        let lastX = -1;
        let lastY = -1;

        const clearTimer = () => {
            if (hideTimer.current !== null) {
                window.clearTimeout(hideTimer.current);
                hideTimer.current = null;
            }
        };

        const hasOpenDialog = () => Boolean(document.querySelector('[role="dialog"], dialog[open]'));

        const scheduleHide = () => {
            clearTimer();
            hideTimer.current = window.setTimeout(() => {
                if (hasOpenDialog()) {
                    scheduleHide();
                    return;
                }
                setControlsVisible(false);
                hideTimer.current = null;
            }, IDLE_TIMEOUT_MS);
        };

        const handleActivity = () => {
            setControlsVisible(true);
            scheduleHide();
        };

        const handleMouseMove = (event: MouseEvent) => {
            if (event.clientX === lastX && event.clientY === lastY) return;
            lastX = event.clientX;
            lastY = event.clientY;
            handleActivity();
        };

        const handleMouseLeave = () => {
            if (hasOpenDialog()) return;
            clearTimer();
            setControlsVisible(false);
        };

        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        window.addEventListener('mousedown', handleActivity, { passive: true });
        window.addEventListener('touchstart', handleActivity, { passive: true });
        window.addEventListener('keydown', handleActivity);
        document.documentElement.addEventListener('mouseleave', handleMouseLeave);

        return () => {
            clearTimer();
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mousedown', handleActivity);
            window.removeEventListener('touchstart', handleActivity);
            window.removeEventListener('keydown', handleActivity);
            document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
        };
    }, [screenId]);

    const columns = screen?.columns ?? [];
    if (!screen)
        return (
            <main className="flex min-h-screen w-full flex-col items-center justify-center gap-8 bg-black p-4 text-zinc-100">
                {errorMessage && <div className="rounded bg-red-600 p-4 text-center">{errorMessage}</div>}
                <div className="flex w-full max-w-5xl flex-wrap justify-center gap-6">
                    {screens.map((s) => (
                        <button
                            key={s.id}
                            onClick={() => router.get('/', { screen: s.id })}
                            className="min-w-48 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 p-6 text-center text-2xl font-bold hover:bg-zinc-800"
                        >
                            {s.name}
                        </button>
                    ))}
                    <div className="min-w-64 flex-1 rounded-lg bg-zinc-900 p-6">
                        <Link href="/dashboard" className="mb-4 block rounded border p-2 text-center font-bold">
                            Visit Dashboard
                        </Link>
                        <h2 className="mb-4 text-center text-2xl font-bold">Add Screen</h2>
                        <Form action="/viewer/screens" method="post" className="space-y-3">
                            <Input name="name" label="Screen name" required />
                            <Button type="submit" variant="primary" className="w-full">
                                Submit
                            </Button>
                        </Form>
                        <Button
                            className="mt-3 w-full"
                            onClick={() =>
                                document.fullscreenElement
                                    ? document.exitFullscreen()
                                    : document.documentElement.requestFullscreen()
                            }
                        >
                            Toggle full screen
                        </Button>
                    </div>
                </div>
            </main>
        );
    const idle = !controlsVisible;
    return (
        <main className={`fixed inset-0 bg-black text-zinc-100 ${idle ? 'cursor-none! **:cursor-none!' : ''}`}>
            <header
                className={`fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-zinc-900/90 p-3 transition ${idle ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
            >
                <div className="flex items-center gap-2">
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                            if (confirm(`Delete ${screen.name}?`)) router.delete(`/viewer/screens/${screen.id}`);
                        }}
                    >
                        Delete {screen.name}
                    </Button>
                    <Modal name="rename-viewer-screen" trigger={<Button size="sm">Rename</Button>}>
                        <Form action={`/viewer/screens/${screen.id}`} method="patch" className="space-y-3">
                            <Input name="name" label="Screen name" defaultValue={screen.name} required />
                            <Button type="submit" variant="primary">
                                Save
                            </Button>
                        </Form>
                    </Modal>
                </div>
                <Modal
                    name="viewer-add-column"
                    trigger={
                        <Button size="sm" variant="primary">
                            Add column
                        </Button>
                    }
                >
                    <Form action={`/viewer/screens/${screen.id}/columns`} method="post" className="space-y-3">
                        <Input name="name" label="Column name" defaultValue={`Column ${columns.length + 1}`} required />
                        <Button type="submit" variant="primary">
                            Create
                        </Button>
                    </Form>
                </Modal>
                <Button size="sm" href="/viewer">
                    Back to screens
                </Button>
            </header>
            <div className="flex h-full w-full gap-6 p-4">
                {columns.map((column) =>
                    column.collection ? (
                        <CollectionColumn key={column.id} column={column} collections={collections} idle={idle} />
                    ) : (
                        <EmptyColumn key={column.id} column={column} collections={collections} />
                    ),
                )}
                {columns.length === 0 && (
                    <div className="grid flex-1 place-items-center">
                        <Modal name="first-column" trigger={<Button variant="primary">Add first column</Button>}>
                            <Form action={`/viewer/screens/${screen.id}/columns`} method="post" className="space-y-3">
                                <Input name="name" label="Column name" defaultValue="Column 1" required />
                                <Button type="submit" variant="primary">
                                    Create
                                </Button>
                            </Form>
                        </Modal>
                    </div>
                )}
            </div>
        </main>
    );
}
