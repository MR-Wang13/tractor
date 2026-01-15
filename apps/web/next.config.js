/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@tractor/game-engine', '@tractor/protocol'],
}

module.exports = nextConfig
