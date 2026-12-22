
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/auth.api';
import forgotPasswordImg from '../../assets/forget_password.jpg';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Get reset token from the URL
  const token = searchParams.get('token') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError('');
    setMessage('');

    // Check reset token
    if (!token) {
      setError('Invalid or expired reset link. Please request a new one.');
      return;
    }

    // Check password
    if (!password || !confirmPassword) {
      setError('Please enter and confirm your new password.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await resetPassword(token, password, confirmPassword);

      setMessage('Password reset successfully! Redirecting to login...');

      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to reset password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-lg flex flex-col md:flex-row overflow-hidden">

        {/* Left - Illustration */}
        <div className="w-full md:w-1/2 bg-gray-50 flex items-center justify-center p-8">
          <img
            src={forgotPasswordImg}
            alt="Reset password illustration"
            className="w-full max-w-xs object-contain"
          />
        </div>

        {/* Right - Form */}
        <div className="w-full md:w-1/2 p-10 flex flex-col justify-center">

          <h1 className="text-4xl font-bold text-gray-900 leading-tight mb-3">
            Reset <br /> Your Password?
          </h1>

          <p className="text-sm text-gray-400 mb-6">
            Please enter your new password below.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* New Password */}
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="Please enter new password"
                className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                placeholder="Please confirm new password"
                className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white"
              />
            </div>

            {/* Success Message */}
            {message && (
              <div className="flex items-center gap-2 bg-green-50 text-green-600 text-sm px-4 py-2.5 rounded-lg">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                {message}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 text-red-500 text-sm px-4 py-2.5 rounded-lg">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0v4a1 1 0 102 0V6a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                {error}
              </div>
            )}

            {/* Confirm Button */}
            <button
              type="submit"
              disabled={loading || !token}
              className="w-full py-3 text-base font-medium text-white bg-blue-400 hover:bg-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed rounded-2xl transition-colors duration-200"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z"
                    />
                  </svg>
                  Resetting...
                </span>
              ) : (
                'Confirm'
              )}
            </button>

          </form>
        </div>

      </div>
    </div>
  );
};

export default ResetPassword;
