import { Breadcrumbs, Button, Card, Callout, Heading, Input, Modal, Select, Text } from '@fluxui-dev/react';
import { Form, router, usePage } from '@inertiajs/react';
import CollectionImage from '../../components/CollectionImage';
import ScreenPreview from '../../components/ScreenPreview';
import AppLayout from '../../layouts/AppLayout';
import type { Collection, Column, Screen, SharedProps } from '../../types/menu';
function ColumnEditor({ column, collections }: { column: Column; collections: Collection[] }) {
    const destroy = () => {
        if (confirm(`Delete ${column.name}?`)) router.delete(`/columns/${column.id}`);
    };
    return (
        <Card size="sm" variant="soft">
            <div className="mb-3 flex items-start justify-between gap-2">
                <Form action={`/columns/${column.id}`} method="patch" className="min-w-0 flex-1">
                    <Input name="name" defaultValue={column.name} size="sm" required />
                </Form>
                <Button size="xs" variant="danger" onClick={destroy}>
                    Delete
                </Button>
            </div>
            <Select
                placeholder="Unassigned collection"
                value={column.collection_id?.toString() ?? ''}
                onValueChange={(v) =>
                    router.patch(
                        `/columns/${column.id}`,
                        { collection_id: v ? Number(v) : null },
                        { preserveScroll: true },
                    )
                }
            >
                <Select.Option value="">Unassigned</Select.Option>
                {collections.map((c) => (
                    <Select.Option key={c.id} value={String(c.id)}>
                        {c.name}
                    </Select.Option>
                ))}
            </Select>
            {column.collection && (
                <div className="mt-3 flex items-center gap-2">
                    <CollectionImage collection={column.collection} className="size-7" />
                    <Text size="sm" className="min-w-0 flex-1 truncate">
                        {column.collection.name}
                    </Text>
                    <Button size="xs" href={`/collections/${column.collection.id}`}>
                        Edit
                    </Button>
                </div>
            )}
        </Card>
    );
}
export default function ScreenEdit({ screen, collections }: { screen: Screen; collections: Collection[] }) {
    const { status } = usePage<SharedProps>().props;
    const columns = screen.columns ?? [];
    const destroyScreen = () => {
        if (confirm(`Delete ${screen.name}?`)) router.delete(`/screens/${screen.id}`);
    };
    return (
        <AppLayout>
            <Breadcrumbs className="mb-4">
                <Breadcrumbs.Item href="/dashboard">Dashboard</Breadcrumbs.Item>
                <Breadcrumbs.Item>{screen.name}</Breadcrumbs.Item>
            </Breadcrumbs>
            {status && <Callout variant="success" text={status} className="mb-5" />}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <Heading level={1} size="xl">
                        {screen.name}
                    </Heading>
                    <Text variant="subtle">
                        {columns.length} columns · {columns.filter((c) => c.collection_id).length} assigned
                    </Text>
                </div>
                <div className="flex gap-2">
                    <Button href={`/viewer?screen=${screen.id}`} target="_blank" variant="primary">
                        Open viewer
                    </Button>
                    <Modal name="rename-screen" trigger={<Button>Rename screen</Button>}>
                        <Heading size="lg" className="mb-4">
                            Rename screen
                        </Heading>
                        <Form action={`/screens/${screen.id}`} method="patch" className="space-y-4">
                            <Input name="name" label="Name" defaultValue={screen.name} required autoFocus />
                            <Button type="submit" variant="primary">
                                Save
                            </Button>
                        </Form>
                    </Modal>
                    <Button variant="danger" onClick={destroyScreen}>
                        Delete screen
                    </Button>
                </div>
            </div>
            <div className="grid gap-6">
                <div>
                    <div className="mb-4 flex items-center justify-between">
                        <Heading size="lg">Preview</Heading>
                        <Button href={`/viewer?screen=${screen.id}`} target="_blank" size="sm">
                            Live
                        </Button>
                    </div>
                    <Card variant="muted">
                        <ScreenPreview screen={screen} halfHeight />
                    </Card>
                    <Text size="sm" variant="subtle" className="mt-3">
                        The preview is approximate; use live view for exact behavior.
                    </Text>
                </div>
                <div>
                    <div className="mb-4 flex items-center justify-between">
                        <Heading size="lg">Columns</Heading>
                        <Modal name="create-column" trigger={<Button variant="primary">Add column</Button>}>
                            <Heading size="lg" className="mb-4">
                                Add column
                            </Heading>
                            <Form action={`/screens/${screen.id}/columns`} method="post" className="space-y-4">
                                <Input
                                    name="name"
                                    label="Column name"
                                    defaultValue={`Column ${columns.length + 1}`}
                                    required
                                    autoFocus
                                />
                                <Button type="submit" variant="primary">
                                    Create
                                </Button>
                            </Form>
                        </Modal>
                    </div>
                    {columns.length === 0 ? (
                        <Callout text="No columns yet. Add one to assign collections." />
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {columns.map((c) => (
                                <ColumnEditor key={c.id} column={c} collections={collections} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
