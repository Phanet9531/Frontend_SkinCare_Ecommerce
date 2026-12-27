import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Input from '../components/forms/Input';
import Breadcrumbs from '../components/navigation/Breadcrumbs';
import { Mail, ArrowLeft, KeyRound, CheckCircle2, ArrowRight } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successInfo, setSuccessInfo] = useState(null);

  const { forgotPassword } = useAuth();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Please provide your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword({ email: email.trim() });
      setSuccessInfo({
        message: res.message || 'If an account exists, you will receive instructions by email.',
      });
      showToast('Recovery request received.', 'success');
    } catch (err) {
      setError(err.userMessage || 'Recovery is unavailable. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="garden-page min-h-screen py-8 sm:py-12 md:py-16">
      <div className="container max-w-md mx-auto px-4">
        <Breadcrumbs
          items={[
            { label: 'Client Sign In', link: '/login' },
            { label: 'Password Recovery' },
          ]}
        />

        <div className="botanical-panel rounded-3xl bg-white border border-line p-6 sm:p-9 shadow-xs">
          {/* Circular Key Icon Badge */}
          <div className="w-12 h-12 rounded-full bg-mint text-forest border border-forest/20 flex items-center justify-center mx-auto mb-4 shadow-2xs">
            <KeyRound size={20} strokeWidth={1.8} />
          </div>

          <div className="text-center mb-6">
            <h1 className="font-serif text-2xl sm:text-3xl font-normal text-pine mb-2">
              Password Recovery
            </h1>
            <p className="text-xs sm:text-sm text-body font-normal leading-relaxed">
              Enter your email to request a password reset link.
            </p>
          </div>

          {successInfo ? (
            <div className="text-center space-y-4">
              <div className="p-4 rounded-2xl bg-mint border border-forest/20 text-xs sm:text-sm text-pine leading-relaxed">
                <CheckCircle2 size={24} className="text-forest mx-auto mb-2" />
                <p className="font-semibold text-pine mb-1">Check your inbox</p>
                <p className="text-body">
                  {successInfo.message}
                </p>
              </div>

              <div className="pt-2">
                <Link
                  to="/login"
                  className="w-full py-3 px-6 rounded-full bg-pine hover:bg-forest text-white text-xs sm:text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-xs transition-all"
                >
                  <ArrowLeft size={15} />
                  <span>Return to Sign In</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-[#C55A48]/10 border border-[#C55A48]/20 text-[#C55A48] text-xs font-medium">
                  {error}
                </div>
              )}

              <Input
                label="Registered Email Address"
                name="email"
                type="email"
                required
                icon={Mail}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 rounded-full bg-pine hover:bg-forest text-white text-xs sm:text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <span>{loading ? 'Transmitting...' : 'Dispatch Reset Link'}</span>
                <ArrowRight size={15} />
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-forest hover:text-pine font-medium transition-colors"
                >
                  <ArrowLeft size={13} />
                  <span>Back to Client Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
