import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { subscriptionApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import { CheckCircle, Loader2, XCircle } from 'lucide-react';

export default function CheckoutSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { updateTier } = useAuthStore();
  const sessionId = searchParams.get('session_id');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  const { data, error } = useQuery({
    queryKey: ['checkout-session', sessionId],
    queryFn: () => subscriptionApi.verifySession(sessionId!),
    enabled: !!sessionId,
    retry: 3,
    retryDelay: 1000,
  });

  useEffect(() => {
    if (data) {
      if (data.status === 'complete') {
        updateTier(data.tier);
        setStatus('success');
        // Redirect to dashboard after 3 seconds
        setTimeout(() => navigate('/dashboard'), 3000);
      } else {
        setStatus('error');
      }
    }
    if (error) {
      setStatus('error');
    }
  }, [data, error, updateTier, navigate]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-fpl-green mx-auto mb-4 animate-spin" />
          <h1 className="text-2xl font-bold text-white mb-2">Processing your subscription...</h1>
          <p className="text-gray-400">Please wait while we confirm your payment.</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Something went wrong</h1>
          <p className="text-gray-400 mb-6">
            We couldn't verify your subscription. Please contact support if you were charged.
          </p>
          <button
            onClick={() => navigate('/subscription')}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-20 h-20 rounded-full bg-fpl-green/20 mx-auto mb-6 flex items-center justify-center">
          <CheckCircle className="w-12 h-12 text-fpl-green" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-2">Welcome to {data?.tier}!</h1>
        <p className="text-gray-400 mb-2">Your subscription is now active.</p>
        <p className="text-sm text-gray-500 mb-6">Redirecting to dashboard...</p>
        <div className="space-y-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary w-full"
          >
            Go to Dashboard
          </button>
          <button
            onClick={() => navigate('/subscription')}
            className="w-full py-2 px-4 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
          >
            View Subscription Details
          </button>
        </div>
      </div>
    </div>
  );
}
