module.exports = {
  // Development mode auth bypass
  checkAuth: async (req, authorization) => {
    return {
      userId: 'dev-user',
      organizationId: 'org-1',
    };
  },

  // API Secret
  apiSecret: process.env.CUBEJS_API_SECRET || 'dev_secret',

  // Disable telemetry
  telemetry: false,

  // Development mode
  devServer: process.env.NODE_ENV !== 'production',
};
