// Loads Stripe.js from Stripe's CDN once (required by Stripe for PCI compliance).
let promise;

export function loadStripe(publishableKey) {
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      if (window.Stripe) return resolve(window.Stripe);
      const script = document.createElement("script");
      script.src = "https://js.stripe.com/v3/";
      script.async = true;
      script.onload = () => resolve(window.Stripe);
      script.onerror = () => {
        promise = undefined;
        reject(new Error("Could not load the secure payment form. Please check your connection."));
      };
      document.head.appendChild(script);
    });
  }
  return promise.then((Stripe) => Stripe(publishableKey));
}
