export function imageUrl(path?: string | null) {
    return path ? `/storage/${path}` : null;
}
export function initials(name: string) {
    return name
        .split(/\s+/)
        .map((p) => p[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase();
}
