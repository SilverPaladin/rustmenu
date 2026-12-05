import { Button, Input } from '@fluxui-dev/react';
import { Form, Link } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
export default function Register() {
    return (
        <AuthLayout title="Create account">
            <Form action="/register" method="post" className="space-y-4">
                <Input name="name" label="Name" autoComplete="name" required autoFocus />
                <Input name="email" type="email" label="Email" autoComplete="username" required />
                <Input name="password" type="password" label="Password" autoComplete="new-password" required viewable />
                <Input
                    name="password_confirmation"
                    type="password"
                    label="Confirm password"
                    autoComplete="new-password"
                    required
                />
                <Button type="submit" variant="primary" className="w-full">
                    Register
                </Button>
            </Form>
            <div className="mt-4 text-center text-sm">
                <Link href="/login">Already registered?</Link>
            </div>
        </AuthLayout>
    );
}
