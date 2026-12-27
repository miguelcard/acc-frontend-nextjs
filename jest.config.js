/** @type {import('jest').Config} */
const config = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    moduleNameMapper: {
        // Stub CSS and image imports (handled by Next.js in the real build).
        '\\.(css|less|scss|sass)$': '<rootDir>/__mocks__/styleMock.js',
        '\\.(png|jpe?g|gif|svg|webp|avif|ico)$': '<rootDir>/__mocks__/fileMock.js',
        // Resolve the @/ path alias used throughout the Next.js project.
        '^@/(.*)$': '<rootDir>/$1',
    },
    // Only run files under __tests__ or matching .test.ts(x)
    testMatch: ['**/__tests__/**/*.test.ts', '**/__tests__/**/*.test.tsx'],
    transform: {
        '^.+\\.tsx?$': ['ts-jest', { tsconfig: { jsx: 'react-jsx', esModuleInterop: true, rootDir: '.' } }],
    },
};

module.exports = config;
