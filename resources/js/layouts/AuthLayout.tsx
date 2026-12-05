import { Card, Heading } from '@fluxui-dev/react';
import { Link } from '@inertiajs/react';
export default function AuthLayout({ children, title }: { children: React.ReactNode; title: string }) {
    return (
        <div className="grid min-h-screen place-items-center bg-zinc-100 p-4 dark:bg-zinc-950">
            <div className="w-full max-w-md">
                <Link href="/" className="mb-6 block text-center text-2xl font-bold dark:text-white">
                    RustMenu
                </Link>
                <Card>
                    <Heading level={1} size="lg" className="mb-5 text-center">
                        {title}
                    </Heading>
                    {children}
                </Card>
            </div>
        </div>
    );
}
