import { Breadcrumbs, Button, Callout, Card, Heading, Input, Modal, Text, Textarea } from '@fluxui-dev/react';
import { Form, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import CollectionImage from '../../components/CollectionImage';
import SafeInlineHtml from '../../components/SafeInlineHtml';
import AppLayout from '../../layouts/AppLayout';
import type { Collection, Item, SharedProps } from '../../types/menu';
const DRAG_MIME_TYPE = 'application/x-rustmenu-item';

type ItemRowProps = {
    item: Item;
    dragging: boolean;
    dragOver: boolean;
    onDragStart: (event: DragEvent<HTMLSpanElement>, row: HTMLDivElement | null) => void;
    onDragOver: (event: DragEvent<HTMLDivElement>) => void;
    onDrop: (event: DragEvent<HTMLDivElement>) => void;
    onDragEnd: () => void;
};

function ItemRow({ item, dragging, dragOver, onDragStart, onDragOver, onDrop, onDragEnd }: ItemRowProps) {
    const rowRef = useRef<HTMLDivElement>(null);
    const [name, setName] = useState(item.name);
    useEffect(() => setName(item.name), [item.name]);
    const save = () => {
        if (name.trim() && name !== item.name) router.patch(`/items/${item.id}`, { name }, { preserveScroll: true });
    };
    const destroy = () => {
        if (confirm(`Delete ${item.name}?`)) router.delete(`/items/${item.id}`, { preserveScroll: true });
    };
    return (
        <div
            ref={rowRef}
            data-id={item.id}
            className={`flex items-center gap-2 rounded-md border bg-white px-2 py-1 dark:bg-zinc-800 ${
                dragOver
                    ? 'border-blue-500 ring-1 ring-blue-500 dark:border-blue-400'
                    : 'border-zinc-200 dark:border-zinc-700'
            } ${dragging ? 'opacity-50' : ''}`}
            onDragOver={onDragOver}
            onDrop={onDrop}
        >
            <span
                className="cursor-grab touch-none select-none px-1 text-zinc-400 active:cursor-grabbing"
                draggable
                onDragStart={(event) => onDragStart(event, rowRef.current)}
                onDragEnd={onDragEnd}
                title="Drag to reorder"
            >
                ⋮⋮
            </span>
            <Input
                size="sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={save}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        save();
                    }
                }}
            />
            <Button
                size="xs"
                variant={item.active ? 'primary' : 'outline'}
                onClick={() => router.patch(`/items/${item.id}`, { active: !item.active }, { preserveScroll: true })}
            >
                {item.active ? 'Active' : 'Hidden'}
            </Button>
            <Button size="xs" variant="danger" onClick={destroy}>
                Delete
            </Button>
        </div>
    );
}
function Items({ collection }: { collection: Collection }) {
    const [items, setItems] = useState(collection.items ?? []);
    const [draggedId, setDraggedId] = useState<number | null>(null);
    const [dragOverId, setDragOverId] = useState<number | null>(null);

    useEffect(() => setItems(collection.items ?? []), [collection.items]);

    const clearDrag = () => {
        setDraggedId(null);
        setDragOverId(null);
    };

    const dropItem = (targetId: number, sourceId: number) => {
        const from = items.findIndex((item) => item.id === sourceId);
        const to = items.findIndex((item) => item.id === targetId);

        if (from === -1 || to === -1 || from === to) {
            clearDrag();
            return;
        }

        const reordered = [...items];
        const [moved] = reordered.splice(from, 1);
        reordered.splice(to, 0, moved);
        setItems(reordered);
        clearDrag();

        router.patch(
            `/collections/${collection.id}/items/order`,
            { item_ids: reordered.map((item) => item.id) },
            {
                preserveScroll: true,
                onError: () => setItems(collection.items ?? []),
            },
        );
    };

    return (
        <div className="space-y-2">
            {items.map((item) => (
                <ItemRow
                    key={item.id}
                    item={item}
                    dragging={draggedId === item.id}
                    dragOver={dragOverId === item.id && draggedId !== item.id}
                    onDragStart={(event, row) => {
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData(DRAG_MIME_TYPE, String(item.id));
                        if (row) event.dataTransfer.setDragImage(row, 16, row.offsetHeight / 2);
                        setDraggedId(item.id);
                    }}
                    onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                        setDragOverId(item.id);
                    }}
                    onDrop={(event) => {
                        event.preventDefault();
                        const dataId = Number(event.dataTransfer.getData(DRAG_MIME_TYPE));
                        const sourceId = dataId || draggedId;
                        if (sourceId) dropItem(item.id, sourceId);
                    }}
                    onDragEnd={clearDrag}
                />
            ))}
        </div>
    );
}
export default function CollectionEdit({ collection }: { collection: Collection }) {
    const { status } = usePage<SharedProps>().props;
    const items = collection.items ?? [];
    const columns = collection.columns ?? [];
    const destroy = () => {
        if (confirm(`Delete ${collection.name}?`)) router.delete(`/collections/${collection.id}`);
    };
    return (
        <AppLayout>
            <Breadcrumbs className="mb-4">
                <Breadcrumbs.Item href="/dashboard">Dashboard</Breadcrumbs.Item>
                <Breadcrumbs.Item>{collection.name}</Breadcrumbs.Item>
            </Breadcrumbs>
            {status && <Callout variant="success" text={status} className="mb-5" />}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                    <CollectionImage collection={collection} className="size-16" />
                    <div>
                        <Heading level={1} size="xl">
                            {collection.name}
                        </Heading>
                        <Text variant="subtle">
                            {items.length} items · used in {columns.length} columns
                        </Text>
                    </div>
                </div>
                <Button variant="danger" onClick={destroy}>
                    Delete collection
                </Button>
            </div>
            <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
                <div className="space-y-6">
                    <Card>
                        <Card.Header>
                            <Card.Heading>Collection settings</Card.Heading>
                        </Card.Header>
                        <Form action={`/collections/${collection.id}`} method="patch" className="space-y-4">
                            <Input name="name" label="Name" defaultValue={collection.name} required />
                            <Input name="puff_count" label="Puff count" defaultValue={collection.puff_count ?? ''} />
                            <Textarea
                                name="volume"
                                label="Volume pricing"
                                defaultValue={collection.volume ?? ''}
                                rows={4}
                            />
                            <Input
                                name="font_size"
                                type="number"
                                min="10"
                                max="80"
                                label="Minimum font size (px)"
                                defaultValue={String(collection.font_size ?? 30)}
                            />
                            <Button type="submit" variant="primary">
                                Save settings
                            </Button>
                        </Form>
                    </Card>
                    <Card>
                        <Card.Header>
                            <Card.Heading>Image</Card.Heading>
                        </Card.Header>
                        <div className="mb-4 flex items-center gap-4">
                            <CollectionImage collection={collection} className="size-24" />
                            {collection.image_name && (
                                <Text size="sm" variant="subtle">
                                    {collection.image_name}
                                </Text>
                            )}
                        </div>
                        <Form action={`/collections/${collection.id}`} method="patch" className="space-y-4">
                            <Input
                                name="image"
                                type="file"
                                label="Upload image"
                                accept="image/jpeg,image/png,image/webp"
                                required
                            />
                            <div className="flex gap-2">
                                <Button type="submit" variant="primary">
                                    Upload
                                </Button>
                                {collection.image && (
                                    <Button
                                        variant="danger"
                                        onClick={() =>
                                            router.patch(`/collections/${collection.id}`, { remove_image: true })
                                        }
                                    >
                                        Remove image
                                    </Button>
                                )}
                            </div>
                        </Form>
                    </Card>
                    <Card>
                        <Card.Header>
                            <Card.Heading>Usage</Card.Heading>
                        </Card.Header>
                        {columns.length === 0 ? (
                            <Text variant="subtle">Not assigned to any screen columns.</Text>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {columns.map((c) => (
                                    <Button key={c.id} size="xs" href={`/screens/${c.screen_id}`}>
                                        {c.screen?.name ?? 'Screen'} / {c.name}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
                <div>
                    <Card>
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <Heading size="lg">Items</Heading>
                                <Text size="sm" variant="subtle">
                                    {items.filter((i) => i.active).length} active ·{' '}
                                    {items.filter((i) => !i.active).length} hidden
                                </Text>
                            </div>
                            <Modal name="create-item" trigger={<Button variant="primary">Add item</Button>}>
                                <Heading size="lg" className="mb-4">
                                    Add item
                                </Heading>
                                <Form
                                    action={`/collections/${collection.id}/items`}
                                    method="post"
                                    className="space-y-4"
                                >
                                    <Input name="name" label="Item name" required autoFocus />
                                    <Button type="submit" variant="primary">
                                        Create
                                    </Button>
                                </Form>
                            </Modal>
                        </div>
                        <Items collection={collection} />
                    </Card>
                    <Card className="mt-6">
                        <Card.Header>
                            <Card.Heading>Preview</Card.Heading>
                        </Card.Header>
                        <div className="rounded-lg bg-black p-4 text-center text-white">
                            <div className="flex items-center justify-center gap-3">
                                <CollectionImage collection={collection} className="size-12" />
                                <div>
                                    <div className="text-lg font-semibold">{collection.name}</div>
                                    <div className="text-sm text-zinc-400">
                                        {collection.puff_count} <SafeInlineHtml html={collection.volume} />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-4" style={{ fontSize: collection.font_size ?? 30 }}>
                                {items.filter((i) => i.active).length === 0 ? (
                                    <div className="text-red-400">Out of Stock</div>
                                ) : (
                                    items.filter((i) => i.active).map((i) => <div key={i.id}>{i.name}</div>)
                                )}
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
