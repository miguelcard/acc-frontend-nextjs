'use client';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import NextLink from 'next/link';
import logoSecondary from '@/public/images/headers/avidhabits-secondary.png';

import styles from './auth-navbar.module.css';


interface AuthNavBarProps {
    actionMessage?: string,
    buttonLinkTo?: string,
    buttonKey?: string,
    buttonText?: string,
}

export default function AuthNavbar(props: AuthNavBarProps) {
    return (
        <nav>
            {/* use sticky navigation on (Desktop view mainly) when home page gets bigger <AppBar position="sticky" */}
            <AppBar 
                position="static" 
                elevation={0} 
                sx={{ 
                    p: 1,
                    // Add safe area padding for devices with notches/status bars
                    pt: 'calc(var(--safe-area-inset-top) + 8px)',
                }} 
                color='inherit' 
            >
                <Container maxWidth="xl" >
                    <Toolbar>
                        <Link
                            sx={{ flexGrow: 1 }}
                            component={NextLink}
                            href="/"
                        >
                            <img
                                src={logoSecondary.src ?? logoSecondary}
                                width={130}
                                alt="logo"
                                style={{ height: 'auto' }}
                            />
                        </Link>
                        <Box
                            sx={{ display: { xs: 'flex', md: 'flex' }, my: 2, gap: '20px' }}
                        >
                            {props.actionMessage ? (
                                <Typography
                                    color={'secondary'}
                                    className={styles['responsive-action-text']}
                                    sx={{
                                        fontSize: '1em',
                                        fontWeight: 600,
                                        my: 2
                                    }}>
                                    {props.actionMessage}
                                </Typography>
                            ) : (
                                null
                            )}

                            {(props.buttonKey && props.buttonLinkTo && props.buttonText) ? (
                                <Button
                                    className={styles['register-header__action-elements__button--primary']}
                                    variant='contained'
                                    color='secondary'
                                    component={NextLink} nativeButton={false}
                                    href={props.buttonLinkTo}
                                    key={props.buttonKey}
                                >
                                    {props.buttonText}
                                </Button>
                            ) : (
                                null
                            )}
                        </Box>
                    </Toolbar>
                </Container>
            </AppBar>
        </nav>
    );
}
