jest.mock('@capacitor/keyboard', () => ({
    KeyboardResize: { None: 'none' },
    KeyboardStyle: { Light: 'LIGHT' },
}));
jest.mock('@capacitor/status-bar', () => ({
    Style: { Light: 'LIGHT' },
}));

import fs from 'fs';
import path from 'path';
import config from '@/capacitor.config';
import pkg from '../package.json';

const plugins = config.plugins as Record<string, Record<string, unknown>>;

describe('Capacitor configuration', () => {
    it('keeps CSS safe-area insets on Android (Capacitor 9 changed the default to native)', () => {
        expect(plugins.SystemBars?.insetsHandling).toBe('css');
    });

    it('keeps the splash screen fade-out (Capacitor 9 changed the default to 0)', () => {
        expect(plugins.SplashScreen?.launchAutoHide).toBe(true);
        expect(plugins.SplashScreen?.launchFadeOutDuration).toBe(200);
    });

    it('keeps the status bar overlay and disables keyboard resizing', () => {
        expect(plugins.StatusBar?.overlaysWebView).toBe(true);
        expect(plugins.Keyboard?.resize).toBe('none');
    });

    it('serves the static export over http for local Android development', () => {
        expect(config.appId).toBe('com.avidhabits.app');
        expect(config.webDir).toBe('out');
        expect(config.server?.androidScheme).toBe('http');
    });
});

describe('safe-area CSS variables', () => {
    const globalsCss = fs.readFileSync(path.join(__dirname, '..', 'app', 'globals.css'), 'utf8');

    it.each(['top', 'right', 'bottom', 'left'])(
        'maps --safe-area-inset-%s to the native env() value',
        (side) => {
            expect(globalsCss).toContain(`--safe-area-inset-${side}: env(safe-area-inset-${side}, 0px);`);
        },
    );

    it.each(['top', 'right', 'bottom', 'left'])('provides a 0px fallback for --safe-area-inset-%s', (side) => {
        expect(globalsCss).toContain(`--safe-area-inset-${side}: 0px;`);
    });
});

describe('Capacitor npm scripts', () => {
    it('targets an explicit platform on every cap sync', () => {
        const scripts = pkg.scripts as Record<string, string>;
        for (const [name, command] of Object.entries(scripts)) {
            if (!command.includes('cap sync')) continue;
            expect({ name, command }).toEqual({
                name,
                command: expect.stringMatching(/cap sync (android|ios)\b/),
            });
        }
    });
});
