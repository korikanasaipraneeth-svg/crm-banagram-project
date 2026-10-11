module.exports = {
  apps: [
    {
      name: 'arsp-crm-backend',
      script: './backend/dist/index.js',
      instances: 'max',
      exec_mode: 'cluster',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
        DB_POOL_MAX: 20,
        DB_POOL_MIN: 2
      },
      listen_timeout: 5000,
      kill_timeout: 10000,
      shutdown_with_message: true
    }
  ]
};
