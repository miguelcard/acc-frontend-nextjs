/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePatchSpace } from '@/lib/hooks/mutations';
import { queryKeys } from '@/lib/query-keys';

const mockPatchSpace = jest.fn();
jest.mock('@/lib/fetch-mutations', () => ({
    patchSpace: (...args: unknown[]) => mockPatchSpace(...args),
}));

const cached = { id: 7, name: 'Gym Buddies', description: 'We lift together', space_habits: [{ id: 1, title: 'Run' }] };

async function patchName(response: object) {
    mockPatchSpace.mockResolvedValue(response);
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.space(7), cached);
    const { result } = renderHook(() => usePatchSpace(7), {
        wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
    });
    await act(() => result.current.mutateAsync({ formData: { name: 'Early Birds' }, id: 7 }));
    return queryClient.getQueryData(queryKeys.space(7));
}

describe('usePatchSpace', () => {
    it('puts the saved field in the cached space without replacing the rest', async () => {
        // the PATCH response lists habits as ids, unlike the cached space
        const space = await patchName({ id: 7, name: 'Early Birds', description: 'We lift together', space_habits: [1] });

        expect(space).toEqual({ ...cached, name: 'Early Birds' });
    });

    it('leaves the cached space alone when the save failed', async () => {
        expect(await patchName({ error: 'nope' })).toEqual(cached);
    });
});
