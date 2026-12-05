import { Button, Input, Text } from '@fluxui-dev/react';
import { Form, usePage } from '@inertiajs/react';
import SettingsLayout from '../../layouts/SettingsLayout';
import type { SharedProps } from '../../types/menu';
export default function Password() {
    const { status } = usePage<SharedProps>().props;
    return (
        <SettingsLayout title="Update password" description="Use a long, random password to stay secure.">
            {status && (
                <Text color="green" className="mb-4">
                    {status}
                </Text>
            )}
            <Form action="/settings/password" method="patch" className="space-y-4">
                <Input
                    name="current_password"
                    type="password"
                    label="Current password"
                    autoComplete="current-password"
                    required
                />
                <Input
                    name="password"
                    type="password"
                    label="New password"
                    autoComplete="new-password"
                    required
                    viewable
                />
                <Input
                    name="password_confirmation"
                    type="password"
                    label="Confirm password"
                    autoComplete="new-password"
                    required
                />
                <Button type="submit" variant="primary">
                    Save
                </Button>
            </Form>
        </SettingsLayout>
    );
}
