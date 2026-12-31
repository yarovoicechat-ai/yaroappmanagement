module.exports = {
  apps: [
    {
      name: 'yaro-management',
      cwd: '/root/apps/Yaro/YaroAppManagement',
      script: 'npm',
      args: 'start',
      autorestart: true,
      max_memory_restart: '1024M',
      env: {
        PORT: 3102,
        NODE_ENV: 'production'
      }
    }
  ]
};

