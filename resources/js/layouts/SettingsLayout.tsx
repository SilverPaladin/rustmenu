import { Card, Heading, Navlist, Text } from '@fluxui-dev/react';
import AppLayout from './AppLayout';
export default function SettingsLayout({
    children,
    title,
    description,
}: {
    children: React.ReactNode;
    title: string;
    description?: string;
}) {
    return (
        <AppLayout>
            <div className="mx-auto max-w-4xl">
                <Heading level={1} size="xl">
                    Settings
                </Heading>
                <div className="mt-6 grid gap-6 md:grid-cols-[220px_1fr]">
                    <Navlist>
                        <Navlist.Item href="/settings/profile">Profile</Navlist.Item>
                        <Navlist.Item href="/settings/password">Password</Navlist.Item>
                        <Navlist.Item href="/settings/appearance">Appearance</Navlist.Item>
                    </Navlist>
                    <Card>
                        <Heading size="lg">{title}</Heading>
                        {description && (
                            <Text variant="subtle" className="mb-5">
                                {description}
                            </Text>
                        )}
                        <div className="mt-4">{children}</div>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
