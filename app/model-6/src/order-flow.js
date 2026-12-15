function createOrderFlow() {
  'use strict';

  const providers = ['clevart', 'talabat', 'keeta', 'other'];
  const providerNames = {clevart:'Clevart', talabat:'Talabat', keeta:'Keeta', other:'JSON'};
  const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(value);

  function normalize(input, core) {
    if (!input || input.schemaVersion !== 1 || !providers.includes(input.provider) || !identifier(input.orderId)) {
      throw Error('orderFormat');
    }
    if (input.mapId !== core.map.id) throw Error('orderMapMismatch');
    if (!Array.isArray(input.items) || !input.items.length || input.items.length > core.MAX_PRODUCTS) {
      throw Error('orderItemLimit');
    }
    const skus = new Set();
    const items = input.items.map(line => {
      if (!line || !identifier(line.sku) || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > core.MAX_QUANTITY) {
        throw Error('orderLineInvalid');
      }
      if (skus.has(line.sku)) throw Error('orderDuplicateSku');
      skus.add(line.sku);
      return {sku:line.sku, quantity:line.quantity};
    });
    const preferences = input.preferences === undefined ? {diet:'any', avoid:[]} : input.preferences;
    const knownAllergens = new Set(core.allergens.map(({id}) => id));
    if (!preferences || !['any','vegan','vegetarian'].includes(preferences.diet) || !Array.isArray(preferences.avoid) ||
        preferences.avoid.length > knownAllergens.size || preferences.avoid.some(id => !knownAllergens.has(id))) {
      throw Error('orderPreferencesInvalid');
    }
    return {
      schemaVersion:1, provider:input.provider, orderId:input.orderId, mapId:core.map.id,
      demo:input.demo === true, items, preferences:{diet:preferences.diet, avoid:[...new Set(preferences.avoid)]}
    };
  }

  function fromBasket(items, core, preferences, epochMs) {
    return normalize({schemaVersion:1, provider:'clevart', orderId:'CV-'+epochMs.toString(36).toUpperCase(),
      mapId:core.map.id, demo:core.dataset.provenance==='illustrative', preferences,
      items:items.map(({product,quantity}) => ({sku:product.id, quantity}))}, core);
  }

  function sample(provider, core) {
    const picks = provider === 'keeta' ? [['A','apples',2], ['B','rice',1], ['D','paper-towels',1]]
      : [['A','bananas',2], ['B','pasta',1], ['C','milk',1], ['D','dish-soap',1]];
    const items = picks.map(([zone, id, quantity]) => {
      const candidate = core.productById.get(id);
      const product = candidate?.zoneId === zone ? candidate : core.products.find(product => product.zoneId === zone);
      return {sku:product.id, quantity};
    });
    return normalize({schemaVersion:1, provider, orderId:provider === 'keeta' ? 'KT-DEMO-208' : 'TB-DEMO-104',
      mapId:core.map.id, demo:true, items}, core);
  }

  function summary(order, view, core) {
    if (!order) return null;
    const current = new Map(view.items.map(item => [item.product.id, item]));
    const unreachable = new Set(view.plan?.unreachable ?? []);
    const entries = order.items.map(line => {
      const product = core.productById.get(line.sku) ?? null;
      const entry = current.get(line.sku);
      const status = !product ? 'unmatched' : unreachable.has(line.sku) ? 'unreachable' : entry?.status ?? 'remaining';
      // Preferences describe food. Household products in an order can still be picked normally.
      const reviewFood = product && !core.isNonFood(product) &&
        !core.matchesFoodPreferences(product, order.preferences.diet, order.preferences.avoid);
      return {...line, product, status, checked:entry?.collected ?? 0, reviewFood:Boolean(reviewFood)};
    });
    const total = entries.reduce((sum, line) => sum + line.quantity, 0);
    const picked = entries.reduce((sum, line) => sum + line.checked, 0);
    const unmatched = entries.filter(line => line.status === 'unmatched').length;
    const unavailable = entries.filter(line => line.status === 'skipped' || line.status === 'unreachable').length;
    const phase = unmatched ? 'orderBlocked' : picked === total ? 'orderReady' :
      !view.started ? 'orderLoaded' : entries.some(line => line.status === 'remaining') ? 'orderPicking' : 'orderExceptions';
    return {entries,total,picked,unmatched,unavailable,phase};
  }

  return {normalize,fromBasket,sample,summary,providerNames};
}
