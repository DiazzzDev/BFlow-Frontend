import { createBrowserRouter } from "react-router";

export const appRouter = createBrowserRouter([
  {
    path: "/",
    lazy: async () => ({
      Component: (await import("./modules/home/LandingLayout.tsx")).LandingLayout,
    }),
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("./modules/home/features/landing/LandingPage.tsx")).LandingPage,
        }),
      },
      {
        path: "terms",
        lazy: async () => ({
          Component: (await import("./modules/home/features/terms/TermsPage.tsx")).TermsPage,
        }),
      },
      {
        path: "privacy",
        lazy: async () => ({
          Component: (await import("./modules/home/features/privacy/PrivacyPage.tsx")).PrivacyPage,
        }),
      },
      {
        path: "cookies",
        lazy: async () => ({
          Component: (await import("./modules/home/features/cookies/CookiesPage.tsx")).CookiesPage,
        }),
      },
      {
        path: "contact",
        lazy: async () => ({
          Component: (await import("./modules/home/features/contact/ContactPage.tsx")).ContactPage,
        }),
      },
      {
        path: "docs",
        lazy: async () => ({
          Component: (await import("./modules/home/features/docs/DocsPage.tsx")).DocsPage,
        }),
      },
      {
        path: "docs/:slug",
        lazy: async () => ({
          Component: (await import("./modules/home/features/docs/DocsPage.tsx")).DocsPage,
        }),
      },
      {
        path: "plan-details",
        lazy: async () => ({
          Component: (await import("./modules/home/features/subscription/SubscriptionDetailPage.tsx")).SubscriptionDetailsPage,
        }),
      },
      {
        path: "billing/success",
        lazy: async () => ({
          Component: (await import("./modules/home/features/subscription/BillingSuccessPage.tsx")).BillingSuccessPage,
        }),
      },
    ],
  },
  {
    path: "/app",
    lazy: async () => ({
      Component: (await import("./modules/app/protectedRoute.tsx")).ProtectedRoute,
    }),
    children: [
      {
        lazy: async () => ({
          Component: (await import("./modules/app/AppLayout.tsx")).AppLayout,
        }),
        children: [
          {
            path: "dashboard",
            lazy: async () => ({
              Component: (await import("./modules/app/features/dashboard/DashboardPage.tsx")).DashboardPage,
            }),
          },
          {
            path: "wallets",
            lazy: async () => ({
              Component: (await import("./modules/app/features/wallets/WalletsPage.tsx")).WalletsPage,
            }),
          },
          {
            path: "wallets/:id",
            lazy: async () => ({
              Component: (await import("./modules/app/features/walletView/WalletViewPage.tsx")).WalletViewPage,
            }),
          },
          {
            path: "history",
            lazy: async () => ({
              Component: (await import("./modules/app/features/history/HistoryPage.tsx")).HistoryPage,
            }),
          },
          {
            path: "settings",
            lazy: async () => ({
              Component: (await import("./modules/app/features/settings/SettingsPage.tsx")).SettingsPage,
            }),
          },
          {
            path: "budgets",
            lazy: async () => ({
              Component: (await import("./modules/app/features/budgets/BudgetsPage.tsx")).BudgetsPage,
            }),
          },
          {
            path: "budgets/:id",
            lazy: async () => ({
              Component: (await import("./modules/app/features/budgetView/BudgetViewPage.tsx")).BudgetViewPage,
            }),
          },
        ],
      },
    ],
  },
  {
    path: "/auth",
    lazy: async () => ({
      Component: (await import("./modules/auth/AuthLayout.tsx")).AuthLayout,
    }),
    children: [
      {
        lazy: async () => ({
          Component: (await import("./modules/auth/guestRoute.tsx")).GuestRoute,
        }),
        children: [
          {
            path: "login",
            lazy: async () => ({
              Component: (await import("./modules/auth/features/login/LoginPage.tsx")).LoginPage,
            }),
          },
          {
            path: "register",
            lazy: async () => ({
              Component: (await import("./modules/auth/features/register/RegisterPage.tsx")).RegisterPage,
            }),
          },
          {
            path: "forgot-password",
            lazy: async () => ({
              Component: (await import("./modules/auth/features/forgotPassword/ForgotPasswordPage.tsx")).ForgotPasswordPage,
            }),
          },
          {
            path: "reset-password",
            lazy: async () => ({
              Component: (await import("./modules/auth/features/resetPassword/ResetPasswordPage.tsx")).ResetPasswordPage,
            }),
          },
          {
            path: "verify-account",
            lazy: async () => ({
              Component: (await import("./modules/auth/features/verifyAccount/VerifyAccountPage.tsx")).VerifyAccountPage,
            }),
          },
        ],
      },
      {
        path: "callback",
        lazy: async () => ({
          Component: (await import("./modules/auth/features/oauthCallback/OAuthCallbackPage.tsx")).OAuthCallbackPage,
        }),
        handle: { hideAuthChrome: true },
      },
    ],
  },
  {
    path: "*",
    lazy: async () => ({
      Component: (await import("./modules/404Page.tsx")).NotFoundPage,
    }),
  },
]);
