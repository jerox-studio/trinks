import React from 'react';
import type { PageRoute } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { IconArrowRight, IconSecurity } from '../components/icons/KinetixIcons.tsx';

interface AuthPageProps {
  initialMode?: 'signin' | 'signup' | 'forgot' | 'reset';
  returnToCart?: boolean;
  onNavigate: (r: PageRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ returnToCart = false, onNavigate }) => {
  const { user, isAdmin, signingIn, authError, signInWithGoogle, signOut } = useAuth();

  const handleGoogleSignIn = async () => {
    const signedIn = await signInWithGoogle();
    if (signedIn) {
      if (returnToCart) {
        onNavigate({ page: 'cart' });
      } else {
        onNavigate({ page: 'account' });
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-24 min-h-[72vh] flex items-center justify-center">
      <div className="w-full max-w-md bg-[#0d0d10] text-white border border-black/15 rounded-[12px] p-8 sm:p-10 space-y-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)]">
        <div className="space-y-2">
          <p className="text-xs font-mono-tech tracking-[0.12em] uppercase text-[#ff6214]">
            KINETIX Account
          </p>
          <h1 className="font-display text-4xl font-bold text-white leading-[0.98]">
            {user ? 'Signed In' : 'Sign in to purchase'}
          </h1>
          <p className="text-sm text-white/65 leading-relaxed">
            {user
              ? 'Your verified account is active. You can place orders, track build status, and manage your delivery profile.'
              : 'Verified Google Sign-In is required to submit real orders, save delivery details, and track shipment updates.'}
          </p>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-[8px] bg-[#17181d] border border-white/10 space-y-1">
              <p className="text-sm font-semibold text-white">{user.displayName || 'KINETIX Rider'}</p>
              <p className="text-xs font-mono-tech text-white/60 break-all">{user.email}</p>
              {isAdmin && (
                <p className="text-[11px] font-mono-tech text-[#ff6214] pt-1">
                  Studio Admin Access Active
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => onNavigate(returnToCart ? { page: 'cart' } : { page: 'account' })}
                className="w-full py-3 bg-[#ff6214] text-[#0a0a0c] hover:bg-[#ff7a33] text-sm font-semibold rounded-full cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>{returnToCart ? 'Return to Checkout' : 'Open My Account'}</span>
                <IconArrowRight size={15} />
              </button>

              {isAdmin && (
                <button
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="w-full py-3 border border-[#ff6214]/60 text-[#ff6214] hover:bg-[#ff6214]/10 text-sm font-semibold rounded-full cursor-pointer transition-colors"
                >
                  Open Admin Panel
                </button>
              )}

              <button
                onClick={() => void signOut()}
                className="w-full py-2.5 border border-white/15 text-white/75 hover:text-white hover:border-white/35 text-xs font-medium rounded-full cursor-pointer transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={signingIn}
              className="w-full py-3.5 px-5 bg-white text-[#0a0a0c] hover:bg-neutral-100 text-sm font-semibold rounded-full cursor-pointer disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-3"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{signingIn ? 'Connecting…' : 'Continue with Google'}</span>
            </button>

            {authError && (
              <div className="p-3.5 border border-red-500/40 bg-red-950/50 text-red-200 text-xs rounded-[8px] leading-relaxed">
                {authError}
              </div>
            )}

            <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-white/60 leading-relaxed">
              <div className="flex items-center gap-2 text-white font-medium">
                <IconSecurity size={14} className="text-[#ff6214]" />
                <span>Verified Checkout Protection</span>
              </div>
              <p>
                Every order is tied to your verified account, priced authoritatively on the server,
                and routed directly to our Zurich fulfillment desk.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
