import React from 'react';
export default function SafeInlineHtml({ html }: { html?: string | null }) {
    if (!html) return null;
    const parts: React.ReactNode[] = [];
    const re = /<del>(.*?)<\/del>/gi;
    let last = 0,
        m: RegExpExecArray | null,
        key = 0;
    const clean = (s: string) => s.replace(/<\/?p>/gi, '').replace(/<[^>]+>/g, '');
    while ((m = re.exec(html))) {
        if (m.index > last) parts.push(<React.Fragment key={key++}>{clean(html.slice(last, m.index))}</React.Fragment>);
        parts.push(<del key={key++}>{clean(m[1])}</del>);
        last = m.index + m[0].length;
    }
    if (last < html.length) parts.push(<React.Fragment key={key++}>{clean(html.slice(last))}</React.Fragment>);
    return <>{parts}</>;
}
