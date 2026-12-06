/**
 * Requêtes GraphQL de l'API Storefront (vérifiées sur la doc 2026-10).
 * @inContext(country: FR, language: FR) : prix en euros pour la France,
 * contenus en français si la langue est activée dans la boutique.
 * Champs dépréciés évités : Cart.discountAllocations, Cart.estimatedCost,
 * Image.src / originalSrc.
 */

/** Largeurs servies par le CDN Shopify (srcset). */
export const IMAGE_WIDTHS = [400, 800, 1200] as const;

const IMAGE = `
  altText
  width
  height
  ${IMAGE_WIDTHS.map((w) => `w${w}: url(transform: { maxWidth: ${w}, preferredContentType: WEBP })`).join('\n  ')}
`;

const MONEY = `amount currencyCode`;

/** Une collection par handle : identité + handles des produits (paginés). */
export const COLLECTION_QUERY = `
query Collection($handle: String!, $cursor: String) @inContext(country: FR, language: FR) {
  collection(handle: $handle) {
    id
    handle
    title
    description
    seo { title description }
    image { ${IMAGE} }
    products(first: 100, after: $cursor) {
      nodes { handle }
      pageInfo { hasNextPage endCursor }
    }
  }
}`;

/** Suite des produits d'une collection (au-delà de 100). */
export const COLLECTION_PRODUCTS_QUERY = `
query CollectionProducts($handle: String!, $cursor: String) @inContext(country: FR, language: FR) {
  collection(handle: $handle) {
    products(first: 100, after: $cursor) {
      nodes { handle }
      pageInfo { hasNextPage endCursor }
    }
  }
}`;

const PRODUCT_FIELDS = `
  id
  handle
  title
  vendor
  productType
  description
  descriptionHtml
  availableForSale
  seo { title description }
  options { name optionValues { name } }
  images(first: 10) { nodes { ${IMAGE} } }
  variants(first: 50) {
    nodes {
      id
      title
      sku
      availableForSale
      price { ${MONEY} }
      compareAtPrice { ${MONEY} }
      selectedOptions { name value }
    }
  }
`;

export const PRODUCT_QUERY = `
query Product($handle: String!) @inContext(country: FR, language: FR) {
  product(handle: $handle) { ${PRODUCT_FIELDS} }
}`;

/** Rafraîchissement côté client : prix et disponibilité seulement. */
export const PRODUCT_AVAILABILITY_QUERY = `
query ProductAvailability($handle: String!) @inContext(country: FR, language: FR) {
  product(handle: $handle) {
    variants(first: 50) {
      nodes { id availableForSale price { ${MONEY} } compareAtPrice { ${MONEY} } }
    }
  }
}`;

const CART_FIELDS = `
  id
  checkoutUrl
  totalQuantity
  cost { subtotalAmount { ${MONEY} } }
  lines(first: 100) {
    nodes {
      id
      quantity
      cost { totalAmount { ${MONEY} } }
      merchandise {
        ... on ProductVariant {
          id
          title
          availableForSale
          image { altText url(transform: { maxWidth: 160, preferredContentType: WEBP }) }
          product { title handle }
        }
      }
    }
  }
`;

const CART_RESULT = `
  cart { ${CART_FIELDS} }
  userErrors { field message code }
  warnings { code message }
`;

export const CART_QUERY = `
query Cart($id: ID!) @inContext(country: FR, language: FR) {
  cart(id: $id) { ${CART_FIELDS} }
}`;

export const CART_CREATE = `
mutation CartCreate($lines: [CartLineInput!]) @inContext(country: FR, language: FR) {
  cartCreate(input: { lines: $lines, buyerIdentity: { countryCode: FR } }) { ${CART_RESULT} }
}`;

export const CART_LINES_ADD = `
mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) @inContext(country: FR, language: FR) {
  cartLinesAdd(cartId: $cartId, lines: $lines) { ${CART_RESULT} }
}`;

export const CART_LINES_UPDATE = `
mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) @inContext(country: FR, language: FR) {
  cartLinesUpdate(cartId: $cartId, lines: $lines) { ${CART_RESULT} }
}`;

export const CART_LINES_REMOVE = `
mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) @inContext(country: FR, language: FR) {
  cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { ${CART_RESULT} }
}`;
