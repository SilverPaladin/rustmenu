import { Button, Checkbox, Input, Text } from '@fluxui-dev/react';
import { Form, Link, usePage } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
import type { SharedProps } from '../../types/menu';
export default function Login() {
    const { status } = usePage<SharedProps>().props;
    return (
        <AuthLayout title="Log in">
            {status && (
                <Text color="green" className="mb-4">
                    {status}
                </Text>
            )}
            <Form action="/login" method="post" className="space-y-4">
                <Input name="email" type="email" label="Email" autoComplete="username" required autoFocus />
                <Input
                    name="password"
                    type="password"
                    label="Password"
                    autoComplete="current-password"
                    required
                    viewable
                />
                <Checkbox name="remember" value="1">
                    Remember me
                </Checkbox>
                <Button type="submit" variant="primary" className="w-full">
                    Log in
                </Button>
            </Form>
            <div className="mt-4 flex justify-between text-sm">
                <Link href="/forgot-password">Forgot password?</Link>
                <Link href="/register">Register</Link>
            </div>
        </AuthLayout>
    );
}
