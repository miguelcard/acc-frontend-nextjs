/**
 * @jest-environment jsdom
 */
import React from 'react';
import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react';

jest.mock('next/navigation', () => ({
    usePathname: () => '/spaces',
}));
jest.mock('@capacitor/core', () => ({
    Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
}));
jest.mock('@/lib/hooks/usePushRegistration', () => ({
    usePushRegistration: jest.fn(),
}));
jest.mock('@tanstack/react-query', () => ({
    useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('react-simple-pull-to-refresh', () => ({
    __esModule: true,
    default: ({ children }: { children: unknown }) => children,
}));

import AuthNavbar from '@/components/auth/AuthNavbar/auth-navbar';
import HeroText from '@/components/landing/HeroText/hero-text';
import LandingNavbar from '@/components/landing/LandingNavbar/landing-navbar';
import NotFound from '@/app/not-found';
import HowToJoinSpaces from '@/app/(authenticated-pages)/(info-static-pages)/how-to-join-spaces/page';
import { BottomNavigationLayout } from '@/components/shared/BottomNavigationLayout/bottom-navigation-layout';

const originalMatchMedia = window.matchMedia;
let consoleError: jest.SpyInstance;

beforeAll(() => {
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation((query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: jest.fn(),
            removeListener: jest.fn(),
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
            dispatchEvent: jest.fn(),
        })),
    });
});

afterAll(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: originalMatchMedia });
});

beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    consoleError.mockRestore();
});

function linkByRole(name: RegExp | string) {
    return screen.getByRole('link', { name });
}

function expectAnchor(link: HTMLElement, href: string) {
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe(href);
}

describe('MUI link buttons render real anchors without warnings', () => {
    it('AuthNavbar action button', () => {
        render(
            <AuthNavbar
                actionMessage="Already have an account?"
                buttonKey="login"
                buttonLinkTo="/login"
                buttonText="Log in"
            />,
        );
        expectAnchor(linkByRole('Log in'), '/login');
    });

    it('HeroText "Get Started" button', () => {
        render(<HeroText />);
        expectAnchor(linkByRole('Get Started'), '/signup');
    });

    it('NotFound "Back to Homepage" button', () => {
        render(<NotFound />);
        expectAnchor(linkByRole('Back to Homepage'), '/spaces');
    });

    it('HowToJoinSpaces "Got It" button', () => {
        render(<HowToJoinSpaces />);
        expectAnchor(linkByRole('Got It'), '/spaces');
    });

    it('LandingNavbar action links', () => {
        render(<LandingNavbar />);
        expectAnchor(linkByRole('Log in'), '/login');
        expectAnchor(linkByRole('Sign Up'), '/signup');
        for (const link of screen.getAllByRole('link', { name: 'Contact' })) {
            expectAnchor(link, '/');
        }
    });

    it('BottomNavigationLayout tabs', () => {
        const { container } = render(
            <BottomNavigationLayout>
                <div>content</div>
            </BottomNavigationLayout>,
        );
        for (const href of ['/spaces', '/all-habits', '/profile']) {
            const link = container.querySelector(`a[href="${href}"]`);
            expect(link).not.toBeNull();
        }
    });

    it('logs no MUI/React errors while rendering the link buttons', () => {
        render(<HeroText />);
        render(<NotFound />);
        expect(consoleError).not.toHaveBeenCalled();
    });
});

const BUTTON_LIKE_COMPONENTS = new Set([
    'Button',
    'IconButton',
    'Fab',
    'ListItemButton',
    'MenuItem',
    'Tab',
    'ToggleButton',
    'StepButton',
    'AccordionSummary',
    'BottomNavigationAction',
    'CardActionArea',
    'TableSortLabel',
    'PaginationItem',
    'ButtonBase',
]);

function collectTsxFiles(dir: string): string[] {
    const files: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...collectTsxFiles(fullPath));
        else if (entry.name.endsWith('.tsx')) files.push(fullPath);
    }
    return files;
}

interface OpeningTag {
    tag: string;
    props: string;
    line: number;
}

/** Minimal JSX opening-tag scanner: ignores `>` inside strings and `{...}` expressions. */
function findOpeningTags(source: string): OpeningTag[] {
    const tags: OpeningTag[] = [];
    for (let i = 0; i < source.length; i++) {
        if (source[i] !== '<') continue;
        const nameMatch = /^<([A-Z]\w*)\b/.exec(source.slice(i));
        if (!nameMatch) continue;
        let depth = 0;
        let quote: string | null = null;
        let j = i + nameMatch[0].length;
        for (; j < source.length; j++) {
            const ch = source[j];
            if (quote) {
                if (ch === '\\') j++;
                else if (ch === quote) quote = null;
                continue;
            }
            if (ch === '"' || ch === "'" || ch === '`') quote = ch;
            else if (ch === '{') depth++;
            else if (ch === '}') depth--;
            else if (ch === '>' && depth === 0) break;
        }
        if (j >= source.length) continue;
        tags.push({
            tag: nameMatch[1],
            props: source.slice(i + nameMatch[0].length, j),
            line: source.slice(0, i).split('\n').length,
        });
        i = j;
    }
    return tags;
}

describe('MUI link button source guard', () => {
    it('marks every button-like component rendered as a router link with nativeButton={false}', () => {
        const roots = ['app', 'components'].map((dir) => path.join(process.cwd(), dir));
        const files = roots.flatMap(collectTsxFiles);
        const missing: string[] = [];

        for (const file of files) {
            const source = fs.readFileSync(file, 'utf8');
            for (const { tag, props, line } of findOpeningTags(source)) {
                if (!BUTTON_LIKE_COMPONENTS.has(tag)) continue;
                if (!/component=\{\s*(NextLink|Link|RouterLink)\s*\}/.test(props)) continue;
                if (/nativeButton=\{\s*false\s*\}/.test(props)) continue;
                missing.push(`${path.relative(process.cwd(), file).replace(/\\/g, '/')}:${line} <${tag}>`);
            }
        }

        expect(missing).toEqual([]);
    });
});
