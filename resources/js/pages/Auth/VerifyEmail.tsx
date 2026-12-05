import { Button, Text } from '@fluxui-dev/react';
import { Form, Link, usePage } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
import type { SharedProps } from '../../types/menu';
export default function VerifyEmail({ email }: { email: string }) {
    const { status } = usePage<SharedProps>().props;
    return (
        <AuthLayout title="Verify email">
            <Text className="mb-4">
                Please verify <strong>{email}</strong> using the link we emailed you.
            </Text>
            {status && (
                <Text color="green" className="mb-4">
                    {status}
                </Text>
            )}
            <Form action="/verify-email" method="post">
                <Button type="submit" variant="primary" className="w-full">
                    Resend verification email
                </Button>
            </Form>
            <div className="mt-4 text-center text-sm">
                <Link href="/logout" method="post" as="button">
                    Log out
                </Link>
            </div>
        </AuthLayout>
    );
}
