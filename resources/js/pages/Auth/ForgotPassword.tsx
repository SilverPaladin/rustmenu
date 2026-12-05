import { Button, Input, Text } from '@fluxui-dev/react';
import { Form, Link, usePage } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
import type { SharedProps } from '../../types/menu';
export default function ForgotPassword() {
    const { status } = usePage<SharedProps>().props;
    return (
        <AuthLayout title="Forgot password">
            {status && (
                <Text color="green" className="mb-4">
                    {status}
                </Text>
            )}
            <Form action="/forgot-password" method="post" className="space-y-4">
                <Input name="email" type="email" label="Email" autoComplete="username" required autoFocus />
                <Button type="submit" variant="primary" className="w-full">
                    Email reset link
                </Button>
            </Form>
            <div className="mt-4 text-center text-sm">
                <Link href="/login">Back to login</Link>
            </div>
        </AuthLayout>
    );
}
