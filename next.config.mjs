const dev = process.env.NODE_ENV === 'development';
const api = process.env.API_URL ?? 'http://127.0.0.1:8080';
export default {
  images: { unoptimized: true },
  sassOptions: { loadPaths: ['styles'] },
  ...(dev
    ? {
       allowedDevOrigins: ['127.0.0.1', 'localhost', '10.246.194.137'],
        rewrites: async () => [{ source: '/api/:p*', destination: `${api}/api/:p*` }],
      }
    : { output: 'export' }),
};