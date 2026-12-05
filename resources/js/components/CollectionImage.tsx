import { imageUrl } from '../lib/image';
import type { Collection } from '../types/menu';
export default function CollectionImage({
    collection,
    className = 'size-10',
}: {
    collection: Collection;
    className?: string;
}) {
    const url = imageUrl(collection.image);
    return url ? (
        <img
            src={url}
            alt={collection.image_name ?? collection.name}
            className={`${className} rounded object-contain`}
        />
    ) : (
        <div
            className={`${className} grid place-items-center rounded bg-zinc-200 text-xs font-bold text-zinc-500 dark:bg-zinc-700`}
        >
            {collection.name.slice(0, 2).toUpperCase()}
        </div>
    );
}
