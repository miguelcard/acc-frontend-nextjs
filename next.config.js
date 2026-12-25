/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export only for production builds (Capacitor).
  // Dev server needs dynamic routing to work normally.
  output: process.env.NODE_ENV === 'production' ? 'export' : undefined,
  images: {
    unoptimized: true,
  },
  // Dev only: hosts that load the dev server from Capacitor (real device over LAN / Android emulator).
  allowedDevOrigins: ['192.168.0.128', '10.0.2.2'],
}

module.exports = nextConfig;