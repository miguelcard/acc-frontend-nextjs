import { SxProps, Theme } from '@mui/material/styles';

/**
 * Makes the scrollbar of an overflowing list always visible. Mobile browsers and the Android WebView
 * hide overlay scrollbars by default, so users do not notice that the list has more rows below.
 */
export const visibleScrollbarSx: SxProps<Theme> = {
    overflowY: 'auto',
    '&::-webkit-scrollbar': { width: 6 },
    '&::-webkit-scrollbar-track': { backgroundColor: 'rgba(0, 0, 0, 0.06)', borderRadius: 3 },
    '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0, 0, 0, 0.35)', borderRadius: 3 },
};
