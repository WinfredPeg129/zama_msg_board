import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    optimizePackageImports: [
      '@fhevm/mock-utils',
      '@zama-fhe/relayer-sdk',
    ],
  },
  webpack: (config, { isServer }) => {
    // 优化 FHEVM WASM 包的加载
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }

    // 处理 .mjs 文件
    config.module.rules.push({
      test: /\.mjs$/,
      include: /node_modules/,
      type: 'javascript/auto',
    });

    return config;
  },
  // 允许来自 localhost 的图片（用于开发环境）
  images: {
    domains: ['localhost'],
  },
  // 优化字体加载（移除无效配置）
  // 启用 React 严格模式
  reactStrictMode: true,
};

export default nextConfig;
