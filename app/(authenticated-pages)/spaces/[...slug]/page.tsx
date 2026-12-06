import SingleSpaceClient from './space-page';
import SpaceMembersClient from './members-page';
import SpaceAboutClient from './about-page';

/**
 * Catch-all route for /spaces/:id, /spaces/:id/members and /spaces/:id/about.
 * Required for Next.js static export (output: 'export') — dynamic [id]
 * routes need all values at build time. With [...slug] and a placeholder
 * in generateStaticParams, only /spaces/_/index.html is pre-rendered.
 * All real space pages are fully client-rendered via useParams().
 */
export function generateStaticParams() {
    return [{ slug: ['_'] }, { slug: ['_', 'members'] }, { slug: ['_', 'about'] }];
}

export default async function SpaceCatchAllPage({
    params,
}: {
    params: Promise<{ slug: string[] }>;
}) {
    const { slug } = await params;

    // /spaces/:id/members → slug = ['73', 'members']
    if (slug.length === 2 && slug[1] === 'members') {
        return <SpaceMembersClient />;
    }

    // /spaces/:id/about → slug = ['73', 'about']
    if (slug.length === 2 && slug[1] === 'about') {
        return <SpaceAboutClient />;
    }

    // /spaces/:id → slug = ['73']
    return <SingleSpaceClient />;
}
