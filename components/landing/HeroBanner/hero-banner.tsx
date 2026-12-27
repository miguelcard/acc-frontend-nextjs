import React from 'react'
import Grid from '@mui/material/Grid';
import Container from '@mui/material/Container';
import heroImage from '@/public/images/landing/hero-image.png';

import HeroText from '../HeroText/hero-text';

/**
 * Landing page hero section which includes hero text, action button and image
 * @returns
 */
export default function HeroBanner() {

    return (
        <Container maxWidth="xl" sx={{ px: '16px' }} component='section' >
            <Grid
                container
                direction="row"
                rowSpacing={{ xs: 5, sm: 7 }}
                sx={{
                    justifyContent: "space-evenly",
                    alignItems: "center",
                    pt: 7
                }}>
                <Grid container size={{ md: 6 }}
                    sx={{
                        justifyContent: "center"
                    }}
                >
                    <HeroText />
                </Grid>
                <Grid size={{ md: 6 }}
                    sx={{ textAlign: 'center' }}
                >
                    <img
                        src={heroImage.src ?? heroImage}
                        width={300}
                        alt="hero"
                        style={{ position: "relative", height: 'auto' }}
                    />
                </Grid>
            </Grid>
        </Container>
    );
}
