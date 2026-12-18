-- Nepal mobile buying-price list supplied 2026-12-18.
-- Full-stack sync: brands -> phone_models -> phone_variants -> phone_variant_prices
-- (master tables used by staffadmin PriceListManager / MobileMasterManager / ModelHub),
-- device_models -> device_variants (valuation bridge), and catalog_products
-- (public /mobile-price listing). Idempotent: safe to re-run.
-- Price convention: first amount = current best buying price, second = previous.

CREATE TEMP TABLE _mobile_prices_20261218 (
  brand_slug TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  model_base TEXT NOT NULL,
  model_slug TEXT NOT NULL,
  catalog_name TEXT NOT NULL,
  catalog_slug TEXT NOT NULL,
  ram TEXT,
  storage TEXT,
  price INTEGER NOT NULL,
  old_price INTEGER
) ON COMMIT DROP;

INSERT INTO _mobile_prices_20261218
  (brand_slug, brand_name, model_base, model_slug, catalog_name, catalog_slug, ram, storage, price, old_price)
VALUES
('samsung', 'Samsung', 'Galaxy A07', 'samsung-galaxy-a07', 'Samsung Galaxy A07 (4+64GB)', 'samsung-galaxy-a07-4-plus64gb', '4GB', '64GB', 25499, NULL),
('samsung', 'Samsung', 'Galaxy A07', 'samsung-galaxy-a07', 'Samsung Galaxy A07 (4+128GB)', 'samsung-galaxy-a07-4-plus128gb', '4GB', '128GB', 29499, NULL),
('samsung', 'Samsung', 'Galaxy A07', 'samsung-galaxy-a07', 'Samsung Galaxy A07 (6+128GB)', 'samsung-galaxy-a07-6-plus128gb', '6GB', '128GB', 33499, NULL),
('samsung', 'Samsung', 'Galaxy A07s', 'samsung-galaxy-a07s', 'Samsung Galaxy A07s (4+64GB)', 'samsung-galaxy-a07s-4-plus64gb', '4GB', '64GB', 30499, NULL),
('samsung', 'Samsung', 'Galaxy A08', 'samsung-galaxy-a08', 'Samsung Galaxy A08 (4+64GB)', 'samsung-galaxy-a08-4-plus64gb', '4GB', '64GB', 34499, NULL),
('samsung', 'Samsung', 'Galaxy A08', 'samsung-galaxy-a08', 'Samsung Galaxy A08 (4+128GB)', 'samsung-galaxy-a08-4-plus128gb', '4GB', '128GB', 40999, NULL),
('samsung', 'Samsung', 'Galaxy A08', 'samsung-galaxy-a08', 'Samsung Galaxy A08 (6+128GB)', 'samsung-galaxy-a08-6-plus128gb', '6GB', '128GB', 47999, NULL),
('samsung', 'Samsung', 'Galaxy M17', 'samsung-galaxy-m17', 'Samsung Galaxy M17 (6+128GB)', 'samsung-galaxy-m17-6-plus128gb', '6GB', '128GB', 43999, NULL),
('samsung', 'Samsung', 'Galaxy A17', 'samsung-galaxy-a17', 'Samsung Galaxy A17 (6+128GB)', 'samsung-galaxy-a17-6-plus128gb', '6GB', '128GB', 44999, NULL),
('samsung', 'Samsung', 'Galaxy A17', 'samsung-galaxy-a17', 'Samsung Galaxy A17 (8+128GB)', 'samsung-galaxy-a17-8-plus128gb', '8GB', '128GB', 48999, NULL),
('samsung', 'Samsung', 'Galaxy A17', 'samsung-galaxy-a17', 'Samsung Galaxy A17 (8+256GB)', 'samsung-galaxy-a17-8-plus256gb', '8GB', '256GB', 56999, NULL),
('samsung', 'Samsung', 'Galaxy A27', 'samsung-galaxy-a27', 'Samsung Galaxy A27 (6+128GB)', 'samsung-galaxy-a27-6-plus128gb', '6GB', '128GB', 55999, 61999),
('samsung', 'Samsung', 'Galaxy A27', 'samsung-galaxy-a27', 'Samsung Galaxy A27 (8+256GB)', 'samsung-galaxy-a27-8-plus256gb', '8GB', '256GB', 69999, 81999),
('samsung', 'Samsung', 'Galaxy A37', 'samsung-galaxy-a37', 'Samsung Galaxy A37 (8+128GB)', 'samsung-galaxy-a37-8-plus128gb', '8GB', '128GB', 64999, 74999),
('samsung', 'Samsung', 'Galaxy A37', 'samsung-galaxy-a37', 'Samsung Galaxy A37 (8+256GB)', 'samsung-galaxy-a37-8-plus256gb', '8GB', '256GB', 72999, 86999),
('samsung', 'Samsung', 'Galaxy A37', 'samsung-galaxy-a37', 'Samsung Galaxy A37 (12+256GB)', 'samsung-galaxy-a37-12-plus256gb', '12GB', '256GB', 79999, 96999),
('samsung', 'Samsung', 'Galaxy A57', 'samsung-galaxy-a57', 'Samsung Galaxy A57 (8+256GB)', 'samsung-galaxy-a57-8-plus256gb', '8GB', '256GB', 84999, 96999),
('samsung', 'Samsung', 'Galaxy A57', 'samsung-galaxy-a57', 'Samsung Galaxy A57 (12+256GB)', 'samsung-galaxy-a57-12-plus256gb', '12GB', '256GB', 89999, 107999),
('samsung', 'Samsung', 'Galaxy S26 FE', 'samsung-galaxy-s26-fe', 'Samsung Galaxy S26 FE (8+256GB)', 'samsung-galaxy-s26-fe-8-plus256gb', '8GB', '256GB', 119999, 124999),
('samsung', 'Samsung', 'Galaxy S25 Ultra', 'samsung-galaxy-s25-ultra', 'Samsung Galaxy S25 Ultra (12+256GB)', 'samsung-galaxy-s25-ultra-12-plus256gb', '12GB', '256GB', 184999, NULL),
('samsung', 'Samsung', 'Galaxy S26', 'samsung-galaxy-s26', 'Samsung Galaxy S26 (12GB + 256GB)', 'samsung-galaxy-s26-12gb-plus-256gb', '12GB', '256GB', 139999, 169999),
('samsung', 'Samsung', 'Galaxy S26+', 'samsung-galaxy-s26-plus', 'Samsung Galaxy S26+ (12GB + 256GB)', 'samsung-galaxy-s26-plus-12gb-plus-256gb', '12GB', '256GB', 182999, 159999),
('samsung', 'Samsung', 'Galaxy S26 Ultra', 'samsung-galaxy-s26-ultra', 'Samsung Galaxy S26 Ultra (12+256GB)', 'samsung-galaxy-s26-ultra-12-plus256gb', '12GB', '256GB', 254999, 244999),
('samsung', 'Samsung', 'Galaxy S26 Ultra', 'samsung-galaxy-s26-ultra', 'Samsung Galaxy S26 Ultra (12+512GB)', 'samsung-galaxy-s26-ultra-12-plus512gb', '12GB', '512GB', 242999, 259999),
('samsung', 'Samsung', 'Galaxy S26 Ultra', 'samsung-galaxy-s26-ultra', 'Samsung Galaxy S26 Ultra (16+1TB)', 'samsung-galaxy-s26-ultra-16-plus1tb', '16GB', '1TB', 293999, NULL),
('samsung', 'Samsung', 'Galaxy Z Flip 7', 'samsung-galaxy-z-flip-7', 'Samsung Galaxy Z Flip 7 (12+256GB)', 'samsung-galaxy-z-flip-7-12-plus256gb', '12GB', '256GB', 154999, NULL),
('samsung', 'Samsung', 'Galaxy Z Flip 8', 'samsung-galaxy-z-flip-8', 'Samsung Galaxy Z Flip 8 (12+256GB)', 'samsung-galaxy-z-flip-8-12-plus256gb', '12GB', '256GB', 194999, NULL),
('samsung', 'Samsung', 'Galaxy Z Fold 7', 'samsung-galaxy-z-fold-7', 'Samsung Galaxy Z Fold 7 (12+256GB)', 'samsung-galaxy-z-fold-7-12-plus256gb', '12GB', '256GB', 259999, NULL),
('samsung', 'Samsung', 'Galaxy Z Fold 8', 'samsung-galaxy-z-fold-8', 'Samsung Galaxy Z Fold 8 (12+256GB)', 'samsung-galaxy-z-fold-8-12-plus256gb', '12GB', '256GB', 274999, NULL),
('samsung', 'Samsung', 'Galaxy Z Fold 8 Ultra', 'samsung-galaxy-z-fold-8-ultra', 'Samsung Galaxy Z Fold 8 Ultra (12+256GB)', 'samsung-galaxy-z-fold-8-ultra-12-plus256gb', '12GB', '256GB', 299999, NULL),
('samsung', 'Samsung', 'Galaxy Z Fold 8 Ultra', 'samsung-galaxy-z-fold-8-ultra', 'Samsung Galaxy Z Fold 8 Ultra (12+512GB)', 'samsung-galaxy-z-fold-8-ultra-12-plus512gb', '12GB', '512GB', 339999, NULL),
('apple', 'Apple', 'iPhone 15', 'apple-iphone-15', 'Apple iPhone 15 (128GB)', 'apple-iphone-15-128gb', NULL, '128GB', 127499, 145999),
('apple', 'Apple', 'iPhone 17', 'apple-iphone-17', 'Apple iPhone 17 (256GB)', 'apple-iphone-17-256gb', NULL, '256GB', 173499, 185599),
('apple', 'Apple', 'iPhone 18 Pro', 'apple-iphone-18-pro', 'Apple iPhone 18 Pro (256GB)', 'apple-iphone-18-pro-256gb', NULL, '256GB', 259900, 252500),
('apple', 'Apple', 'iPhone 18 Pro', 'apple-iphone-18-pro', 'Apple iPhone 18 Pro (512GB)', 'apple-iphone-18-pro-512gb', NULL, '512GB', 301900, 293899),
('apple', 'Apple', 'iPhone 18 Pro', 'apple-iphone-18-pro', 'Apple iPhone 18 Pro (1TB)', 'apple-iphone-18-pro-1tb', NULL, '1TB', 386900, 376500),
('apple', 'Apple', 'iPhone 18 Pro', 'apple-iphone-18-pro', 'Apple iPhone 18 Pro (2TB)', 'apple-iphone-18-pro-2tb', NULL, '2TB', 513900, 500500),
('apple', 'Apple', 'iPhone 18 Pro Max', 'apple-iphone-18-pro-max', 'Apple iPhone 18 Pro Max (256GB)', 'apple-iphone-18-pro-max-256gb', NULL, '256GB', 279900, 272900),
('apple', 'Apple', 'iPhone 18 Pro Max', 'apple-iphone-18-pro-max', 'Apple iPhone 18 Pro Max (512GB)', 'apple-iphone-18-pro-max-512gb', NULL, '512GB', 322900, 314500),
('apple', 'Apple', 'iPhone 18 Pro Max', 'apple-iphone-18-pro-max', 'Apple iPhone 18 Pro Max (1TB)', 'apple-iphone-18-pro-max-1tb', NULL, '1TB', 407900, 397500),
('apple', 'Apple', 'iPhone 18 Pro Max', 'apple-iphone-18-pro-max', 'Apple iPhone 18 Pro Max (2TB)', 'apple-iphone-18-pro-max-2tb', NULL, '2TB', 534900, 521500),
('apple', 'Apple', 'iPhone Duo', 'apple-iphone-duo', 'Apple iPhone Duo (256GB)', 'apple-iphone-duo-256gb', NULL, '256GB', 430900, 419500),
('apple', 'Apple', 'iPhone Duo', 'apple-iphone-duo', 'Apple iPhone Duo (512GB)', 'apple-iphone-duo-512gb', NULL, '512GB', 472900, 461000),
('apple', 'Apple', 'iPhone Duo', 'apple-iphone-duo', 'Apple iPhone Duo (1TB)', 'apple-iphone-duo-1tb', NULL, '1TB', 557900, 543500),
('apple', 'Apple', 'iPhone Duo', 'apple-iphone-duo', 'Apple iPhone Duo (2TB)', 'apple-iphone-duo-2tb', NULL, '2TB', 684900, 667900),
('xiaomi', 'Xiaomi', 'Redmi A7', 'xiaomi-redmi-a7', 'Xiaomi Redmi A7 (3+64GB)', 'xiaomi-redmi-a7-3-plus64gb', '3GB', '64GB', 20499, NULL),
('xiaomi', 'Xiaomi', 'Redmi A7 Pro', 'xiaomi-redmi-a7-pro', 'Xiaomi Redmi A7 Pro (4+64GB)', 'xiaomi-redmi-a7-pro-4-plus64gb', '4GB', '64GB', 21499, NULL),
('xiaomi', 'Xiaomi', 'Redmi A7 Pro', 'xiaomi-redmi-a7-pro', 'Xiaomi Redmi A7 Pro (4+128GB)', 'xiaomi-redmi-a7-pro-4-plus128gb', '4GB', '128GB', 23999, NULL),
('xiaomi', 'Xiaomi', 'Redmi 17', 'xiaomi-redmi-17', 'Xiaomi Redmi 17 (4+128GB)', 'xiaomi-redmi-17-4-plus128gb', '4GB', '128GB', 27999, 32499),
('xiaomi', 'Xiaomi', 'Redmi 17', 'xiaomi-redmi-17', 'Xiaomi Redmi 17 (6+128GB)', 'xiaomi-redmi-17-6-plus128gb', '6GB', '128GB', 33999, 37999),
('xiaomi', 'Xiaomi', 'Redmi 17 5G', 'xiaomi-redmi-17-5g', 'Xiaomi Redmi 17 5G (4+128GB)', 'xiaomi-redmi-17-5g-4-plus128gb', '4GB', '128GB', 33999, NULL),
('xiaomi', 'Xiaomi', 'Redmi 17 5G', 'xiaomi-redmi-17-5g', 'Xiaomi Redmi 17 5G (4+256GB)', 'xiaomi-redmi-17-5g-4-plus256gb', '4GB', '256GB', 37999, NULL),
('xiaomi', 'Xiaomi', 'Redmi 17 5G', 'xiaomi-redmi-17-5g', 'Xiaomi Redmi 17 5G (6+256GB)', 'xiaomi-redmi-17-5g-6-plus256gb', '6GB', '256GB', 41999, 45999),
('xiaomi', 'Xiaomi', 'Redmi Note 17 4G', 'xiaomi-redmi-note-17-4g', 'Xiaomi Redmi Note 17 4G (6+128GB)', 'xiaomi-redmi-note-17-4g-6-plus128gb', '6GB', '128GB', 42999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 4G', 'xiaomi-redmi-note-17-4g', 'Xiaomi Redmi Note 17 4G (8+256GB)', 'xiaomi-redmi-note-17-4g-8-plus256gb', '8GB', '256GB', 47999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 5G', 'xiaomi-redmi-note-17-5g', 'Xiaomi Redmi Note 17 5G (6+128GB)', 'xiaomi-redmi-note-17-5g-6-plus128gb', '6GB', '128GB', 47999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 5G', 'xiaomi-redmi-note-17-5g', 'Xiaomi Redmi Note 17 5G (8+256GB)', 'xiaomi-redmi-note-17-5g-8-plus256gb', '8GB', '256GB', 52999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 Pro 5G', 'xiaomi-redmi-note-17-pro-5g', 'Xiaomi Redmi Note 17 Pro 5G (8+256GB)', 'xiaomi-redmi-note-17-pro-5g-8-plus256gb', '8GB', '256GB', 57999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 Pro 5G', 'xiaomi-redmi-note-17-pro-5g', 'Xiaomi Redmi Note 17 Pro 5G (12+256GB)', 'xiaomi-redmi-note-17-pro-5g-12-plus256gb', '12GB', '256GB', 64999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 Pro Max 5G', 'xiaomi-redmi-note-17-pro-max-5g', 'Xiaomi Redmi Note 17 Pro Max 5G (8+256GB)', 'xiaomi-redmi-note-17-pro-max-5g-8-plus256gb', '8GB', '256GB', 69999, NULL),
('xiaomi', 'Xiaomi', 'Redmi Note 17 Pro Max 5G', 'xiaomi-redmi-note-17-pro-max-5g', 'Xiaomi Redmi Note 17 Pro Max 5G (12+256GB)', 'xiaomi-redmi-note-17-pro-max-5g-12-plus256gb', '12GB', '256GB', 79999, NULL),
('xiaomi', 'Xiaomi', 'Xiaomi 17T', 'xiaomi-xiaomi-17t', 'Xiaomi 17T (12+256GB)', 'xiaomi-17t-12-plus256gb', '12GB', '256GB', 92999, NULL),
('xiaomi', 'Xiaomi', 'Xiaomi 17T', 'xiaomi-xiaomi-17t', 'Xiaomi 17T (12+512GB)', 'xiaomi-17t-12-plus512gb', '12GB', '512GB', 99999, NULL),
('xiaomi', 'Xiaomi', 'Xiaomi 17 Ultra', 'xiaomi-xiaomi-17-ultra', 'Xiaomi 17 Ultra (16+512GB)', 'xiaomi-17-ultra-16-plus512gb', '16GB', '512GB', 199999, NULL),
('xiaomi', 'Xiaomi', 'Xiaomi 18 Pro Max', 'xiaomi-xiaomi-18-pro-max', 'Xiaomi 18 Pro Max (12+512GB)', 'xiaomi-18-pro-max-12-plus512gb', '12GB', '512GB', 249999, NULL),
('honor', 'Honor', 'HONOR CHOICE T10', 'honor-honor-choice-t10', 'HONOR CHOICE T10 (3+32GB)', 'honor-choice-t10-3-plus32gb', '3GB', '32GB', 16499, NULL),
('honor', 'Honor', 'HONOR CHOICE T10', 'honor-honor-choice-t10', 'HONOR CHOICE T10 (4+64GB)', 'honor-choice-t10-4-plus64gb', '4GB', '64GB', 19499, NULL),
('honor', 'Honor', 'Honor Play10', 'honor-honor-play10', 'Honor Play10 (3+64GB)', 'honor-play10-3-plus64gb', '3GB', '64GB', 17499, 20999),
('honor', 'Honor', 'Honor Play10', 'honor-honor-play10', 'Honor Play10 (4+128GB)', 'honor-play10-4-plus128gb', '4GB', '128GB', 19999, 22999),
('honor', 'Honor', 'Honor X5c', 'honor-honor-x5c', 'Honor X5c (4+64GB)', 'honor-x5c-4-plus64gb', '4GB', '64GB', 20499, NULL),
('honor', 'Honor', 'Honor X5c Plus', 'honor-honor-x5c-plus', 'Honor X5c Plus (4+128GB)', 'honor-x5c-plus-4-plus128gb', '4GB', '128GB', 22499, NULL),
('honor', 'Honor', 'Honor X6c', 'honor-honor-x6c', 'Honor X6c (6+128GB)', 'honor-x6c-6-plus128gb', '6GB', '128GB', 23499, 26999),
('honor', 'Honor', 'Honor X6c', 'honor-honor-x6c', 'Honor X6c (6+256GB)', 'honor-x6c-6-plus256gb', '6GB', '256GB', 25499, 28999),
('honor', 'Honor', 'Honor X5d', 'honor-honor-x5d', 'Honor X5d (4+64GB)', 'honor-x5d-4-plus64gb', '4GB', '64GB', 25499, NULL),
('honor', 'Honor', 'Honor X5d Plus', 'honor-honor-x5d-plus', 'Honor X5d Plus (4+128GB)', 'honor-x5d-plus-4-plus128gb', '4GB', '128GB', 28999, NULL),
('honor', 'Honor', 'Honor X6d', 'honor-honor-x6d', 'Honor X6d (4+128GB)', 'honor-x6d-4-plus128gb', '4GB', '128GB', 29999, NULL),
('honor', 'Honor', 'Honor X6e', 'honor-honor-x6e', 'Honor X6e (4+128GB)', 'honor-x6e-4-plus128gb', '4GB', '128GB', 32999, NULL),
('honor', 'Honor', 'Honor X6e', 'honor-honor-x6e', 'Honor X6e (4+256GB)', 'honor-x6e-4-plus256gb', '4GB', '256GB', 34999, NULL),
('honor', 'Honor', 'Honor X7d', 'honor-honor-x7d', 'Honor X7d (8+256GB)', 'honor-x7d-8-plus256gb', '8GB', '256GB', 33999, NULL),
('honor', 'Honor', 'Honor X7e', 'honor-honor-x7e', 'Honor X7e (6+256GB)', 'honor-x7e-6-plus256gb', '6GB', '256GB', 39999, NULL),
('honor', 'Honor', 'Honor X8d', 'honor-honor-x8d', 'Honor X8d (8+128GB)', 'honor-x8d-8-plus128gb', '8GB', '128GB', 39999, NULL),
('honor', 'Honor', 'Honor X8d', 'honor-honor-x8d', 'Honor X8d (8+256GB)', 'honor-x8d-8-plus256gb', '8GB', '256GB', 43999, NULL),
('honor', 'Honor', 'Honor X7e Plus', 'honor-honor-x7e-plus', 'Honor X7e Plus (6+256GB)', 'honor-x7e-plus-6-plus256gb', '6GB', '256GB', 50999, NULL),
('honor', 'Honor', 'Honor X9d', 'honor-honor-x9d', 'Honor X9d (12+256GB)', 'honor-x9d-12-plus256gb', '12GB', '256GB', 59999, 74999),
('honor', 'Honor', 'Honor 600 Lite', 'honor-honor-600-lite', 'Honor 600 Lite (8+256GB)', 'honor-600-lite-8-plus256gb', '8GB', '256GB', 59999, NULL),
('honor', 'Honor', 'Honor 600', 'honor-honor-600', 'Honor 600 (8+256GB)', 'honor-600-8-plus256gb', '8GB', '256GB', 84999, NULL),
('honor', 'Honor', 'Honor 600', 'honor-honor-600', 'Honor 600 (12+256GB)', 'honor-600-12-plus256gb', '12GB', '256GB', 89999, NULL),
('honor', 'Honor', 'Honor 600 Pro', 'honor-honor-600-pro', 'Honor 600 Pro (12+256GB)', 'honor-600-pro-12-plus256gb', '12GB', '256GB', 129999, NULL),
('honor', 'Honor', 'Honor 600 Pro', 'honor-honor-600-pro', 'Honor 600 Pro (12+512GB)', 'honor-600-pro-12-plus512gb', '12GB', '512GB', 149999, NULL),
('honor', 'Honor', 'Honor Magic 8 Pro', 'honor-honor-magic-8-pro', 'Honor Magic 8 Pro (12+512GB)', 'honor-magic-8-pro-12-plus512gb', '12GB', '512GB', 199999, 179999),
('honor', 'Honor', 'Honor Magic V5', 'honor-honor-magic-v5', 'Honor Magic V5 (16+512GB)', 'honor-magic-v5-16-plus512gb', '16GB', '512GB', 266999, NULL),
('oppo', 'OPPO', 'OPPO A6c', 'oppo-oppo-a6c', 'OPPO A6c (4+64GB)', 'oppo-a6c-4-plus64gb', '4GB', '64GB', 24999, NULL),
('oppo', 'OPPO', 'OPPO A6c', 'oppo-oppo-a6c', 'OPPO A6c (4+128GB)', 'oppo-a6c-4-plus128gb', '4GB', '128GB', 30999, NULL),
('oppo', 'OPPO', 'OPPO A6X', 'oppo-oppo-a6x', 'OPPO A6X (4+128GB)', 'oppo-a6x-4-plus128gb', '4GB', '128GB', 27999, NULL),
('oppo', 'OPPO', 'OPPO A6X', 'oppo-oppo-a6x', 'OPPO A6X (6+128GB)', 'oppo-a6x-6-plus128gb', '6GB', '128GB', 32499, NULL),
('oppo', 'OPPO', 'OPPO A6X', 'oppo-oppo-a6x', 'OPPO A6X (6+256GB)', 'oppo-a6x-6-plus256gb', '6GB', '256GB', 34999, NULL),
('oppo', 'OPPO', 'OPPO A6k 4G', 'oppo-oppo-a6k-4g', 'OPPO A6k 4G (6+128GB)', 'oppo-a6k-4g-6-plus128gb', '6GB', '128GB', 38999, NULL),
('oppo', 'OPPO', 'OPPO A6k 4G', 'oppo-oppo-a6k-4g', 'OPPO A6k 4G (6+256GB)', 'oppo-a6k-4g-6-plus256gb', '6GB', '256GB', 43999, NULL),
('oppo', 'OPPO', 'OPPO A6', 'oppo-oppo-a6', 'OPPO A6 (8+128GB)', 'oppo-a6-8-plus128gb', '8GB', '128GB', 40999, NULL),
('oppo', 'OPPO', 'OPPO A6', 'oppo-oppo-a6', 'OPPO A6 (8+256GB)', 'oppo-a6-8-plus256gb', '8GB', '256GB', 46999, NULL),
('oppo', 'OPPO', 'OPPO A6 Pro', 'oppo-oppo-a6-pro', 'OPPO A6 Pro (8+256GB)', 'oppo-a6-pro-8-plus256gb', '8GB', '256GB', 51999, NULL),
('oppo', 'OPPO', 'OPPO A6s Pro', 'oppo-oppo-a6s-pro', 'OPPO A6s Pro (8+256GB)', 'oppo-a6s-pro-8-plus256gb', '8GB', '256GB', 56999, NULL),
('oppo', 'OPPO', 'OPPO Reno 16F', 'oppo-oppo-reno-16f', 'OPPO Reno 16F (8+256GB)', 'oppo-reno-16f-8-plus256gb', '8GB', '256GB', 89999, NULL),
('oppo', 'OPPO', 'OPPO Reno 16', 'oppo-oppo-reno-16', 'OPPO Reno 16 (12+256GB)', 'oppo-reno-16-12-plus256gb', '12GB', '256GB', 109999, NULL),
('oppo', 'OPPO', 'OPPO Find X10', 'oppo-oppo-find-x10', 'OPPO Find X10 (12+512GB)', 'oppo-find-x10-12-plus512gb', '12GB', '512GB', 219999, NULL),
('oppo', 'OPPO', 'OPPO Find X10 Pro Max', 'oppo-oppo-find-x10-pro-max', 'OPPO Find X10 Pro Max (16+512GB)', 'oppo-find-x10-pro-max-16-plus512gb', '16GB', '512GB', 269999, NULL),
('poco', 'POCO', 'POCO M8s', 'poco-poco-m8s', 'POCO M8s (6+128GB)', 'poco-m8s-6-plus128gb', '6GB', '128GB', 39999, NULL),
('poco', 'POCO', 'POCO M8s', 'poco-poco-m8s', 'POCO M8s (8+256GB)', 'poco-m8s-8-plus256gb', '8GB', '256GB', 46999, NULL),
('poco', 'POCO', 'POCO M8 Pro', 'poco-poco-m8-pro', 'POCO M8 Pro (8+256GB)', 'poco-m8-pro-8-plus256gb', '8GB', '256GB', 58999, NULL),
('poco', 'POCO', 'POCO X8 Pro', 'poco-poco-x8-pro', 'POCO X8 Pro (8+256GB)', 'poco-x8-pro-8-plus256gb', '8GB', '256GB', 69999, NULL),
('poco', 'POCO', 'POCO X8 Pro', 'poco-poco-x8-pro', 'POCO X8 Pro (12+512GB)', 'poco-x8-pro-12-plus512gb', '12GB', '512GB', 76999, NULL),
('poco', 'POCO', 'POCO X8 Pro Max', 'poco-poco-x8-pro-max', 'POCO X8 Pro Max (12+256GB)', 'poco-x8-pro-max-12-plus256gb', '12GB', '256GB', 94999, NULL),
('poco', 'POCO', 'POCO X8 Pro Max', 'poco-poco-x8-pro-max', 'POCO X8 Pro Max (12+512GB)', 'poco-x8-pro-max-12-plus512gb', '12GB', '512GB', 104999, NULL),
('poco', 'POCO', 'POCO F8 Pro', 'poco-poco-f8-pro', 'POCO F8 Pro (12+512GB)', 'poco-f8-pro-12-plus512gb', '12GB', '512GB', 104999, NULL),
('vivo', 'Vivo', 'Vivo Y05e', 'vivo-vivo-y05e', 'Vivo Y05e (4+64GB)', 'vivo-y05e-4-plus64gb', '4GB', '64GB', 19999, 21499),
('vivo', 'Vivo', 'Vivo Y05', 'vivo-vivo-y05', 'Vivo Y05 (4+64GB)', 'vivo-y05-4-plus64gb', '4GB', '64GB', 21999, 24999),
('vivo', 'Vivo', 'Vivo Y05', 'vivo-vivo-y05', 'Vivo Y05 (4+128GB)', 'vivo-y05-4-plus128gb', '4GB', '128GB', 24999, 28499),
('vivo', 'Vivo', 'Vivo Y11d', 'vivo-vivo-y11d', 'Vivo Y11d (4+128GB)', 'vivo-y11d-4-plus128gb', '4GB', '128GB', 27999, 33999),
('vivo', 'Vivo', 'Vivo Y31d', 'vivo-vivo-y31d', 'Vivo Y31d (4+128GB)', 'vivo-y31d-4-plus128gb', '4GB', '128GB', 32999, NULL),
('vivo', 'Vivo', 'Vivo Y31d', 'vivo-vivo-y31d', 'Vivo Y31d (6+128GB)', 'vivo-y31d-6-plus128gb', '6GB', '128GB', 37999, NULL),
('vivo', 'Vivo', 'Vivo Y31d', 'vivo-vivo-y31d', 'Vivo Y31d (8+128GB)', 'vivo-y31d-8-plus128gb', '8GB', '128GB', 43999, NULL),
('vivo', 'Vivo', 'Vivo Y31d', 'vivo-vivo-y31d', 'Vivo Y31d (8+256GB)', 'vivo-y31d-8-plus256gb', '8GB', '256GB', 51999, NULL),
('vivo', 'Vivo', 'Vivo Y32', 'vivo-vivo-y32', 'Vivo Y32 (4+128GB)', 'vivo-y32-4-plus128gb', '4GB', '128GB', 39999, NULL),
('vivo', 'Vivo', 'Vivo Y32', 'vivo-vivo-y32', 'Vivo Y32 (6+128GB)', 'vivo-y32-6-plus128gb', '6GB', '128GB', 45999, NULL),
('vivo', 'Vivo', 'Vivo Y32', 'vivo-vivo-y32', 'Vivo Y32 (6+256GB)', 'vivo-y32-6-plus256gb', '6GB', '256GB', 52999, NULL),
('vivo', 'Vivo', 'Vivo Y21 5G', 'vivo-vivo-y21-5g', 'Vivo Y21 5G (6/128GB)', 'vivo-y21-5g-6-128gb', '6GB', '128GB', 40999, NULL),
('vivo', 'Vivo', 'Vivo Y500', 'vivo-vivo-y500', 'Vivo Y500 (8+128GB)', 'vivo-y500-8-plus128gb', '8GB', '128GB', 54999, NULL),
('vivo', 'Vivo', 'Vivo Y500', 'vivo-vivo-y500', 'Vivo Y500 (8+256GB)', 'vivo-y500-8-plus256gb', '8GB', '256GB', 61999, NULL),
('vivo', 'Vivo', 'Vivo V70 FE', 'vivo-vivo-v70-fe', 'Vivo V70 FE (8+256GB)', 'vivo-v70-fe-8-plus256gb', '8GB', '256GB', 62999, NULL),
('vivo', 'Vivo', 'Vivo V70 FE', 'vivo-vivo-v70-fe', 'Vivo V70 FE (12+256GB)', 'vivo-v70-fe-12-plus256gb', '12GB', '256GB', 72999, NULL),
('vivo', 'Vivo', 'Vivo V80 Lite 5G', 'vivo-vivo-v80-lite-5g', 'Vivo V80 Lite 5G (8+128GB)', 'vivo-v80-lite-5g-8-plus128gb', '8GB', '128GB', 63999, NULL),
('vivo', 'Vivo', 'Vivo V80 Lite 5G', 'vivo-vivo-v80-lite-5g', 'Vivo V80 Lite 5G (8+256GB)', 'vivo-v80-lite-5g-8-plus256gb', '8GB', '256GB', 73999, NULL),
('vivo', 'Vivo', 'Vivo V70 5G', 'vivo-vivo-v70-5g', 'Vivo V70 5G (8+256GB)', 'vivo-v70-5g-8-plus256gb', '8GB', '256GB', 84999, NULL),
('vivo', 'Vivo', 'Vivo V70 5G', 'vivo-vivo-v70-5g', 'Vivo V70 5G (12+256GB)', 'vivo-v70-5g-12-plus256gb', '12GB', '256GB', 102999, NULL),
('vivo', 'Vivo', 'Vivo V70 5G', 'vivo-vivo-v70-5g', 'Vivo V70 5G (12+512GB)', 'vivo-v70-5g-12-plus512gb', '12GB', '512GB', 122999, NULL),
('vivo', 'Vivo', 'Vivo V80', 'vivo-vivo-v80', 'Vivo V80 (8+256GB)', 'vivo-v80-8-plus256gb', '8GB', '256GB', 108999, NULL),
('vivo', 'Vivo', 'Vivo V80', 'vivo-vivo-v80', 'Vivo V80 (8+512GB)', 'vivo-v80-8-plus512gb', '8GB', '512GB', 133999, NULL),
('vivo', 'Vivo', 'Vivo X300 Pro', 'vivo-vivo-x300-pro', 'Vivo X300 Pro (16+512GB)', 'vivo-x300-pro-16-plus512gb', '16GB', '512GB', 179999, 199999),
('nothing', 'Nothing', 'Nothing Phone (3a) Lite', 'nothing-nothing-phone-3a-lite', 'Nothing Phone (3a) Lite (8+128GB)', 'nothing-phone-3a-lite-8-plus128gb', '8GB', '128GB', 43999, 54999),
('nothing', 'Nothing', 'Nothing Phone (4b)', 'nothing-nothing-phone-4b', 'Nothing Phone (4b) (8+128GB)', 'nothing-phone-4b-8-plus128gb', '8GB', '128GB', 64999, 70999),
('nothing', 'Nothing', 'Nothing Phone (4a)', 'nothing-nothing-phone-4a', 'Nothing Phone (4a) (8+128GB)', 'nothing-phone-4a-8-plus128gb', '8GB', '128GB', 69999, 81999),
('nothing', 'Nothing', 'Nothing Phone (4a)', 'nothing-nothing-phone-4a', 'Nothing Phone (4a) (8+256GB)', 'nothing-phone-4a-8-plus256gb', '8GB', '256GB', 79999, 89999),
('nothing', 'Nothing', 'Nothing Phone (4a)', 'nothing-nothing-phone-4a', 'Nothing Phone (4a) (12+256GB)', 'nothing-phone-4a-12-plus256gb', '12GB', '256GB', 83999, 96999),
('nothing', 'Nothing', 'Nothing Phone (4a) Pro', 'nothing-nothing-phone-4a-pro', 'Nothing Phone (4a) Pro (12+256GB)', 'nothing-phone-4a-pro-12-plus256gb', '12GB', '256GB', 99999, 109999),
('nothing', 'Nothing', 'Nothing Phone (3)', 'nothing-nothing-phone-3', 'Nothing Phone (3) (16+512GB)', 'nothing-phone-3-16-plus512gb', '16GB', '512GB', 99999, 109999),
('oneplus', 'OnePlus', 'OnePlus Nord CE 5', 'oneplus-oneplus-nord-ce-5', 'OnePlus Nord CE 5 (8+256GB)', 'oneplus-nord-ce-5-8-plus256gb', '8GB', '256GB', 59999, 64999),
('oneplus', 'OnePlus', 'OnePlus Nord CE 6', 'oneplus-oneplus-nord-ce-6', 'OnePlus Nord CE 6 (8+256GB)', 'oneplus-nord-ce-6-8-plus256gb', '8GB', '256GB', 74999, NULL),
('oneplus', 'OnePlus', 'OnePlus Nord 6', 'oneplus-oneplus-nord-6', 'OnePlus Nord 6 (8+256GB)', 'oneplus-nord-6-8-plus256gb', '8GB', '256GB', 89999, 99999),
('oneplus', 'OnePlus', 'OnePlus Nord 6', 'oneplus-oneplus-nord-6', 'OnePlus Nord 6 (12+256GB)', 'oneplus-nord-6-12-plus256gb', '12GB', '256GB', 100999, 109999),
('oneplus', 'OnePlus', 'OnePlus 15R', 'oneplus-oneplus-15r', 'OnePlus 15R (12+256GB)', 'oneplus-15r-12-plus256gb', '12GB', '256GB', 98499, NULL),
('oneplus', 'OnePlus', 'OnePlus 15R', 'oneplus-oneplus-15r', 'OnePlus 15R (12+512GB)', 'oneplus-15r-12-plus512gb', '12GB', '512GB', 106999, NULL),
('oneplus', 'OnePlus', 'OnePlus 13s', 'oneplus-oneplus-13s', 'OnePlus 13s (16+512GB)', 'oneplus-13s-16-plus512gb', '16GB', '512GB', 119999, NULL),
('oneplus', 'OnePlus', 'OnePlus 15', 'oneplus-oneplus-15', 'OnePlus 15 (16+512GB)', 'oneplus-15-16-plus512gb', '16GB', '512GB', 169999, 189999),
('infinix', 'Infinix', 'Infinix Smart 20', 'infinix-infinix-smart-20', 'Infinix Smart 20 (4+64GB)', 'infinix-smart-20-4-plus64gb', '4GB', '64GB', 19999, 21999),
('infinix', 'Infinix', 'Infinix Smart 20', 'infinix-infinix-smart-20', 'Infinix Smart 20 (4+128GB)', 'infinix-smart-20-4-plus128gb', '4GB', '128GB', 21999, 23999),
('infinix', 'Infinix', 'Infinix Hot 70', 'infinix-infinix-hot-70', 'Infinix Hot 70 (6+128GB)', 'infinix-hot-70-6-plus128gb', '6GB', '128GB', 31999, 33999),
('infinix', 'Infinix', 'Infinix Hot 70', 'infinix-infinix-hot-70', 'Infinix Hot 70 (8+128GB)', 'infinix-hot-70-8-plus128gb', '8GB', '128GB', 34999, 36999),
('infinix', 'Infinix', 'Infinix GT 30', 'infinix-infinix-gt-30', 'Infinix GT 30 (8+256GB)', 'infinix-gt-30-8-plus256gb', '8GB', '256GB', 46999, NULL),
('infinix', 'Infinix', 'Infinix GT 30 Pro + Gaming Kits', 'infinix-infinix-gt-30-pro-plus-gaming-kits', 'Infinix GT 30 Pro (8+256GB) + Gaming Kits', 'infinix-gt-30-pro-8-plus256gb-plus-gaming-kits', '8GB', '256GB', 65999, NULL),
('infinix', 'Infinix', 'Infinix GT 30 Pro + Gaming Kits', 'infinix-infinix-gt-30-pro-plus-gaming-kits', 'Infinix GT 30 Pro (12+256GB) + Gaming Kits', 'infinix-gt-30-pro-12-plus256gb-plus-gaming-kits', '12GB', '256GB', 69999, NULL),
('infinix', 'Infinix', 'Infinix Note Edge', 'infinix-infinix-note-edge', 'Infinix Note Edge (6+128GB)', 'infinix-note-edge-6-plus128gb', '6GB', '128GB', 38999, 41999),
('infinix', 'Infinix', 'Infinix Note Edge', 'infinix-infinix-note-edge', 'Infinix Note Edge (8+128GB)', 'infinix-note-edge-8-plus128gb', '8GB', '128GB', 41999, 43999),
('infinix', 'Infinix', 'Infinix Note Edge', 'infinix-infinix-note-edge', 'Infinix Note Edge (8+256GB)', 'infinix-note-edge-8-plus256gb', '8GB', '256GB', 47999, NULL),
('infinix', 'Infinix', 'Infinix Hot 70 Pro', 'infinix-infinix-hot-70-pro', 'Infinix Hot 70 Pro (8+128GB)', 'infinix-hot-70-pro-8-plus128gb', '8GB', '128GB', 52999, NULL),
('infinix', 'Infinix', 'Infinix Hot 70 Pro', 'infinix-infinix-hot-70-pro', 'Infinix Hot 70 Pro (8+256GB)', 'infinix-hot-70-pro-8-plus256gb', '8GB', '256GB', 56999, NULL),
('infinix', 'Infinix', 'Infinix Note 60', 'infinix-infinix-note-60', 'Infinix Note 60 (8+128GB)', 'infinix-note-60-8-plus128gb', '8GB', '128GB', 45999, 54999),
('infinix', 'Infinix', 'Infinix Note 60', 'infinix-infinix-note-60', 'Infinix Note 60 (8+256GB)', 'infinix-note-60-8-plus256gb', '8GB', '256GB', 51999, 59999),
('infinix', 'Infinix', 'Infinix Note 60 Pro', 'infinix-infinix-note-60-pro', 'Infinix Note 60 Pro (8+256GB)', 'infinix-note-60-pro-8-plus256gb', '8GB', '256GB', 59999, 62999),
('infinix', 'Infinix', 'Infinix Note 60 Pro', 'infinix-infinix-note-60-pro', 'Infinix Note 60 Pro (12+256GB)', 'infinix-note-60-pro-12-plus256gb', '12GB', '256GB', 66999, 69999),
('infinix', 'Infinix', 'Infinix GT 50 Pro', 'infinix-infinix-gt-50-pro', 'Infinix GT 50 Pro (12+256GB)', 'infinix-gt-50-pro-12-plus256gb', '12GB', '256GB', 84999, NULL),
('realme', 'Realme', 'Realme Note 80', 'realme-realme-note-80', 'Realme Note 80 (4+64GB)', 'realme-note-80-4-plus64gb', '4GB', '64GB', 23999, NULL),
('realme', 'Realme', 'Realme C100i', 'realme-realme-c100i', 'Realme C100i (4+128GB)', 'realme-c100i-4-plus128gb', '4GB', '128GB', 28999, NULL),
('realme', 'Realme', 'Realme P4x', 'realme-realme-p4x', 'Realme P4x (4+128GB)', 'realme-p4x-4-plus128gb', '4GB', '128GB', 33999, NULL),
('realme', 'Realme', 'Realme P4 Lite', 'realme-realme-p4-lite', 'Realme P4 Lite (4+128GB)', 'realme-p4-lite-4-plus128gb', '4GB', '128GB', 31999, NULL),
('realme', 'Realme', 'Realme C100x', 'realme-realme-c100x', 'Realme C100x (4+256GB)', 'realme-c100x-4-plus256gb', '4GB', '256GB', 35999, NULL),
('realme', 'Realme', 'Realme C85', 'realme-realme-c85', 'Realme C85 (8+256GB)', 'realme-c85-8-plus256gb', '8GB', '256GB', 39999, NULL),
('realme', 'Realme', 'Realme C85 5G', 'realme-realme-c85-5g', 'Realme C85 5G (8+128GB)', 'realme-c85-5g-8-plus128gb', '8GB', '128GB', 39999, NULL),
('realme', 'Realme', 'Realme C85 5G', 'realme-realme-c85-5g', 'Realme C85 5G (8+256GB)', 'realme-c85-5g-8-plus256gb', '8GB', '256GB', 44999, NULL),
('realme', 'Realme', 'Realme C85 Pro', 'realme-realme-c85-pro', 'Realme C85 Pro (8+128GB)', 'realme-c85-pro-8-plus128gb', '8GB', '128GB', 36999, NULL),
('realme', 'Realme', 'Realme P4', 'realme-realme-p4', 'Realme P4 (8+256GB)', 'realme-p4-8-plus256gb', '8GB', '256GB', 45999, NULL),
('realme', 'Realme', 'Realme 16', 'realme-realme-16', 'Realme 16 (8+256GB)', 'realme-16-8-plus256gb', '8GB', '256GB', 64999, NULL),
('realme', 'Realme', 'Realme P3 Ultra', 'realme-realme-p3-ultra', 'Realme P3 Ultra (12+256GB)', 'realme-p3-ultra-12-plus256gb', '12GB', '256GB', 65999, NULL),
('realme', 'Realme', 'Realme P4 Power', 'realme-realme-p4-power', 'Realme P4 Power (12+256GB)', 'realme-p4-power-12-plus256gb', '12GB', '256GB', 76999, NULL),
('realme', 'Realme', 'Realme GT8 Pro', 'realme-realme-gt8-pro', 'Realme GT8 Pro (16+512GB)', 'realme-gt8-pro-16-plus512gb', '16GB', '512GB', 149999, NULL),
('realme', 'Realme', 'Realme GT8 Pro (Aston Martin Edition)', 'realme-realme-gt8-pro-aston-martin-edition', 'Realme GT8 Pro (Aston Martin Edition)', 'realme-gt8-pro-aston-martin-edition', NULL, NULL, 159999, NULL),
('motorola', 'Motorola', 'Moto G06 Power', 'motorola-moto-g06-power', 'Motorola Moto G06 Power (4+64GB)', 'motorola-moto-g06-power-4-plus64gb', '4GB', '64GB', 24999, 26499),
('motorola', 'Motorola', 'Motorola Edge 70 Fusion', 'motorola-motorola-edge-70-fusion', 'Motorola Edge 70 Fusion (12+256GB)', 'motorola-edge-70-fusion-12-plus256gb', '12GB', '256GB', 69999, 79999),
('motorola', 'Motorola', 'Motorola Edge 70 Fusion', 'motorola-motorola-edge-70-fusion', 'Motorola Edge 70 Fusion (12+512GB)', 'motorola-edge-70-fusion-12-plus512gb', '12GB', '512GB', 79999, 89999),
('zte', 'ZTE', 'ZTE A37e', 'zte-zte-a37e', 'ZTE A37e (3+64GB)', 'zte-a37e-3-plus64gb', '3GB', '64GB', 15999, NULL),
('zte', 'ZTE', 'Nubia A36', 'zte-nubia-a36', 'ZTE Nubia A36 (4+64GB)', 'zte-nubia-a36-4-plus64gb', '4GB', '64GB', 15999, 18999),
('zte', 'ZTE', 'Nubia A56', 'zte-nubia-a56', 'ZTE Nubia A56 (4+128GB)', 'zte-nubia-a56-4-plus128gb', '4GB', '128GB', 16999, 19999),
('zte', 'ZTE', 'Nubia A57', 'zte-nubia-a57', 'ZTE Nubia A57 (4+64GB)', 'zte-nubia-a57-4-plus64gb', '4GB', '64GB', 19999, NULL),
('zte', 'ZTE', 'Nubia A57', 'zte-nubia-a57', 'ZTE Nubia A57 (4+128GB)', 'zte-nubia-a57-4-plus128gb', '4GB', '128GB', 24999, 24499),
('zte', 'ZTE', 'Nubia A77', 'zte-nubia-a77', 'ZTE Nubia A77 (4+128GB)', 'zte-nubia-a77-4-plus128gb', '4GB', '128GB', 25999, 25499),
('zte', 'ZTE', 'Nubia V80 Max', 'zte-nubia-v80-max', 'ZTE Nubia V80 Max (8+128GB)', 'zte-nubia-v80-max-8-plus128gb', '8GB', '128GB', 29499, NULL),
('zte', 'ZTE', 'Nubia V80 Max', 'zte-nubia-v80-max', 'ZTE Nubia V80 Max (8+256GB)', 'zte-nubia-v80-max-8-plus256gb', '8GB', '256GB', 31499, NULL),
('zte', 'ZTE', 'Nubia V80 Design', 'zte-nubia-v80-design', 'ZTE Nubia V80 Design (8+128GB)', 'zte-nubia-v80-design-8-plus128gb', '8GB', '128GB', 29999, NULL),
('zte', 'ZTE', 'Nubia V80 Design', 'zte-nubia-v80-design', 'ZTE Nubia V80 Design (8/256GB)', 'zte-nubia-v80-design-8-256gb', '8GB', '256GB', 32499, NULL),
('zte', 'ZTE', 'ZTE Nubia Neo 3 5G', 'zte-zte-nubia-neo-3-5g', 'ZTE Nubia Neo 3 5G (8/256GB)', 'zte-nubia-neo-3-5g-8-256gb', '8GB', '256GB', 40999, NULL),
('zte', 'ZTE', 'Nubia Neo 5', 'zte-nubia-neo-5', 'ZTE Nubia Neo 5 (8+256GB)', 'zte-nubia-neo-5-8-plus256gb', '8GB', '256GB', 55999, NULL),
('zte', 'ZTE', 'Nubia Neo 5 GT', 'zte-nubia-neo-5-gt', 'ZTE Nubia Neo 5 GT (12+256GB)', 'zte-nubia-neo-5-gt-12-plus256gb', '12GB', '256GB', 77999, NULL),
('zte', 'ZTE', 'Nubia Neo 5 GT Liquid Cooling Edition', 'zte-nubia-neo-5-gt-liquid-cooling-edition', 'ZTE Nubia Neo 5 GT Liquid Cooling Edition (12+256GB)', 'zte-nubia-neo-5-gt-liquid-cooling-edition-12-plus256gb', '12GB', '256GB', 87999, NULL),
('aiplus', 'Ai+', 'Ai+ Pulse 2', 'ai-ai-plus-pulse-2', 'Ai+ Pulse 2 (4+64GB)', 'ai-plus-pulse-2-4-plus64gb', '4GB', '64GB', 19999, NULL),
('aiplus', 'Ai+', 'Ai+ Pulse 2', 'ai-ai-plus-pulse-2', 'Ai+ Pulse 2 (6+128GB)', 'ai-plus-pulse-2-6-plus128gb', '6GB', '128GB', 23999, 25999),
('aiplus', 'Ai+', 'Ai+ Nova 2 5G', 'ai-ai-plus-nova-2-5g', 'Ai+ Nova 2 5G (4+64GB)', 'ai-plus-nova-2-5g-4-plus64gb', '4GB', '64GB', 22999, NULL),
('aiplus', 'Ai+', 'Ai+ Nova 2 5G', 'ai-ai-plus-nova-2-5g', 'Ai+ Nova 2 5G (6+128GB)', 'ai-plus-nova-2-5g-6-plus128gb', '6GB', '128GB', 26999, 28499),
('tecno', 'Tecno', 'Spark Go 3', 'tecno-spark-go-3', 'Tecno Spark Go 3 (4/64GB)', 'tecno-spark-go-3-4-64gb', '4GB', '64GB', 21999, NULL),
('tecno', 'Tecno', 'Spark Go 3', 'tecno-spark-go-3', 'Tecno Spark Go 3 (4/128GB)', 'tecno-spark-go-3-4-128gb', '4GB', '128GB', 25999, NULL),
('tecno', 'Tecno', 'Spark 30', 'tecno-spark-30', 'Tecno Spark 30 (8/256GB)', 'tecno-spark-30-8-256gb', '8GB', '256GB', 29999, NULL),
('tecno', 'Tecno', 'Spark 50', 'tecno-spark-50', 'Tecno Spark 50 (4/128GB)', 'tecno-spark-50-4-128gb', '4GB', '128GB', 29999, NULL),
('tecno', 'Tecno', 'Spark 50', 'tecno-spark-50', 'Tecno Spark 50 (6/128GB)', 'tecno-spark-50-6-128gb', '6GB', '128GB', 32999, NULL),
('tecno', 'Tecno', 'Spark 40 Pro', 'tecno-spark-40-pro', 'Tecno Spark 40 Pro (8/256GB)', 'tecno-spark-40-pro-8-256gb', '8GB', '256GB', 33999, NULL),
('tecno', 'Tecno', 'Pova 6', 'tecno-pova-6', 'Tecno Pova 6 (12/256GB)', 'tecno-pova-6-12-256gb', '12GB', '256GB', 44990, NULL),
('tecno', 'Tecno', 'Spark 50 Pro', 'tecno-spark-50-pro', 'Tecno Spark 50 Pro (6/128GB)', 'tecno-spark-50-pro-6-128gb', '6GB', '128GB', 47999, NULL),
('tecno', 'Tecno', 'Pova Curve 2 5G', 'tecno-pova-curve-2-5g', 'Tecno Pova Curve 2 5G (8/256GB)', 'tecno-pova-curve-2-5g-8-256gb', '8GB', '256GB', 52999, NULL),
('tecno', 'Tecno', 'Pova 8', 'tecno-pova-8', 'Tecno Pova 8 (8/128GB)', 'tecno-pova-8-8-128gb', '8GB', '128GB', 59999, NULL),
('tecno', 'Tecno', 'Camon Slim', 'tecno-camon-slim', 'Tecno Camon Slim (8/256GB)', 'tecno-camon-slim-8-256gb', '8GB', '256GB', 65999, NULL);

-- 0. Consolidate the duplicate Ai+ brand rows (aiplus + ai-plus).
UPDATE public.catalog_products cp
SET brand_id = keep.id
FROM public.brands keep
WHERE keep.slug = 'aiplus'
  AND cp.brand_id IN (SELECT id FROM public.brands WHERE slug = 'ai-plus');

UPDATE public.phone_models pm
SET brand_id = keep.id
FROM public.brands keep
WHERE keep.slug = 'aiplus'
  AND pm.brand_id IN (SELECT id FROM public.brands WHERE slug = 'ai-plus');

UPDATE public.brands
SET status = 'inactive', active = false, updated_at = now()
WHERE slug = 'ai-plus';

-- 1. Brands
INSERT INTO public.brands (name, slug, status, active)
SELECT DISTINCT brand_name, brand_slug, 'active', true
FROM _mobile_prices_20261218
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  status = 'active',
  active = true,
  updated_at = now();

-- 2. Master models (phone_models)
INSERT INTO public.phone_models (brand_id, name, slug, release_year, status, market_status, search_keywords)
SELECT DISTINCT
  b.id,
  prices.model_base,
  prices.model_slug,
  2026,
  'active',
  'available',
  concat_ws(', ', prices.model_base, b.name, 'mobile price Nepal', 'best buying price')
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
ON CONFLICT (slug) DO UPDATE SET
  brand_id = EXCLUDED.brand_id,
  name = EXCLUDED.name,
  status = 'active',
  market_status = 'available',
  updated_at = now();

-- 3. Master variants (phone_variants) — NULL-safe, idempotent
INSERT INTO public.phone_variants (model_id, ram, storage, condition_type, status)
SELECT models.id, prices.ram, prices.storage, 'new', 'active'
FROM _mobile_prices_20261218 prices
JOIN public.phone_models models ON models.slug = prices.model_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.phone_variants existing
  WHERE existing.model_id = models.id
    AND existing.ram IS NOT DISTINCT FROM prices.ram
    AND existing.storage IS NOT DISTINCT FROM prices.storage
    AND existing.condition_type = 'new'
);

-- 4. Master prices (phone_variant_prices, is_default per variant)
UPDATE public.phone_variant_prices current_price
SET
  regular_price = CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.old_price
    ELSE prices.price
  END,
  sale_price = CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.price
    ELSE NULL
  END,
  currency = 'NPR',
  stock_status = 'in_stock',
  updated_at = now()
FROM _mobile_prices_20261218 prices
JOIN public.phone_models models ON models.slug = prices.model_slug
JOIN public.phone_variants variants
  ON variants.model_id = models.id
 AND variants.ram IS NOT DISTINCT FROM prices.ram
 AND variants.storage IS NOT DISTINCT FROM prices.storage
 AND variants.condition_type = 'new'
WHERE current_price.variant_id = variants.id
  AND current_price.is_default = true;

INSERT INTO public.phone_variant_prices
  (model_id, variant_id, regular_price, sale_price, currency, stock_status, is_default, sort_order)
SELECT
  models.id,
  variants.id,
  CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.old_price
    ELSE prices.price
  END,
  CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.price
    ELSE NULL
  END,
  'NPR',
  'in_stock',
  true,
  0
FROM _mobile_prices_20261218 prices
JOIN public.phone_models models ON models.slug = prices.model_slug
JOIN public.phone_variants variants
  ON variants.model_id = models.id
 AND variants.ram IS NOT DISTINCT FROM prices.ram
 AND variants.storage IS NOT DISTINCT FROM prices.storage
 AND variants.condition_type = 'new'
WHERE NOT EXISTS (
  SELECT 1 FROM public.phone_variant_prices existing
  WHERE existing.variant_id = variants.id AND existing.is_default = true
);

-- 5. Device models (valuation bridge side)
INSERT INTO public.device_models
  (brand_id, name, slug, category, launch_year, source_site, verified, verified_at, status)
SELECT DISTINCT
  b.id,
  prices.model_base,
  prices.model_slug,
  'phone',
  2026,
  'Price List 2026-12-18',
  true,
  now(),
  'active'
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
ON CONFLICT (slug) DO UPDATE SET
  brand_id = EXCLUDED.brand_id,
  name = EXCLUDED.name,
  category = 'phone',
  verified = true,
  verified_at = now(),
  status = 'active',
  updated_at = now();

-- 6. Device variants (valuation bridge side)
INSERT INTO public.device_variants (model_id, ram, storage, region, status)
SELECT models.id, prices.ram, prices.storage, 'NP', 'active'
FROM _mobile_prices_20261218 prices
JOIN public.device_models models ON models.slug = prices.model_slug
WHERE prices.ram IS NOT NULL OR prices.storage IS NOT NULL
ON CONFLICT DO NOTHING;

-- 7. Public price list (catalog_products) — update existing rows by name first,
--    then insert rows that do not exist yet.
UPDATE public.catalog_products catalog
SET
  price_npr = prices.price,
  official_price = prices.price,
  price_text = concat('Rs. ', trim(to_char(prices.price, 'FM999,999,999'))),
  market_price = prices.old_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  verified_at = CASE WHEN catalog.verified THEN catalog.verified_at ELSE now() END,
  release_year = 2026,
  specs_json = catalog.specs_json || jsonb_build_object(
    'brand', prices.brand_name,
    'ram', split_part(coalesce(prices.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(prices.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  ),
  updated_at = now()
FROM _mobile_prices_20261218 prices
WHERE lower(catalog.name) = lower(prices.catalog_name)
  AND catalog.is_price_list_item = true;

UPDATE public.catalog_products catalog
SET
  brand_id = b.id,
  price_npr = prices.price,
  official_price = prices.price,
  price_text = concat('Rs. ', trim(to_char(prices.price, 'FM999,999,999'))),
  market_price = prices.old_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  verified_at = COALESCE(catalog.verified_at, now()),
  release_year = 2026,
  specs_json = jsonb_build_object(
    'brand', prices.brand_name,
    'ram', split_part(coalesce(prices.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(prices.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  ),
  updated_at = now()
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
WHERE lower(catalog.name) = lower(prices.catalog_name)
  AND catalog.is_price_list_item = false;

INSERT INTO public.catalog_products
  (brand_id, name, slug, price_npr, official_price, price_text, market_price, release_year, verified, verified_at, is_price_list_item, is_active, specs_json)
SELECT
  b.id,
  prices.catalog_name,
  prices.catalog_slug,
  prices.price,
  prices.price,
  concat('Rs. ', trim(to_char(prices.price, 'FM999,999,999'))),
  prices.old_price,
  2026,
  true,
  now(),
  true,
  true,
  jsonb_build_object(
    'brand', prices.brand_name,
    'ram', split_part(coalesce(prices.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(prices.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  )
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.catalog_products existing
  WHERE lower(existing.name) = lower(prices.catalog_name)
)
ON CONFLICT (slug) DO UPDATE SET
  price_npr = EXCLUDED.price_npr,
  official_price = EXCLUDED.official_price,
  price_text = EXCLUDED.price_text,
  market_price = EXCLUDED.market_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  updated_at = now();

-- 8. Retire price-list rows that are no longer part of the current list.
UPDATE public.catalog_products catalog
SET is_active = false, updated_at = now()
WHERE catalog.is_price_list_item = true
  AND catalog.is_active = true
  AND lower(catalog.name) NOT IN (
    SELECT lower(catalog_name) FROM _mobile_prices_20261218
  );
