import type { Screen } from '../types/menu';
import CollectionImage from './CollectionImage';
import SafeInlineHtml from './SafeInlineHtml';
export default function ScreenPreview({ screen, halfHeight = false }: { screen: Screen; halfHeight?: boolean }) {
    const columns = screen.columns ?? [];
    return (
        <div
            className={`${halfHeight ? 'aspect-[32/9]' : 'aspect-video'} w-full overflow-hidden rounded-lg bg-black p-1 text-white`}
        >
            <div className="flex h-full gap-1">
                {columns.length === 0 ? (
                    <div className="grid flex-1 place-items-center text-zinc-600">No columns</div>
                ) : (
                    columns.map((column) => {
                        const c = column.collection;
                        const active = (c?.items ?? []).filter((i) => i.active);
                        const itemFontSize = c ? Math.min(18, Math.max(11, Math.round((c.font_size ?? 30) * 0.5))) : 11;
                        return (
                            <div
                                key={column.id}
                                className="flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded border border-zinc-800 p-1 text-center"
                            >
                                {c ? (
                                    <>
                                        <CollectionImage collection={c} className="w-16 max-w-full" />
                                        <div className="mt-1 truncate text-sm font-semibold">{c.name}</div>
                                        {c.puff_count && (
                                            <div className="text-xs text-zinc-400">{c.puff_count} puffs</div>
                                        )}
                                        {c.volume && (
                                            <div className="text-xs">
                                                <SafeInlineHtml html={c.volume} />
                                            </div>
                                        )}
                                        <div
                                            className="mt-1 w-full space-y-0.5 overflow-hidden"
                                            style={{ fontSize: itemFontSize, lineHeight: 1.15 }}
                                        >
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
