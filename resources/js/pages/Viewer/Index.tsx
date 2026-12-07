import { Button, Input, Modal, Select, Toggle } from '@fluxui-dev/react';
import { EyeIcon, EyeSlashIcon, MinusIcon, PlusIcon, TrashIcon } from '@fluxui-dev/react/icons';
import { Form, Link, router, usePoll } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import CollectionImage from '../../components/CollectionImage';
import SafeInlineHtml from '../../components/SafeInlineHtml';
import type { Collection, Column, Item, Screen } from '../../types/menu';

const IDLE_TIMEOUT_MS = 3000;
const MIN_ITEM_FONT_SIZE = 10;
const MAX_ITEM_FONT_SIZE = 80;
const ITEM_LINE_HEIGHT = 1.15;
const MEASUREMENT_FONT_SIZE = 100;

function useAutoFitFontSize(serializedNames: string, minimumSize: number) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [fontSize, setFontSize] = useState(minimumSize);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) return;

        const names = JSON.parse(serializedNames) as string[];
        const minimum = Math.min(MAX_ITEM_FONT_SIZE, Math.max(MIN_ITEM_FONT_SIZE, minimumSize));
        const context = document.createElement('canvas').getContext('2d');
        let cancelled = false;

        const update = () => {
            if (cancelled) return;

            const width = element.clientWidth - 8;
            const height = element.clientHeight - 4;

            if (width <= 0 || height <= 0 || names.length === 0) {
                setFontSize(minimum);
                return;
            }

            let widthFit = MAX_ITEM_FONT_SIZE;
            if (context) {
                const style = window.getComputedStyle(element);
                context.font = `700 ${MEASUREMENT_FONT_SIZE}px ${style.fontFamily}`;
                const widest = Math.max(...names.map((name) => context.measureText(name).width), 1);
                widthFit = (width * MEASUREMENT_FONT_SIZE) / widest;
            }

            const heightFit = height / (names.length * ITEM_LINE_HEIGHT);
            const fit = Math.min(MAX_ITEM_FONT_SIZE, widthFit, heightFit);
            const next = Math.max(minimum, fit);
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
    }, [serializedNames, minimumSize]);

    return { containerRef, fontSize };
}

function ItemRow({ item }: { item: Item }) {
    const [active, setActive] = useState(item.active);
    const [saving, setSaving] = useState(false);
    useEffect(() => setActive(item.active), [item.active]);

    const updateActive = (next: boolean) => {
        setActive(next);
        router.patch(
            `/viewer/items/${item.id}`,
            { active: next },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
                onError: () => setActive(item.active),
            },
        );
    };

    return (
        <div className="flex items-stretch">
            <Toggle
                checked={active}
                color="green"
                iconOn={EyeIcon}
                iconOff={EyeSlashIcon}
                label={item.name}
                loading={saving || undefined}
                className="min-w-0 flex-1 justify-start rounded-e-none data-checked:border-green-500 data-checked:bg-green-50 data-checked:text-green-900 data-checked:hover:bg-green-100 dark:data-checked:border-green-400 dark:data-checked:bg-green-950/50 dark:data-checked:text-green-100 dark:data-checked:hover:bg-green-900/60"
                onCheckedChange={updateActive}
            />
            <Button
                variant="danger"
                icon={TrashIcon}
                aria-label={`Delete ${item.name}`}
                className="shrink-0 rounded-s-none"
                onClick={() => {
                    if (confirm('Delete item?')) router.delete(`/viewer/items/${item.id}`, { preserveScroll: true });
                }}
            />
        </div>
    );
}
function FontSizeControl({ collectionId, minimumSize }: { collectionId: number; minimumSize: number }) {
    const [value, setValue] = useState(String(minimumSize));
    useEffect(() => setValue(String(minimumSize)), [minimumSize]);

    const save = (size: number) => {
        const next = Math.min(80, Math.max(10, Math.round(size)));
        setValue(String(next));
        if (next !== minimumSize)
            router.patch(`/viewer/collections/${collectionId}`, { font_size: next }, { preserveScroll: true });
    };

    const step = (delta: number) => {
        const current = Number(value);
        save((Number.isFinite(current) ? current : minimumSize) + delta);
    };

    const commit = () => {
        const next = Number(value);
        if (!value.trim() || !Number.isFinite(next)) {
            setValue(String(minimumSize));
            return;
        }
        save(next);
    };

    return (
        <Input.Group className="w-40">
            <Button icon={MinusIcon} aria-label="Decrease minimum font size" onClick={() => step(-1)} />
            <Input
                type="number"
                min="10"
                max="80"
                aria-label="Minimum font size"
                value={value}
                inputClassName="text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                onChange={(event) => setValue(event.target.value)}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') commit();
                }}
            />
            <Button icon={PlusIcon} aria-label="Increase minimum font size" onClick={() => step(1)} />
        </Input.Group>
    );
}

function CollectionColumn({
    column,
    columnIndex,
    collections,
    idle,
}: {
    column: Column;
    columnIndex: number;
    collections: Collection[];
    idle: boolean;
}) {
    const c = column.collection!;
    const active = (c.items ?? []).filter((i) => i.active);
    const minimumSize = c.font_size ?? 30;
    const serializedNames = JSON.stringify(active.map((i) => i.name));
    const { containerRef, fontSize } = useAutoFitFontSize(serializedNames, minimumSize);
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
                        label="Minimum font size"
                        defaultValue={String(minimumSize)}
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
                <FontSizeControl collectionId={c.id} minimumSize={minimumSize} />
                <Modal
                    name={`items-${c.id}`}
                    flyout
                    position={columnIndex >= 2 ? 'left' : 'right'}
                    trigger={<Button variant="primary">Edit items</Button>}
                >
                    <h2 className="mb-4 text-lg font-semibold">Items for {c.name}</h2>
                    <Form action={`/viewer/collections/${c.id}/items`} method="post" className="mb-4 flex gap-2">
                        <Input name="name" placeholder="Enter item name" required />
                        <Button type="submit" variant="primary">
                            Add
                        </Button>
                    </Form>
                    <div className="space-y-2">
                        {(c.items ?? []).map((i) => (
                            <ItemRow key={i.id} item={i} />
                        ))}
                    </div>
                </Modal>
                <Button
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
                    <Input name="font_size" type="number" label="Minimum font size" defaultValue="32" />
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
                {columns.map((column, columnIndex) =>
                    column.collection ? (
                        <CollectionColumn
                            key={column.id}
                            column={column}
                            columnIndex={columnIndex}
                            collections={collections}
                            idle={idle}
                        />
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
