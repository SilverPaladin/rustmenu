import { Button, Input, Modal, Text } from '@fluxui-dev/react';
import { Form, usePage } from '@inertiajs/react';
import SettingsLayout from '../../layouts/SettingsLayout';
import type { SharedProps } from '../../types/menu';
export default function Profile() {
    const { auth, status } = usePage<SharedProps>().props;
    const user = auth.user!;
    return (
        <SettingsLayout title="Profile" description="Update your name and email address.">
            {status && (
                <Text color="green" className="mb-4">
                    {status}
                </Text>
            )}
            <Form action="/settings/profile" method="patch" className="space-y-4">
                <Input name="name" label="Name" defaultValue={user.name} required />
                <Input name="email" type="email" label="Email" defaultValue={user.email} required />
                <Button type="submit" variant="primary">
                    Save
                </Button>
            </Form>
            <div className="mt-10 border-t pt-6 dark:border-zinc-700">
                <Text variant="strong">Delete account</Text>
                <Text variant="subtle" className="mb-4">
                    Permanently delete your account and all of its data.
                </Text>
                <Modal name="delete-account" trigger={<Button variant="danger">Delete account</Button>}>
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold">Delete account?</h2>
                        <Text>Enter your password to confirm permanent deletion.</Text>
                        <Form action="/settings/profile" method="delete" className="space-y-4">
                            <Input name="password" type="password" label="Password" required autoFocus />
                            <Button type="submit" variant="danger">
                                Delete account
                            </Button>
                        </Form>
                    </div>
                </Modal>
            </div>
        </SettingsLayout>
    );
}
