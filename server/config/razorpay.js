import Razorpay from 'razorpay';
import env from './env.js';

export function getRazorpayModeStatus() {
  const keyId = env.RAZORPAY_KEY_ID || '';
  const hasKeys = Boolean(keyId && env.RAZORPAY_KEY_SECRET);
  const mode = !hasKeys
    ? 'unconfigured'
    : keyId.startsWith('rzp_live_')
      ? 'live'
      : keyId.startsWith('rzp_test_')
        ? 'test'
        : 'custom';

  return {
    configured: hasKeys,
    mode,
    webhookConfigured: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
  };
}

export const getRazorpayClient = () => {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    return null;
  }

  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
};
