# Autenticación Cognito: impacto verificable

## Alcance y fuente de verdad

La rama parte exactamente de `main` en `b55eea9ef5d95d16a1fa78c0c7dd78173a921686`. El frontend ya no importa ni inicializa `aws-amplify`: tokens, OAuth PKCE, refresh, contraseña y TOTP se ejecutan contra Cognito. El backend sigue validando el JWT Cognito en `/api/v1/auth/sync`.

| Acción del usuario | Antes | Después | Archivo origen |
| --- | --- | --- | --- |
| Correo y contraseña | Amplify gestionaba `signIn` y su almacén privado. | `USER_AUTH` continúa mostrando el formulario actual. Tras autenticar, el frontend intercambia el refresh token por una sesión backend HttpOnly; no cambia la UX ni comparte tokens con MCP. | `src/auth/cognito/oidc.ts`, `src/auth/services/authService.ts` |
| Google | `signInWithRedirect` de Amplify y espera/polling posterior; podía surgir `Tokens not found`. | Authorization Code con PKCE, estado validado y canje explícito en `/oauth2/token`; el refresh token queda en cookie HttpOnly del API. | `src/auth/cognito/oidc.ts`, `src/modules/auth/features/oauthCallback/oauthCallback.service.ts` |
| Refresh | Dependía de Amplify. | Access e ID tokens viven sólo en memoria; al vencer el access token, el backend usa `GetTokensFromRefreshToken` de Cognito. La cookie conserva el vencimiento de Cognito y sólo se renueva si Cognito rota el refresh token. | `src/auth/cognito/oidc.ts`, `BFlow-Backend/src/main/java/bflow/auth/services/CognitoSessionService.java` |
| Recuperar contraseña | El navegador llamaba Amplify sin límite local. | Límite local por email/acción y `ForgotPassword`/`ConfirmForgotPassword` de Cognito. | `src/auth/utils/emailActionRateLimit.ts`, `src/auth/services/authService.ts` |
| Registro y reenvío | Amplify hacía `SignUp` y `ResendConfirmationCode`. | Cognito directo, con presupuesto local más estricto para el primer envío. | `src/auth/services/authService.ts` |
| Cambio de contraseña | Se ofrecía aunque la sesión fuese Google. | Se oculta para ID token federado y `ChangePassword` rechaza defensivamente ese caso. | `src/auth/cognito/oidc.ts`, `src/auth/services/authService.ts`, `src/modules/app/features/settings/components/sections/SettingsAccountSection.tsx` |
| MFA TOTP | API de Amplify. | `AssociateSoftwareToken`, `VerifySoftwareToken` y `SetUserMFAPreference` de Cognito. | `src/auth/cognito/mfa.ts`, `src/modules/app/features/settings/hooks/useMfaSetup.ts` |
| “Last used” | No había garantía de que reflejara un acceso terminado. | Google se marca sólo cuando terminó el callback PKCE; correo sólo tras sincronizar sesión. | `src/auth/utils/lastUsedLoginMethod.ts` |

## Controles y límites de seguridad

- Los límites del navegador (3 recuperaciones, 3 reenvíos y 2 registros por hora por email) evitan clics repetidos y tienen pruebas. No bloquean scripts que llamen Cognito sin pasar por la UI.
- Al cargar `/app`, el frontend restaura los tokens de acceso desde el endpoint de sesión. Sólo las cookies HttpOnly sobreviven a una recarga; no se guardan JWT en `localStorage` ni `sessionStorage`.
- La sesión web es independiente de la sesión MCP. Google puede compartir la cookie de Cognito Managed Login en el mismo perfil de navegador; el login de contraseña de la web usa `USER_AUTH` y no crea esa cookie. En ambos casos los refresh tokens y los tokens MCP no se copian ni se revocan por esta sesión web.
- Durante el primer inicio tras desplegar backend y frontend, una sesión antigua todavía guardada en `bflow.oidc.tokens` se migra una vez al endpoint backend y luego se borra del almacenamiento JavaScript.
- Para impedir gasto por registros/correos falsos en producción se requiere CAPTCHA o Cognito threat protection para alta y rate limit/WAF para cualquier endpoint propio que inicie mensajes. Cognito debe usar SES con identidad `noreply` verificada.
- El login base solicita sólo `openid email profile`, que son los scopes actualmente permitidos por el app client. MFA de autoservicio se activa únicamente con `VITE_COGNITO_SELF_SERVICE_MFA_ENABLED=true`. Antes de activar esa bandera, Terraform debe permitir `aws.cognito.signin.user.admin` en el cliente SPA sin secreto; de otro modo Cognito responde `invalid_scope` durante el login. El cliente debe permitir Authorization Code + PKCE, refresh, Google/SSO, callback/salida y MFA TOTP.

## Hallazgo del monolito

`auth_account.provider` existe, pero `AuthSyncService` no lo consulta ni lo devuelve. `/api/v1/auth/sync` vincula por `cognitoSub` y, para cuentas previas, por email. El frontend decide ocultar cambio de contraseña a partir del claim `identities` firmado por Cognito, no de esa tabla. Una migración de filas `LOCAL`/`GOOGLE` debe tener prueba de contrato del backend antes de activarse.

## Matriz de pruebas añadida

| Caso crítico | Prueba |
| --- | --- |
| Cuarto envío de recuperación no llega a Cognito | `tests/unit/auth/services/authService.test.ts` |
| Usuario federado no puede cambiar contraseña | `tests/unit/auth/services/authService.test.ts` |
| Usuario local usa `ChangePassword` con access token | `tests/unit/auth/services/authService.test.ts` |
| TOTP asocia, verifica y habilita MFA en ese orden | `tests/unit/auth/cognito/mfa.test.ts` |
| No marcar Google como usado antes de callback | `tests/unit/auth/utils/lastUsedLoginMethod.test.ts` |
| Ventanas de registro/reenvío/recuperación | `tests/unit/auth/utils/emailActionRateLimit.test.ts` |
