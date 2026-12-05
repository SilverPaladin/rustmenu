import type { Screen } from '../types/menu';
import CollectionImage from './CollectionImage';
import SafeInlineHtml from './SafeInlineHtml';
export default function ScreenPreview({ screen }: { screen: Screen }) {
    const columns = screen.columns ?? [];
    return (
        <div className="aspect-video w-full overflow-hidden rounded-lg bg-black p-1 text-white">
            <div className="flex h-full gap-1">
                {columns.length === 0 ? (
                    <div className="grid flex-1 place-items-center text-zinc-600">No columns</div>
                ) : (
                    columns.map((column) => {
                        const c = column.collection;
                        const active = (c?.items ?? []).filter((i) => i.active);
                        return (
                            <div
                                key={column.id}
                                className="flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded border border-zinc-800 p-1 text-center"
                            >
                                {c ? (
                                    <>
                                        <CollectionImage collection={c} className="size-16" />
                                        <div className="mt-1 truncate text-[10px] font-semibold">{c.name}</div>
                                        {c.puff_count && (
                                            <div className="text-[8px] text-zinc-400">{c.puff_count} puffs</div>
                                        )}
                                        {c.volume && (
                                            <div className="text-[8px]">
                                                <SafeInlineHtml html={c.volume} />
                                            </div>
                                        )}
                                        <div className="mt-1 w-full space-y-0.5 overflow-hidden text-[8px]">
                                            {active.length === 0 ? (
                                                <div className="text-red-400">Out of Stock</div>
                                            ) : (
                                                active.slice(0, 6).map((i) => (
                                                    <div key={i.id} className="truncate">
                                                        {i.name}
                                                    </div>
                                                ))
                                            )}
                                            {active.length > 6 && <div>+{active.length - 6} more</div>}
                                        </div>
                                    </>
                                ) : (
                                    <div className="grid h-full place-items-center text-[10px] text-zinc-600">
                                        {column.name}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
