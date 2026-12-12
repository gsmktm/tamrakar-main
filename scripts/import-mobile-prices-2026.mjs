#!/usr/bin/env node
/**
 * Import Mobile Prices 2026 - Nepal
 * Imports the comprehensive mobile price list into catalog_products table
 * Run: node scripts/import-mobile-prices-2026.mjs
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://tvgmnjuexdgtgtqhrjok.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseKey) {
  console.error('❌ Missing Supabase key. Set SUPABASE_SERVICE_ROLE_KEY or VITE_SUPABASE_PUBLISHABLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ============================================
// MOBILE PRICE DATA 2026 - NEPAL (Samsung)
// ============================================

const mobilePriceData = [
  { brand: 'Samsung', model: 'Galaxy A07', variant: '4+64GB', price: 25499, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A07', variant: '4+128GB', price: 29499, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A07', variant: '6+128GB', price: 33499, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A07s', variant: '4+64GB', price: 30499, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy A08', variant: '4+64GB', price: 34499, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy A08', variant: '4+128GB', price: 40999, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy A08', variant: '6+128GB', price: 47999, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy M17', variant: '6+128GB', price: 43999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A17', variant: '6+128GB', price: 44999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A17', variant: '8+128GB', price: 48999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A17', variant: '8+256GB', price: 56999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy A27', variant: '6+128GB', price: 55999, category: 'Smartphones', altPrice: 61999 },
  { brand: 'Samsung', model: 'Galaxy A27', variant: '8+256GB', price: 69999, category: 'Smartphones', altPrice: 81999 },
  { brand: 'Samsung', model: 'Galaxy A37', variant: '8+128GB', price: 64999, category: 'Smartphones', altPrice: 74999 },
  { brand: 'Samsung', model: 'Galaxy A37', variant: '8+256GB', price: 72999, category: 'Smartphones', altPrice: 86999 },
  { brand: 'Samsung', model: 'Galaxy A37', variant: '12+256GB', price: 79999, category: 'Smartphones', altPrice: 96999 },
  { brand: 'Samsung', model: 'Galaxy A57', variant: '8+256GB', price: 84999, category: 'Smartphones', altPrice: 96999 },
  { brand: 'Samsung', model: 'Galaxy A57', variant: '12+256GB', price: 89999, category: 'Smartphones', altPrice: 107999 },
  { brand: 'Samsung', model: 'Galaxy S26 FE', variant: '8+256GB', price: 119999, category: 'Smartphones', altPrice: 124999, isNew: true },
  { brand: 'Samsung', model: 'Galaxy S25 Ultra', variant: '12+256GB', price: 184999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy S26', variant: '12GB+256GB', price: 133999, category: 'Smartphones', altPrice: 139999 },
  { brand: 'Samsung', model: 'Galaxy S26+', variant: '12GB+256GB', price: 182999, category: 'Smartphones', altPrice: 159999 },
  { brand: 'Samsung', model: 'Galaxy S26 Ultra', variant: '12+256GB', price: 212999, category: 'Smartphones', altPrice: 224999 },
  { brand: 'Samsung', model: 'Galaxy S26 Ultra', variant: '12+512GB', price: 242999, category: 'Smartphones', altPrice: 259999 },
  { brand: 'Samsung', model: 'Galaxy S26 Ultra', variant: '16+1TB', price: 293999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy Z Flip 7', variant: '12+256GB', price: 154999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy Z Flip 8', variant: '12+256GB', price: 194999, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy Z Fold 7', variant: '12+256GB', price: 259999, category: 'Smartphones' },
  { brand: 'Samsung', model: 'Galaxy Z Fold 8', variant: '12+256GB', price: 274999, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy Z Fold 8 Ultra', variant: '12+256GB', price: 299999, category: 'Smartphones', isNew: true },
  { brand: 'Samsung', model: 'Galaxy Z Fold 8 Ultra', variant: '12+512GB', price: 339999, category: 'Smartphones', isNew: true },
  // ========== APPLE ==========
  { brand: 'Apple', model: 'iPhone 15', variant: '128GB', price: 127499, category: 'Smartphones', altPrice: 145999 },
  { brand: 'Apple', model: 'iPhone 17', variant: '256GB', price: 173499, category: 'Smartphones', altPrice: 185599 },
  { brand: 'Apple', model: 'iPhone 18 Pro', variant: '256GB', price: 259900, category: 'Smartphones', altPrice: 252500, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro', variant: '512GB', price: 301900, category: 'Smartphones', altPrice: 293899, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro', variant: '1TB', price: 386900, category: 'Smartphones', altPrice: 376500, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro', variant: '2TB', price: 513900, category: 'Smartphones', altPrice: 500500, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro Max', variant: '256GB', price: 279900, category: 'Smartphones', altPrice: 272900, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro Max', variant: '512GB', price: 322900, category: 'Smartphones', altPrice: 314500, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro Max', variant: '1TB', price: 407900, category: 'Smartphones', altPrice: 397500, isNew: true },
  { brand: 'Apple', model: 'iPhone 18 Pro Max', variant: '2TB', price: 534900, category: 'Smartphones', altPrice: 521500, isNew: true },
  { brand: 'Apple', model: 'iPhone Duo', variant: '256GB', price: 430900, category: 'Smartphones', altPrice: 419500, isNew: true },
  { brand: 'Apple', model: 'iPhone Duo', variant: '512GB', price: 472900, category: 'Smartphones', altPrice: 461000, isNew: true },
  { brand: 'Apple', model: 'iPhone Duo', variant: '1TB', price: 557900, category: 'Smartphones', altPrice: 543500, isNew: true },
  { brand: 'Apple', model: 'iPhone Duo', variant: '2TB', price: 684900, category: 'Smartphones', altPrice: 667900, isNew: true },
// ========== XIAOMI ==========
  { brand: 'Xiaomi', model: 'Redmi A7', variant: '3+64GB', price: 20499, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi A7 Pro', variant: '4+64GB', price: 21499, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi A7 Pro', variant: '4+128GB', price: 23999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi 17', variant: '4+128GB', price: 27999, category: 'Smartphones', altPrice: 32499 },
  { brand: 'Xiaomi', model: 'Redmi 17', variant: '6+128GB', price: 33999, category: 'Smartphones', altPrice: 37999 },
  { brand: 'Xiaomi', model: 'Redmi 17 5G', variant: '4+128GB', price: 33999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi 17 5G', variant: '4+256GB', price: 37999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi 17 5G', variant: '6+256GB', price: 41999, category: 'Smartphones', altPrice: 45999 },
  { brand: 'Xiaomi', model: 'Redmi Note 17 4G', variant: '6+128GB', price: 42999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 4G', variant: '8+256GB', price: 47999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 5G', variant: '6+128GB', price: 47999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 5G', variant: '8+256GB', price: 52999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 Pro 5G', variant: '8+256GB', price: 57999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 Pro 5G', variant: '12+256GB', price: 64999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 Pro Max 5G', variant: '8+256GB', price: 69999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Redmi Note 17 Pro Max 5G', variant: '12+256GB', price: 79999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Xiaomi 17T', variant: '12+256GB', price: 92999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Xiaomi 17T', variant: '12+512GB', price: 99999, category: 'Smartphones' },
  { brand: 'Xiaomi', model: 'Xiaomi 17 Ultra', variant: '16+512GB', price: 199999, category: 'Smartphones' },
// ========== HONOR ==========
  { brand: 'Honor', model: 'HONOR CHOICE T10', variant: '3+32GB', price: 16499, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'HONOR CHOICE T10', variant: '4+64GB', price: 19499, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor Play10', variant: '3+64GB', price: 17499, category: 'Smartphones', altPrice: 20999 },
  { brand: 'Honor', model: 'Honor Play10', variant: '4+128GB', price: 19999, category: 'Smartphones', altPrice: 22999 },
  { brand: 'Honor', model: 'Honor X5c', variant: '4+64GB', price: 20499, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X5c Plus', variant: '4+128GB', price: 22499, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X6c', variant: '6+128GB', price: 23499, category: 'Smartphones', altPrice: 26999 },
  { brand: 'Honor', model: 'Honor X6c', variant: '6+256GB', price: 25499, category: 'Smartphones', altPrice: 28999 },
  { brand: 'Honor', model: 'Honor X5d', variant: '4+64GB', price: 25499, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor X5d Plus', variant: '4+128GB', price: 28999, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor X6d', variant: '4+128GB', price: 29999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X6e', variant: '4+128GB', price: 32999, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor X6e', variant: '4+256GB', price: 34999, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor X7d', variant: '8+256GB', price: 33999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X7e', variant: '6+256GB', price: 39999, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor X8d', variant: '8+128GB', price: 39999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X8d', variant: '8+256GB', price: 43999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X7e Plus', variant: '6+256GB', price: 50999, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor X9d', variant: '8+256GB', price: 54999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor X9d', variant: '12+256GB', price: 59999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor 600 Lite', variant: '8+256GB', price: 59999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor 600', variant: '8+256GB', price: 84999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor 600', variant: '12+256GB', price: 89999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor 600 Pro', variant: '12+256GB', price: 129999, category: 'Smartphones' },
  { brand: 'Honor', model: 'Honor 600 Pro', variant: '12+512GB', price: 149999, category: 'Smartphones', isNew: true },
  { brand: 'Honor', model: 'Honor Magic 8 Pro', variant: '12+512GB', price: 199999, category: 'Smartphones', altPrice: 179999 },
  { brand: 'Honor', model: 'Honor Magic V5', variant: '16+512GB', price: 266999, category: 'Smartphones' },
// ========== OPPO ==========
  { brand: 'OPPO', model: 'OPPO A6c', variant: '4+64GB', price: 24999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6c', variant: '4+128GB', price: 30999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6X', variant: '4+128GB', price: 27999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6X', variant: '6+128GB', price: 32499, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6X', variant: '6+256GB', price: 34999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6k 4G', variant: '6+128GB', price: 38999, category: 'Smartphones', isNew: true },
  { brand: 'OPPO', model: 'OPPO A6k 4G', variant: '6+256GB', price: 43999, category: 'Smartphones', isNew: true },
  { brand: 'OPPO', model: 'OPPO A6', variant: '8+128GB', price: 40999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6', variant: '8+256GB', price: 46999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6 Pro', variant: '8+256GB', price: 51999, category: 'Smartphones' },
  { brand: 'OPPO', model: 'OPPO A6s Pro', variant: '8+256GB', price: 56999, category: 'Smartphones', isNew: true },
  { brand: 'OPPO', model: 'OPPO Reno 16F', variant: '8+256GB', price: 89999, category: 'Smartphones', isNew: true },
  { brand: 'OPPO', model: 'OPPO Reno 16', variant: '12+256GB', price: 109999, category: 'Smartphones', isNew: true },
  { brand: 'OPPO', model: 'OPPO Find X10', variant: '12+512GB', price: 219999, category: 'Smartphones', isNew: true },
  { brand: 'OPPO', model: 'OPPO Find X10 Pro Max', variant: '16+512GB', price: 269999, category: 'Smartphones', isNew: true },

  // ========== POCO ==========
  { brand: 'POCO', model: 'POCO M8s', variant: '6+128GB', price: 39999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO M8s', variant: '8+256GB', price: 46999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO M8 Pro', variant: '8+256GB', price: 58999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO X8 Pro', variant: '8+256GB', price: 69999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO X8 Pro', variant: '12+512GB', price: 76999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO X8 Pro Max', variant: '12+256GB', price: 94999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO X8 Pro Max', variant: '12+512GB', price: 104999, category: 'Smartphones' },
  { brand: 'POCO', model: 'POCO F8 Pro', variant: '12+512GB', price: 104999, category: 'Smartphones' },
// ========== VIVO ==========
  { brand: 'Vivo', model: 'Vivo Y05e', variant: '4+64GB', price: 19999, category: 'Smartphones', altPrice: 21499, isNew: true },
  { brand: 'Vivo', model: 'Vivo Y05', variant: '4+64GB', price: 21999, category: 'Smartphones', altPrice: 24999 },
  { brand: 'Vivo', model: 'Vivo Y05', variant: '4+128GB', price: 24999, category: 'Smartphones', altPrice: 28499 },
  { brand: 'Vivo', model: 'Vivo Y11d', variant: '4+128GB', price: 27999, category: 'Smartphones', altPrice: 33999 },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '4+128GB', price: 32999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '6+128GB', price: 37999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '8+128GB', price: 43999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '8+256GB', price: 51999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y32', variant: '4+128GB', price: 39999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y32', variant: '6+128GB', price: 45999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y32', variant: '6+256GB', price: 52999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y21 5G', variant: '6+128GB', price: 40999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y500', variant: '8+128GB', price: 54999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y500', variant: '8+256GB', price: 61999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V70 FE', variant: '8+256GB', price: 62999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V70 FE', variant: '12+256GB', price: 72999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V80 Lite 5G', variant: '8+128GB', price: 63999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V80 Lite 5G', variant: '8+256GB', price: 73999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V70 5G', variant: '8+256GB', price: 84999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V70 5G', variant: '12+256GB', price: 102999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V70 5G', variant: '12+512GB', price: 122999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V80', variant: '8+256GB', price: 108999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V80', variant: '8+512GB', price: 133999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo X300 Pro', variant: '16+512GB', price: 179999, category: 'Smartphones', altPrice: 199999 },

  // ========== NOTHING ==========
  { brand: 'Nothing', model: 'Nothing Phone (3a) Lite', variant: '8+128GB', price: 43999, category: 'Smartphones', altPrice: 54999 },
  { brand: 'Nothing', model: 'Nothing Phone (4b)', variant: '8+128GB', price: 64999, category: 'Smartphones', altPrice: 70999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a)', variant: '8+128GB', price: 69999, category: 'Smartphones', altPrice: 81999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a)', variant: '8+256GB', price: 79999, category: 'Smartphones', altPrice: 89999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a)', variant: '12+256GB', price: 83999, category: 'Smartphones', altPrice: 96999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a) Pro', variant: '12+256GB', price: 99999, category: 'Smartphones', altPrice: 109999 },
  { brand: 'Nothing', model: 'Nothing Phone (3)', variant: '16+512GB', price: 99999, category: 'Smartphones', altPrice: 109999 },

  // ========== ONEPLUS ==========
  { brand: 'OnePlus', model: 'OnePlus Nord CE 5', variant: '8+256GB', price: 53999, category: 'Smartphones', altPrice: 59999 },
  { brand: 'OnePlus', model: 'OnePlus Nord CE 6', variant: '8+256GB', price: 74999, category: 'Smartphones', isNew: true },
  { brand: 'OnePlus', model: 'OnePlus Nord 6', variant: '8+256GB', price: 89999, category: 'Smartphones', altPrice: 99999 },
  { brand: 'OnePlus', model: 'OnePlus Nord 6', variant: '12+256GB', price: 100999, category: 'Smartphones', altPrice: 109999 },
  { brand: 'OnePlus', model: 'OnePlus 15R', variant: '12+256GB', price: 98499, category: 'Smartphones' },
  { brand: 'OnePlus', model: 'OnePlus 15R', variant: '12+512GB', price: 106999, category: 'Smartphones' },
  { brand: 'OnePlus', model: 'OnePlus 13s', variant: '16+512GB', price: 119999, category: 'Smartphones', isNew: true },
  { brand: 'OnePlus', model: 'OnePlus 15', variant: '16+512GB', price: 169999, category: 'Smartphones', altPrice: 189999 },
// ========== INFINIX ==========
  { brand: 'Infinix', model: 'Infinix Smart 20', variant: '4+64GB', price: 19999, category: 'Smartphones', altPrice: 21999 },
  { brand: 'Infinix', model: 'Infinix Smart 20', variant: '4+128GB', price: 21999, category: 'Smartphones', altPrice: 23999 },
  { brand: 'Infinix', model: 'Infinix Hot 70', variant: '6+128GB', price: 31999, category: 'Smartphones', altPrice: 33999 },
  { brand: 'Infinix', model: 'Infinix Hot 70', variant: '8+128GB', price: 34999, category: 'Smartphones', altPrice: 36999 },
  { brand: 'Infinix', model: 'Infinix GT 30', variant: '8+256GB', price: 46999, category: 'Smartphones' },
  { brand: 'Infinix', model: 'Infinix GT 30 Pro', variant: '8+256GB', price: 65999, category: 'Smartphones', isGamingKit: true },
  { brand: 'Infinix', model: 'Infinix GT 30 Pro', variant: '12+256GB', price: 69999, category: 'Smartphones', isGamingKit: true },
  { brand: 'Infinix', model: 'Infinix Note Edge', variant: '6+128GB', price: 38999, category: 'Smartphones', altPrice: 41999 },
  { brand: 'Infinix', model: 'Infinix Note Edge', variant: '8+128GB', price: 41999, category: 'Smartphones', altPrice: 43999 },
  { brand: 'Infinix', model: 'Infinix Note Edge', variant: '8+256GB', price: 47999, category: 'Smartphones' },
  { brand: 'Infinix', model: 'Infinix Hot 70 Pro', variant: '8+128GB', price: 52999, category: 'Smartphones', isNew: true },
  { brand: 'Infinix', model: 'Infinix Hot 70 Pro', variant: '8+256GB', price: 56999, category: 'Smartphones', isNew: true },
// ========== VIVO ==========
  { brand: 'Vivo', model: 'Vivo Y05e', variant: '4+64GB', price: 19999, category: 'Smartphones', altPrice: 21499, isNew: true },
  { brand: 'Vivo', model: 'Vivo Y05', variant: '4+64GB', price: 21999, category: 'Smartphones', altPrice: 24999 },
  { brand: 'Vivo', model: 'Vivo Y05', variant: '4+128GB', price: 24999, category: 'Smartphones', altPrice: 28499 },
  { brand: 'Vivo', model: 'Vivo Y11d', variant: '4+128GB', price: 27999, category: 'Smartphones', altPrice: 33999 },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '4+128GB', price: 32999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '6+128GB', price: 37999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '8+128GB', price: 43999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y31d', variant: '8+256GB', price: 51999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y32', variant: '4+128GB', price: 39999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y32', variant: '6+128GB', price: 45999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y32', variant: '6+256GB', price: 52999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y21 5G', variant: '6+128GB', price: 40999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo Y500', variant: '8+128GB', price: 54999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo Y500', variant: '8+256GB', price: 61999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V70 FE', variant: '8+256GB', price: 62999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V70 FE', variant: '12+256GB', price: 72999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V80 Lite 5G', variant: '8+128GB', price: 63999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V80 Lite 5G', variant: '8+256GB', price: 73999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V70 5G', variant: '8+256GB', price: 84999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V70 5G', variant: '12+256GB', price: 102999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V70 5G', variant: '12+512GB', price: 122999, category: 'Smartphones' },
  { brand: 'Vivo', model: 'Vivo V80', variant: '8+256GB', price: 108999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo V80', variant: '8+512GB', price: 133999, category: 'Smartphones', isNew: true },
  { brand: 'Vivo', model: 'Vivo X300 Pro', variant: '16+512GB', price: 179999, category: 'Smartphones', altPrice: 199999 },

  // ========== NOTHING ==========
  { brand: 'Nothing', model: 'Nothing Phone (3a) Lite', variant: '8+128GB', price: 43999, category: 'Smartphones', altPrice: 54999 },
  { brand: 'Nothing', model: 'Nothing Phone (4b)', variant: '8+128GB', price: 64999, category: 'Smartphones', altPrice: 70999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a)', variant: '8+128GB', price: 69999, category: 'Smartphones', altPrice: 81999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a)', variant: '8+256GB', price: 79999, category: 'Smartphones', altPrice: 89999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a)', variant: '12+256GB', price: 83999, category: 'Smartphones', altPrice: 96999 },
  { brand: 'Nothing', model: 'Nothing Phone (4a) Pro', variant: '12+256GB', price: 99999, category: 'Smartphones', altPrice: 109999 },
  { brand: 'Nothing', model: 'Nothing Phone (3)', variant: '16+512GB', price: 99999, category: 'Smartphones', altPrice: 109999 },

  // ========== ONEPLUS ==========
  { brand: 'OnePlus', model: 'OnePlus Nord CE 5', variant: '8+256GB', price: 53999, category: 'Smartphones', altPrice: 59999 },
  { brand: 'OnePlus', model: 'OnePlus Nord CE 6', variant: '8+256GB', price: 74999, category: 'Smartphones', isNew: true },
  { brand: 'OnePlus', model: 'OnePlus Nord 6', variant: '8+256GB', price: 89999, category: 'Smartphones', altPrice: 99999 },
  { brand: 'OnePlus', model: 'OnePlus Nord 6', variant: '12+256GB', price: 100999, category: 'Smartphones', altPrice: 109999 },
  { brand: 'OnePlus', model: 'OnePlus 15R', variant: '12+256GB', price: 98499, category: 'Smartphones' },
  { brand: 'OnePlus', model: 'OnePlus 15R', variant: '12+512GB', price: 106999, category: 'Smartphones' },
  { brand: 'OnePlus', model: 'OnePlus 13s', variant: '16+512GB', price: 119999, category: 'Smartphones', isNew: true },
  { brand: 'OnePlus', model: 'OnePlus 15', variant: '16+512GB', price: 169999, category: 'Smartphones', altPrice: 189999 },
  { brand: 'Infinix', model: 'Infinix Note 60', variant: '8+128GB', price: 45999, category: 'Smartphones', altPrice: 54999 },
  { brand: 'Infinix', model: 'Infinix Note 60', variant: '8+256GB', price: 51999, category: 'Smartphones', altPrice: 59999 },
  { brand: 'Infinix', model: 'Infinix Note 60 Pro', variant: '8+256GB', price: 59999, category: 'Smartphones', altPrice: 62999 },
  { brand: 'Infinix', model: 'Infinix Note 60 Pro', variant: '12+256GB', price: 66999, category: 'Smartphones', altPrice: 69999 },
  { brand: 'Infinix', model: 'Infinix GT 50 Pro', variant: '12+256GB', price: 84999, category: 'Smartphones', isNew: true },

  // ========== REALME ==========
  { brand: 'Realme', model: 'Realme Note 80', variant: '4+64GB', price: 23999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme C100i', variant: '4+128GB', price: 28999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme P4x', variant: '4+128GB', price: 33999, category: 'Smartphones', isNew: true },
  { brand: 'Realme', model: 'Realme P4 Lite', variant: '4+128GB', price: 31999, category: 'Smartphones', isNew: true },
  { brand: 'Realme', model: 'Realme C100x', variant: '4+256GB', price: 35999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme C85', variant: '8+256GB', price: 39999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme C85 5G', variant: '8+128GB', price: 39999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme C85 5G', variant: '8+256GB', price: 44999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme C85 Pro', variant: '8+128GB', price: 36999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme P4', variant: '8+256GB', price: 45999, category: 'Smartphones', isNew: true },
  { brand: 'Realme', model: 'Realme 16', variant: '8+256GB', price: 64999, category: 'Smartphones', isNew: true },
  { brand: 'Realme', model: 'Realme P3 Ultra', variant: '12+256GB', price: 65999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme P4 Power', variant: '12+256GB', price: 76999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme GT8 Pro', variant: '16+512GB', price: 149999, category: 'Smartphones' },
  { brand: 'Realme', model: 'Realme GT8 Pro (Aston Martin Edition)', variant: '16+512GB', price: 159999, category: 'Smartphones' },

  // ========== MOTOROLA ==========
  { brand: 'Motorola', model: 'Moto G06 Power', variant: '4+64GB', price: 24999, category: 'Smartphones', altPrice: '26499/31999' },
  { brand: 'Motorola', model: 'Motorola Edge 70 Fusion', variant: '12+256GB', price: 69999, category: 'Smartphones', altPrice: 79999 },
  { brand: 'Motorola', model: 'Motorola Edge 70 Fusion', variant: '12+512GB', price: 79999, category: 'Smartphones', altPrice: 89999 },
// ========== ZTE / NUBIA ==========
  { brand: 'ZTE', model: 'ZTE A37e', variant: '3+64GB', price: 15999, category: 'Smartphones', isNew: true },
  { brand: 'ZTE', model: 'Nubia A36', variant: '4+64GB', price: 15999, category: 'Smartphones', altPrice: 18999 },
  { brand: 'ZTE', model: 'Nubia A56', variant: '4+128GB', price: 16999, category: 'Smartphones', altPrice: 19999 },
  { brand: 'ZTE', model: 'Nubia A57', variant: '4+64GB', price: 19999, category: 'Smartphones' },
  { brand: 'ZTE', model: 'Nubia A57', variant: '4+128GB', price: 24999, category: 'Smartphones', altPrice: 24499 },
  { brand: 'ZTE', model: 'Nubia A77', variant: '4+128GB', price: 25999, category: 'Smartphones', altPrice: 25499 },
  { brand: 'ZTE', model: 'Nubia V80 Max', variant: '8+128GB', price: 29499, category: 'Smartphones' },
  { brand: 'ZTE', model: 'Nubia V80 Max', variant: '8+256GB', price: 31499, category: 'Smartphones' },
  { brand: 'ZTE', model: 'Nubia V80 Design', variant: '8+128GB', price: 29999, category: 'Smartphones' },
  { brand: 'ZTE', model: 'Nubia V80 Design', variant: '8/256GB', price: 32499, category: 'Smartphones' },
  { brand: 'ZTE', model: 'ZTE Nubia Neo 3 5G', variant: '8/256GB', price: 40999, category: 'Smartphones', isNew: true },
  { brand: 'ZTE', model: 'Nubia Neo 5', variant: '8+256GB', price: 55999, category: 'Smartphones', isNew: true },
  { brand: 'ZTE', model: 'Nubia Neo 5 GT', variant: '12+256GB', price: 77999, category: 'Smartphones', isNew: true },
  { brand: 'ZTE', model: 'Nubia Neo 5 GT Liquid Cooling Edition', variant: '12+256GB', price: 87999, category: 'Smartphones', isNew: true },

  // ========== AI+ ==========
  { brand: 'Ai+', model: 'Ai+ Pulse 2', variant: '4+64GB', price: 19999, category: 'Smartphones', isNew: true },
  { brand: 'Ai+', model: 'Ai+ Pulse 2', variant: '6+128GB', price: 23999, category: 'Smartphones', altPrice: 25999 },
  { brand: 'Ai+', model: 'Ai+ Nova 2 5G', variant: '4+64GB', price: 22999, category: 'Smartphones', isNew: true },
  { brand: 'Ai+', model: 'Ai+ Nova 2 5G', variant: '6+128GB', price: 26999, category: 'Smartphones', altPrice: 28499, isNew: true },

  // ========== TECNO ==========
  { brand: 'Tecno', model: 'Spark Go 3', variant: '4+64GB', price: 21999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Spark Go 3', variant: '4+128GB', price: 25999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Spark 30', variant: '8+256GB', price: 29999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Spark 50', variant: '4+128GB', price: 29999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Spark 50', variant: '6+128GB', price: 32999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Spark 40 Pro', variant: '8+256GB', price: 33999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Pova 6', variant: '12+256GB', price: 44990, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Spark 50 Pro', variant: '6+128GB', price: 47999, category: 'Smartphones', isNew: true },
  { brand: 'Tecno', model: 'Pova Curve 2 5G', variant: '8+256GB', price: 52999, category: 'Smartphones' },
  { brand: 'Tecno', model: 'Pova 8', variant: '8+128GB', price: 59999, category: 'Smartphones', isNew: true },
  { brand: 'Tecno', model: 'Camon Slim', variant: '8+256GB', price: 65999, category: 'Smartphones', isNew: true },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function generateSlug(brand, model, variant) {
  return `${brand} ${model} ${variant}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function parseRamStorage(variant) {
  const m = variant.match(/(\d+)\s*\+\s*(\d+)(GB|TB)/i);
  if (m) return { ram: `${m[1]}GB`, storage: `${m[2]}${m[3]}` };
  return { ram: null, storage: null };
}

async function importMobilePrices() {
  console.log('🚀 Starting mobile price import...');
  console.log(`📦 Total products: ${mobilePriceData.length}`);

  let successCount = 0;
  let errorCount = 0;

  for (const item of mobilePriceData) {
    try {
      const { ram, storage } = parseRamStorage(item.variant);
      const slug = generateSlug(item.brand, item.model, item.variant);

      const { data: existing } = await supabase
        .from('catalog_products')
        .select('id')
        .eq('slug', slug)
        .maybeSingle();

      const productData = {
        name: `${item.brand} ${item.model} ${item.variant}`,
        slug,
        brand_id: null,
        brand: item.brand,
        model: item.model,
        variant: item.variant,
        ram,
        storage,
        price_npr: item.price,
        market_price: item.altPrice || item.price,
        category: item.category,
        is_price_list_item: true,
        is_active: true,
        is_new: item.isNew || false,
        release_year: 2026,
        specs_json: {
          brand: item.brand,
          model: item.model,
          variant: item.variant,
          ram,
          storage,
          isNew: item.isNew || false,
          altPrice: item.altPrice,
          isGamingKit: item.isGamingKit || false,
        },
      };

      if (existing) {
        const { error } = await supabase
          .from('catalog_products')
          .update(productData)
          .eq('id', existing.id);
        if (error) throw error;
        console.log(`✅ Updated: ${item.brand} ${item.model} ${item.variant} - NPR ${item.price.toLocaleString()}`);
      } else {
        const { error } = await supabase
          .from('catalog_products')
          .insert(productData);
        if (error) throw error;
        console.log(`✨ Inserted: ${item.brand} ${item.model} ${item.variant} - NPR ${item.price.toLocaleString()}`);
      }

      successCount++;
      await new Promise(r => setTimeout(r, 30));

    } catch (error) {
      errorCount++;
      console.error(`❌ Failed: ${item.brand} ${item.model} ${item.variant} - ${error.message}`);
    }
  }

  console.log('\n📊 Import Summary:');
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${errorCount}`);
  console.log('\n✅ Import complete');
}
importMobilePrices().catch(console.error);