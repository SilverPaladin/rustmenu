export type Item = {
    id: number;
    collection_id: number;
    name: string;
    active: boolean;
    sort_order: number;
    created_at?: string;
    updated_at?: string;
};
export type Collection = {
    id: number;
    name: string;
    image: string | null;
    image_name: string | null;
    puff_count: string | null;
    volume: string | null;
    font_size: number | null;
    items?: Item[];
    columns?: Column[];
    created_at?: string;
    updated_at?: string;
};
export type Column = {
    id: number;
    screen_id: number;
    collection_id: number | null;
    name: string;
    collection?: Collection | null;
    screen?: Screen;
    created_at?: string;
    updated_at?: string;
};
export type Screen = { id: number; name: string; columns?: Column[]; created_at?: string; updated_at?: string };
export type User = { id: number; name: string; email: string; email_verified_at: string | null };
export type SharedProps = {
    name: string;
    auth: { user: User | null };
    status?: string;
    errors?: Record<string, string>;
};
