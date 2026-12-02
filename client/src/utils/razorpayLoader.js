const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let loadPromise = null;

export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay));
      existing.addEventListener('error', () => {
        loadPromise = null;
        reject(new Error('Failed to load Razorpay Checkout script.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        loadPromise = null;
        reject(new Error('Razorpay Checkout SDK unavailable after script load.'));
      }
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Unable to load Razorpay Checkout script. Check your network connection.'));
    };
    document.body.appendChild(script);
  });

  return loadPromise;
}
