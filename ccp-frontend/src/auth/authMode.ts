const clientId = import.meta.env.VITE_AZURE_CLIENT_ID || '';

export const isAzureAdConfigured =
  !!clientId && clientId !== 'your-azure-ad-client-id' && clientId !== 'your-client-id';

export const isDevMode = !isAzureAdConfigured;
