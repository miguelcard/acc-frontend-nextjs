'use client';
import * as React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { JSXElementConstructor, ReactElement } from 'react';

/**
 * This is a reusable Modal that we use to show things and embed forms within the modal
 */
interface DialogModalProps {
    button: ReactElement<any, string | JSXElementConstructor<any>>;
    childrenTitle?: React.ReactNode;
    childrenBody?: React.ReactNode;
    onOpenChange?: (isOpen: boolean) => void;
    /**
     * Controls how much the dialog shifts upward when the soft keyboard opens.
     * A 0–1 multiplier applied to the keyboard height.
     * - 0     = no movement
     * - 0.167 = subtle lift (default)
     * - 0.6   = significant lift (use when the submit button would be hidden)
     * - 1     = full keyboard height shift
     */
    keyboardLift?: number;
}

export default function DialogModal({ button, childrenTitle, childrenBody, onOpenChange, keyboardLift = 0.167 }: DialogModalProps) {
    const [open, setOpen] = React.useState<boolean>(false);
    // we need this state here only for the Back arrow button in the Modal in case of multi step forms
    const [step, setStep] = React.useState<number>(0);

    const handleClickOpen = (event: React.MouseEvent<HTMLElement>) => {
        // invoke original button onClick method first if it exists
        if (button.props.onClick) {
            button.props.onClick(event);
        }
        setOpen(true);
        setStep(0);
        onOpenChange?.(true);
    };

    const handleClose = () => {
        setOpen(false);
        setStep(0);
        onOpenChange?.(false);
    };

    return (
        <>
            {/* add onClick property to the button we passed as props */}
            {React.cloneElement(button, { onClick: handleClickOpen })}
            <Dialog
                onClose={handleClose}
                open={open}
                fullWidth
                maxWidth="sm"
                scroll="paper"
                sx={{
                    /* Per-dialog keyboard lift: overrides the CSS default via a custom property */
                    '& .MuiDialog-container': {
                        '--dialog-keyboard-lift': keyboardLift,
                        transition: 'padding-bottom 0.2s ease',
                    },
                    '& .MuiDialog-paper': {
                        transition: 'max-height 0.2s ease',
                    },
                }}
            >
                {step > 0 ? (
                    <IconButton
                        aria-label="back"
                        onClick={() => setStep((s) => s - 1)}
                        sx={{
                            position: 'absolute',
                            left: 8,
                            top: 8,
                            color: (theme) => theme.palette.grey[500],
                        }}
                    >
                        <ChevronLeftIcon />
                    </IconButton>
                ) : null}
                <DialogTitle sx={{ m: 0, pt: 2, textAlign: 'center' }}>
                    {childrenTitle}
                </DialogTitle>
                <IconButton
                    aria-label="close"
                    onClick={handleClose}
                    sx={{
                        position: 'absolute',
                        right: 8,
                        top: 8,
                        color: (theme) => theme.palette.grey[500],
                    }}
                >
                    <CloseIcon />
                </IconButton>
                {childrenBody ? (
                    <DialogContent sx={{ px: 4 }}>
                        <BodyWrapper childrenBody={childrenBody} step={step} setStep={setStep} handleCloseDialog={handleClose} />
                    </DialogContent>
                ) : null}
            </Dialog>
        </>
    );
}

/**
 * Helper function to add the step, setStep and handleCloseDialog properties to the children components only if they accept these props
 * @returns the child component with the added props if needed
 *
 * childrenBody has to be created in a client component: one created on the server can arrive as a
 * lazy reference, which is not a valid element, so it gets none of these props.
 */
function BodyWrapper({ childrenBody, step, setStep, handleCloseDialog }: any) {
    if (!React.isValidElement(childrenBody)) {
        return childrenBody;
    }

    // Determine if the child is a DOM element (e.g., `<div>`) or a React component
    const isDOMElement: boolean = typeof childrenBody.type === 'string';
    // Determine if it is a MUI component by checking that the sx property on that component exists (Workaround to avaoid errors) 
    const isMuiComponent = (childrenBody.type as any).propTypes?.sx !== undefined;

    // Props to conditionally inject (only for React components, not DOM elements)
    const propsToInject: Record<string, any> = {};
    if (!isDOMElement && !isMuiComponent) {
        // Inject custom props only if the child is a React component
        propsToInject.step = step;
        propsToInject.setStep = setStep;
        propsToInject.handleCloseDialog = handleCloseDialog;
    }

    return React.cloneElement(childrenBody, propsToInject);
}