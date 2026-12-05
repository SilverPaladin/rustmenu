import { Button, Input, Text } from '@fluxui-dev/react';
import { Form } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
export default function ConfirmPassword() {
    return (
        <AuthLayout title="Confirm password">
            <Text className="mb-4">Confirm your password to continue.</Text>
            <Form action="/confirm-password" method="post" className="space-y-4">
                <Input
                    name="password"
                    type="password"
                    label="Password"
                    autoComplete="current-password"
                    required
                    autoFocus
                />
                <Button type="submit" variant="primary" className="w-full">
                    Confirm
                </Button>
            </Form>
        </AuthLayout>
    );
}
