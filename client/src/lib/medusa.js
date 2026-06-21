const BASE = 'https://platform.axischems.com';
const PK = 'pk_fde1fbc5592e9d8f05bcd85706fc1cf1d39368530c7661e4914473abccc701f0';

const headers = {
  'Content-Type': 'application/json',
  'x-publishable-api-key': PK,
};

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `Medusa error ${res.status}`);
  }
  return res.json();
}

export async function getProducts(limit = 100) {
  const data = await req('GET', `/store/products?limit=${limit}&fields=*variants.prices`);
  return data.products || [];
}

export async function getRegions() {
  const data = await req('GET', '/store/regions');
  return data.regions || [];
}

export async function createCart(regionId, items = []) {
  const data = await req('POST', '/store/carts', {
    region_id: regionId,
    items,
  });
  return data.cart;
}

export async function addLineItem(cartId, variantId, quantity = 1) {
  const data = await req('POST', `/store/carts/${cartId}/line-items`, {
    variant_id: variantId,
    quantity,
  });
  return data.cart;
}

export async function removeLineItem(cartId, itemId) {
  const data = await req('DELETE', `/store/carts/${cartId}/line-items/${itemId}`);
  return data.cart;
}

export async function updateLineItem(cartId, itemId, quantity) {
  const data = await req('POST', `/store/carts/${cartId}/line-items/${itemId}`, { quantity });
  return data.cart;
}

export async function updateCart(cartId, updates) {
  const data = await req('POST', `/store/carts/${cartId}`, updates);
  return data.cart;
}

export async function initPaymentSession(cartId) {
  const data = await req('POST', `/store/carts/${cartId}/payment-sessions`);
  return data.cart;
}

export async function selectPaymentSession(cartId, providerId) {
  const data = await req('POST', `/store/carts/${cartId}/payment-session`, {
    provider_id: providerId,
  });
  return data.cart;
}

export async function completeCart(cartId) {
  const data = await req('POST', `/store/carts/${cartId}/complete`);
  return data;
}

export function formatPrice(amount, currencyCode = 'usd') {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(amount / 100);
}

export function cheapestPrice(variant) {
  if (!variant?.prices?.length) return null;
  const usd = variant.prices.find(p => p.currency_code === 'usd') || variant.prices[0];
  return usd ? { amount: usd.amount, currency: usd.currency_code } : null;
}
