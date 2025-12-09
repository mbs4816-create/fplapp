import { useNavigate } from 'react-router-dom';
import { XCircle, ArrowLeft } from 'lucide-react';

export default function CheckoutCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-full bg-gray-700 mx-auto mb-6 flex items-center justify-center">
          <XCircle className="w-12 h-12 text-gray-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Payment Cancelled</h1>
        <p className="text-gray-400 mb-6">
          Your payment was cancelled. No charges have been made to your account.
        </p>
        <div className="space-y-3">
          <button
            onClick={() => navigate('/subscription')}
            className="btn-primary w-full"
          >
            View Plans
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-2 px-4 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        </div>
        <p className="text-sm text-gray-500 mt-6">
          Have questions? <a href="mailto:support@fplapp.com" className="text-fpl-green hover:underline">Contact support</a>
        </p>
      </div>
    </div>
  );
}
