export const environmentConfig = () => ({
  environment: process.env.NODE_ENV,

  frontend: { url: process.env.FRONTEND_URL },
  server: { port: Number(process.env.PORT) },

  admin: {
    email: process.env.ADMIN_EMAIL,
    TemporaryPassword: process.env.COGNITO_TEMPORARY_PASSWORD,
  },

  // providers
  cognito: {
    region: process.env.COGNITO_REGION,
    userPoolId: process.env.COGNITO_USER_POOL_ID,
    clientId: process.env.COGNITO_CLIENT_ID,
    clientSecret: process.env.COGNITO_CLIENT_SECRET,
    endpoint: process.env.COGNITO_ENDPOINT,
  },
  cybrid: {
    environment: process.env.CYBRID_ENVIRONMENT,

    organizationGuid: process.env.CYBRID_ORGANIZATION_ID,
    organizationClientId: process.env.CYBRID_ORGANIZATION_CLIENT_ID,
    organizationClientSecret: process.env.CYBRID_ORGANIZATION_CLIENT_SECRET,
    organizationApiUrl: process.env.CYBRID_ORGANIZATION_API_URL,

    bank: {
      url: process.env.CYBRID_BANK_API_URL,

      usd: {
        guid: process.env.CYBRID_USD_BANK_ID,
        clientId: process.env.CYBRID_USD_BANK_CLIENT_ID,
        clientSecret: process.env.CYBRID_USD_BANK_CLIENT_SECRET,
      },

      cad: {
        guid: process.env.CYBRID_CAD_BANK_ID,
        clientId: process.env.CYBRID_CAD_BANK_CLIENT_ID,
        clientSecret: process.env.CYBRID_CAD_BANK_CLIENT_SECRET,
      },
    },

    idApiUrl: process.env.CYBRID_ID_API_URL,
    webhook_url: process.env.CYBRID_WEBHOOK_URL,
    externalWalletId: process.env.CYBRID_EXTERNAL_WALLET_GUID,
  },
});
