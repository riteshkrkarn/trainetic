import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { oauthProvider, type OAuthConsent } from '@better-auth/oauth-provider';
import { appOrigin } from './config.ts';
import { database } from './database.ts';

export const readScope = 'training:read';
export const writeScope = 'training:write';
export const scopes = [readScope, writeScope, 'offline_access'];
export const resourceUrl = () => appOrigin() + '/api/mcp';

export function authOptions() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('Set a random BETTER_AUTH_SECRET of at least 32 characters.');
  return {
    appName: 'Trainetic',
    baseURL: appOrigin(),
    secret,
    database: database(),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      disableSignUp: process.env.TRAINETIC_ALLOW_SIGNUP !== 'true',
    },
    rateLimit: { enabled: true, storage: 'database' as const },
    disabledPaths: ['/token'],
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      oauthProvider({
        loginPage: '/sign-in', consentPage: '/consent',
        scopes,
        grantTypes: ['authorization_code', 'refresh_token'],
        accessTokenExpiresIn: 600,
        resources: [{ identifier: resourceUrl(), allowedScopes: scopes }],
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: 'infer',
        clientRegistrationRequirePKCE: true,
        clientRegistrationDefaultResources: [resourceUrl()],
        clientRegistrationAllowedResources: [resourceUrl()],
        clientRegistrationAllowedScopes: scopes,
        clientRegistrationDefaultScopes: [readScope, writeScope],
      }),
    ],
  };
}

const create = () => betterAuth(authOptions());
let instance: ReturnType<typeof create> | undefined;
export function auth() {
  return instance ??= create();
}

// Local JWT verification alone would keep a disconnected client's token usable until expiry.
export async function activeGrant(userId: string, clientId: string) {
  const { adapter } = await auth().$context;
  return adapter.findOne<OAuthConsent<string[]>>({
    model: 'oauthConsent',
    where: [{ field: 'userId', value: userId }, { field: 'clientId', value: clientId }],
  });
}
