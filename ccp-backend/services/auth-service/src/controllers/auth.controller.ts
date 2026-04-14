import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ConfidentialClientApplication, Configuration } from '@azure/msal-node';
import { config, AppError, logger, AuthenticatedRequest } from '@ccp/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'ccp-dev-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

let msalClient: ConfidentialClientApplication | null = null;

function getMsalClient(): ConfidentialClientApplication {
  if (!msalClient) {
    const msalConfig: Configuration = {
      auth: {
        clientId: config.azureAd.clientId,
        authority: `https://login.microsoftonline.com/${config.azureAd.tenantId}`,
        clientSecret: config.azureAd.clientSecret,
      },
    };
    msalClient = new ConfidentialClientApplication(msalConfig);
  }
  return msalClient;
}

function isAzureAdConfigured(): boolean {
  return !!(config.azureAd.tenantId && config.azureAd.clientId && config.azureAd.clientSecret);
}

function signToken(payload: Record<string, unknown>, expiresIn: string): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions);
}

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (isAzureAdConfigured()) {
        const client = getMsalClient();
        const redirectUri = req.body.redirectUri || `${config.frontendUrl}/auth/callback`;
        const authUrl = await client.getAuthCodeUrl({
          scopes: ['openid', 'profile', 'email', 'User.Read'],
          redirectUri,
          prompt: 'select_account',
        });

        res.json({
          success: true,
          data: { authUrl },
        });
        return;
      }

      const { email, name } = req.body;
      if (!email) {
        throw new AppError('Email is required in development mode', 400);
      }

      const tokenPayload = {
        sub: `dev-${Date.now()}`,
        email,
        name: name || 'Dev User',
        roles: ['admin'],
        tenantId: req.body.tenantId || 'default',
      };

      const accessToken = signToken(tokenPayload, JWT_EXPIRES_IN);
      const refreshToken = signToken({ sub: tokenPayload.sub, type: 'refresh' }, JWT_REFRESH_EXPIRES_IN);

      logger.info('Dev mode login successful', { email });

      res.json({
        success: true,
        data: {
          accessToken,
          refreshToken,
          expiresIn: JWT_EXPIRES_IN,
          user: {
            id: tokenPayload.sub,
            email: tokenPayload.email,
            name: tokenPayload.name,
            roles: tokenPayload.roles,
            tenantId: tokenPayload.tenantId,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async callback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { code, redirectUri } = req.body;

      if (!code) {
        throw new AppError('Authorization code is required', 400);
      }

      if (!isAzureAdConfigured()) {
        throw new AppError('Azure AD is not configured', 500);
      }

      const client = getMsalClient();
      const tokenResponse = await client.acquireTokenByCode({
        code,
        scopes: ['openid', 'profile', 'email', 'User.Read'],
        redirectUri: redirectUri || `${config.frontendUrl}/auth/callback`,
      });

      if (!tokenResponse) {
        throw new AppError('Failed to acquire token from Azure AD', 401);
      }

      const claims = tokenResponse.idTokenClaims as Record<string, unknown>;

      const tokenPayload = {
        sub: tokenResponse.uniqueId || (claims.oid as string),
        email: tokenResponse.account?.username || (claims.preferred_username as string),
        name: tokenResponse.account?.name || (claims.name as string),
        roles: (claims.roles as string[]) || ['viewer'],
        tenantId: (claims.tenantId as string) || 'default',
      };

      const accessToken = signToken(tokenPayload, JWT_EXPIRES_IN);
      const refreshToken = signToken({ sub: tokenPayload.sub, type: 'refresh' }, JWT_REFRESH_EXPIRES_IN);

      logger.info('Azure AD login successful', { email: tokenPayload.email });

      res.json({
        success: true,
        data: {
          accessToken,
          refreshToken,
          expiresIn: JWT_EXPIRES_IN,
          user: {
            id: tokenPayload.sub,
            email: tokenPayload.email,
            name: tokenPayload.name,
            roles: tokenPayload.roles,
            tenantId: tokenPayload.tenantId,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        throw new AppError('Refresh token is required', 400);
      }

      let decoded: Record<string, unknown>;
      try {
        decoded = jwt.verify(refreshToken, JWT_SECRET) as Record<string, unknown>;
      } catch {
        throw new AppError('Invalid or expired refresh token', 401);
      }

      if (decoded.type !== 'refresh') {
        throw new AppError('Invalid token type', 401);
      }

      const oldPayload = jwt.decode(refreshToken) as Record<string, unknown>;

      const newAccessToken = signToken(
        {
          sub: oldPayload.sub,
          email: oldPayload.email,
          name: oldPayload.name,
          roles: oldPayload.roles,
          tenantId: oldPayload.tenantId,
        },
        JWT_EXPIRES_IN
      );

      const newRefreshToken = signToken({ sub: oldPayload.sub, type: 'refresh' }, JWT_REFRESH_EXPIRES_IN);

      res.json({
        success: true,
        data: {
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
          expiresIn: JWT_EXPIRES_IN,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async me(req: Request & AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Not authenticated', 401);
      }

      res.json({
        success: true,
        data: req.user,
      });
    } catch (error) {
      next(error);
    }
  }
}
