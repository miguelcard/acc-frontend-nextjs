/**
 * DialogModal passes step, setStep and handleCloseDialog to its body by cloning the element. That
 * silently does nothing for an element created in a server component, so no module that renders a
 * DialogModal may end up in the server part of a page.
 */
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '..');

const read = (file: string) => fs.readFileSync(file, 'utf8');
const isClientModule = (source: string) => /^(\s|\/\/.*\n|\/\*[\s\S]*?\*\/)*['"]use client['"]/.test(source);

function resolveImport(from: string, specifier: string): string | undefined {
    if (!specifier.startsWith('.') && !specifier.startsWith('@/')) return undefined;
    const base = specifier.startsWith('@/')
        ? path.join(root, specifier.slice(2))
        : path.resolve(path.dirname(from), specifier);
    return ['.tsx', '.ts', '/index.tsx', '/index.ts'].map(end => base + end).find(file => fs.existsSync(file));
}

function findPages(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return findPages(full);
        return /^(page|layout|loading)\.tsx$/.test(entry.name) ? [full] : [];
    });
}

/** Every module that runs on the server: what pages import, up to the first 'use client' */
function serverModules(): string[] {
    const seen = new Set<string>();
    const queue = findPages(path.join(root, 'app'));
    while (queue.length > 0) {
        const file = queue.pop()!;
        const source = read(file);
        if (seen.has(file) || isClientModule(source)) continue;
        seen.add(file);
        for (const [, specifier] of source.matchAll(/^import\s[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
            const resolved = resolveImport(file, specifier);
            if (resolved) queue.push(resolved);
        }
    }
    return [...seen].map(file => path.relative(root, file));
}

describe('DialogModal server boundary', () => {
    it('is never rendered by a server component', () => {
        const modules = serverModules();
        // guards against the walk silently finding nothing
        expect(modules).toContain(path.join('app', '(authenticated-pages)', 'spaces', '(overview)', 'page.tsx'));

        const offenders = modules.filter(file => /<DialogModal[\s/>]/.test(read(path.join(root, file))));
        expect(offenders).toEqual([]);
    });
});
