import { Badge, Button, Callout, Card, Heading, Input, Modal, Text } from '@fluxui-dev/react';
import { Form, router, usePage } from '@inertiajs/react';
import CollectionImage from '../components/CollectionImage';
import SafeInlineHtml from '../components/SafeInlineHtml';
import ScreenPreview from '../components/ScreenPreview';
import AppLayout from '../layouts/AppLayout';
import type { Collection, Screen, SharedProps } from '../types/menu';
function CreateModal({ kind }: { kind: 'screen' | 'collection' }) {
    return (
        <Modal name={`create-${kind}`} trigger={<Button variant="primary">New {kind}</Button>}>
            <Heading size="lg" className="mb-4">
                New {kind}
            </Heading>
            <Form action={`/${kind}s`} method="post" className="space-y-4">
                <Input name="name" label="Name" required autoFocus />
                <Button type="submit" variant="primary">
                    Create
                </Button>
            </Form>
        </Modal>
    );
}
export default function Dashboard({ screens, collections }: { screens: Screen[]; collections: Collection[] }) {
    const { status } = usePage<SharedProps>().props;
    const del = (kind: 'screen' | 'collection', id: number) => {
        if (confirm(`Delete this ${kind}?`)) router.delete(`/${kind}s/${id}`);
    };
    return (
        <AppLayout>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <Heading level={1} size="xl">
                        Dashboard
                    </Heading>
                    <Text variant="subtle">Manage screens, columns, collections, and menu items.</Text>
                </div>
                <div className="flex gap-2">
                    <Button href="/viewer" target="_blank" variant="primary">
                        Launch Viewer
                    </Button>
                    <CreateModal kind="screen" />
                    <CreateModal kind="collection" />
                </div>
            </div>
            {status && <Callout variant="success" text={status} className="mb-5" />}
            {screens.length === 0 && collections.length === 0 && (
                <Callout
                    heading="Welcome"
                    text="Create a screen and a collection to build your first menu."
                    className="mb-6"
                />
            )}
            <section id="screens" className="mb-10">
                <div className="mb-4 flex items-center justify-between">
                    <Heading size="lg">Screens</Heading>
                </div>
                <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
                    {screens.map((screen) => {
                        const items = (screen.columns ?? []).flatMap((c) => c.collection?.items ?? []);
                        return (
                            <Card key={screen.id}>
                                <Card.Header>
                                    <Card.Heading>{screen.name}</Card.Heading>
                                    <Card.Actions>
                                        <Button size="xs" href={`/screens/${screen.id}`}>
                                            Edit
                                        </Button>
                                        <Button size="xs" href={`/viewer?screen=${screen.id}`} target="_blank">
                                            View on TV
                                        </Button>
                                        <Button size="xs" variant="danger" onClick={() => del('screen', screen.id)}>
                                            Delete
                                        </Button>
                                    </Card.Actions>
                                </Card.Header>
                                <ScreenPreview screen={screen} />
                                <Text size="sm" variant="subtle" className="mt-3">
                                    {(screen.columns ?? []).length} columns · {items.length} items ·{' '}
                                    {items.filter((i) => !i.active).length} hidden
                                </Text>
                            </Card>
                        );
                    })}
                </div>
            </section>
            <section id="collections">
                <div className="mb-4 flex items-center justify-between">
                    <Heading size="lg">Collections</Heading>
                </div>
                <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
                    {collections.map((collection) => (
                        <Card key={collection.id}>
                            <Card.Header>
                                <div className="flex min-w-0 items-center gap-3">
                                    <CollectionImage collection={collection} />
                                    <div className="min-w-0">
                                        <Card.Heading className="truncate">{collection.name}</Card.Heading>
                                        <Text size="sm" variant="subtle">
                                            {collection.puff_count || ''} <SafeInlineHtml html={collection.volume} />
                                        </Text>
                                    </div>
                                </div>
                                <Card.Actions>
                                    <Button size="xs" href={`/collections/${collection.id}`}>
                                        Edit
                                    </Button>
                                    <Button size="xs" variant="danger" onClick={() => del('collection', collection.id)}>
                                        Delete
                                    </Button>
                                </Card.Actions>
                            </Card.Header>
                            <Text size="sm">
                                {(collection.items ?? []).length} items ·{' '}
                                {(collection.items ?? []).filter((i) => !i.active).length} hidden · font{' '}
                                {collection.font_size ?? 30}px
                            </Text>
                            <div className="mt-3 flex flex-wrap gap-1">
                                {(collection.columns ?? []).map((c) => (
                                    <Badge key={c.id}>{c.screen?.name ?? 'Screen'}</Badge>
                                ))}
                            </div>
                        </Card>
                    ))}
                </div>
            </section>
            <Card className="mt-10">
                <Card.Header>
                    <Card.Heading>How this system works</Card.Heading>
                </Card.Header>
                <details>
                    <summary className="cursor-pointer font-medium">Screens, columns, and collections</summary>
                    <Text className="mt-2" variant="subtle">
                        A screen is a TV layout. Each column can show one collection. Collections contain menu items,
                        images, puff counts, volume pricing, and font sizing. The public viewer polls once per second so
                        changes appear on TVs automatically.
                    </Text>
                </details>
            </Card>
        </AppLayout>
    );
}
