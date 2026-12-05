import { Button, Navlist } from '@fluxui-dev/react';
import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import { initials } from '../lib/image';
import type { SharedProps } from '../types/menu';
export default function AppLayout({ children }: PropsWithChildren) {
    const { auth, name } = usePage<SharedProps>().props;
    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
            <div className="flex min-h-screen">
                <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white p-4 md:block dark:border-zinc-800 dark:bg-zinc-900">
                    <Link href="/dashboard" className="mb-6 block text-xl font-bold">
                        {name}
                    </Link>
                    <Navlist>
                        <Navlist.Item href="/dashboard">Dashboard</Navlist.Item>
                        <Navlist.Item href="/dashboard#screens">Screens</Navlist.Item>
                        <Navlist.Item href="/dashboard#collections">Collections</Navlist.Item>
                        <Navlist.Item href="/viewer" target="_blank">
                            Viewer
                        </Navlist.Item>
                    </Navlist>
                    <div className="mt-8 border-t pt-4 dark:border-zinc-700">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="grid size-9 place-items-center rounded-full bg-zinc-200 text-xs font-bold dark:bg-zinc-700">
                                {auth.user ? initials(auth.user.name) : '?'}
                            </div>
                            <div className="min-w-0">
                                <div className="truncate text-sm font-medium">{auth.user?.name}</div>
                                <div className="truncate text-xs text-zinc-500">{auth.user?.email}</div>
                            </div>
                        </div>
                        <Navlist>
                            <Navlist.Item href="/settings/profile">Settings</Navlist.Item>
                            <Navlist.Item href="/logout" method="post">
                                Log out
                            </Navlist.Item>
                        </Navlist>
                    </div>
                </aside>
                <main className="min-w-0 flex-1">
                    <div className="flex items-center justify-between border-b bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
                        <Link href="/dashboard" className="font-bold">
                            {name}
                        </Link>
                        <Button href="/settings/profile" size="sm">
                            Settings
                        </Button>
                    </div>
                    <div className="p-4 md:p-8">{children}</div>
                </main>
            </div>
        </div>
    );
}
