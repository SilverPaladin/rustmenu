import { Button, Input } from '@fluxui-dev/react';
import { Form } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
export default function ResetPassword({ token, email }: { token: string; email: string }) {
    return (
        <AuthLayout title="Reset password">
            <Form action="/reset-password" method="post" className="space-y-4">
                <input type="hidden" name="token" value={token} />
                <Input
                    name="email"
                    type="email"
                    label="Email"
                    value={email}
                    readOnly
                    autoComplete="username"
                    required
                />
                <Input
                    name="password"
                    type="password"
                    label="Password"
                    autoComplete="new-password"
                    required
                    autoFocus
                    viewable
                />
                <Input
                    name="password_confirmation"
                    type="password"
                    label="Confirm password"
                    autoComplete="new-password"
                    required
                />
                <Button type="submit" variant="primary" className="w-full">
                    Reset password
                </Button>
            </Form>
        </AuthLayout>
    );
}
