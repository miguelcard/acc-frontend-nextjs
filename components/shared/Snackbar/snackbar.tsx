'use client';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';


type SnackbarProps = {
    text: string;
    isOpen: boolean;
    handleCloseToast: () => void;
    /** How long the toast stays open, in ms. */
    autoHideDuration?: number;
}

export const CustomSnackbar = ({ text, isOpen, handleCloseToast, autoHideDuration = 4000 }: SnackbarProps) => {

    return (
        <Snackbar
            open={isOpen}
            autoHideDuration={autoHideDuration}
            onClose={handleCloseToast}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            sx={{ pt: 2 }}
        >
            <Alert onClose={handleCloseToast} severity="success" sx={{ width: '100%', py: 3, fontWeight: 600 }}>
                {text}
            </Alert>
        </Snackbar>
    );
}