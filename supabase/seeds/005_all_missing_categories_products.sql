-- ============================================================
-- Seed products for all missing categories (Earbuds, Headphones,
-- Smartwatches, Monitors, Speakers, PC Builds, Gaming, Drones)
-- Idempotent: ON CONFLICT (slug) DO NOTHING
-- ============================================================

INSERT INTO public.products
  (id, name, slug, brand, price, price_value, image, category, specs, highlights, description, in_stock, featured, source_site, created_at, updated_at)
SELECT
  gen_random_uuid(),
  v.name,
  v.slug,
  v.brand,
  v.price,
  v.price_value,
  v.image,
  v.category,
  v.specs::jsonb,
  v.highlights::text[],
  v.description,
  v.in_stock,
  v.featured,
  v.source_site,
  now(),
  now()
FROM (VALUES

  -- ── EARBUDS ──
  ('Apple AirPods Pro 2nd Generation (USB-C)', 'apple-airpods-pro-2-usb-c', 'Apple', 'NPR 26,999', 26999, '/images/products/iphone-15.png', 'Earbuds', '{"type":"In-ear","connectivity":"Bluetooth 5.3","battery":"Up to 6 hours","charging_case":"MagSafe USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['H2 chip','Active Noise Cancellation','Transparency mode','USB-C charging'], 'Apple AirPods Pro 2nd Generation with USB-C charging case, Active Noise Cancellation, and Adaptive Audio.', true, false, 'tamrakar'),
  ('Samsung Galaxy Buds3 Pro', 'samsung-galaxy-buds3-pro', 'Samsung', 'NPR 18,999', 18999, '/images/products/iphone-15.png', 'Earbuds', '{"type":"In-ear","connectivity":"Bluetooth 5.4","battery":"Up to 6 hours","charging_case":"USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['Bluetooth 5.4','Active Noise Cancellation','360 Audio','IP57 water resistant'], 'Samsung Galaxy Buds3 Pro with Bluetooth 5.4, Active Noise Cancellation, and 360 Audio.', true, true, 'tamrakar'),
  ('Xiaomi Buds 5 Pro', 'xiaomi-buds-5-pro', 'Xiaomi', 'NPR 8,999', 8999, '/images/products/iphone-15.png', 'Earbuds', '{"type":"In-ear","connectivity":"Bluetooth 5.3","battery":"Up to 6.5 hours","charging_case":"USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['Dual drivers','Active Noise Cancellation','USB-C charging','IP54 water resistant'], 'Xiaomi Buds 5 Pro with dual drivers, Active Noise Cancellation, and long battery life.', true, false, 'tamrakar'),
  ('OnePlus Buds Pro 3', 'oneplus-buds-pro-3', 'OnePlus', 'NPR 12,999', 12999, '/images/products/iphone-15.png', 'Earbuds', '{"type":"In-ear","connectivity":"Bluetooth 5.4","battery":"Up to 7 hours","charging_case":"USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['LHDC 5.0','Active Noise Cancellation','Fast charging','IP55 water resistant'], 'OnePlus Buds Pro 3 with LHDC 5.0, Active Noise Cancellation, and fast charging.', true, false, 'tamrakar'),
  ('Sony WF-1000XM5', 'sony-wf-1000xm5', 'Sony', 'NPR 24,999', 24999, '/images/products/iphone-15.png', 'Earbuds', '{"type":"In-ear","connectivity":"Bluetooth 5.3","battery":"Up to 8 hours","charging_case":"USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['Processor V2','Active Noise Cancellation','Speak-to-Chat','IPX4 water resistant'], 'Sony WF-1000XM5 with Processor V2, industry-leading noise cancellation, and high-resolution audio.', true, false, 'tamrakar'),

  -- ── HEADPHONES ──
  ('Sony WH-1000XM5', 'sony-wh-1000xm5', 'Sony', 'NPR 29,999', 29999, '/images/products/iphone-15.png', 'Headphones', '{"type":"Over-ear","connectivity":"Bluetooth 5.2","battery":"Up to 30 hours","charging":"USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['Processor V1','Active Noise Cancellation','30-hour battery','Multipoint connection'], 'Sony WH-1000XM5 wireless noise-canceling headphones with 30-hour battery life.', true, false, 'tamrakar'),
  ('Bose QuietComfort Ultra', 'bose-quietcomfort-ultra', 'Bose', 'NPR 34,999', 34999, '/images/products/iphone-15.png', 'Headphones', '{"type":"Over-ear","connectivity":"Bluetooth 5.3","battery":"Up to 24 hours","charging":"USB-C","noise_cancellation":"Active Noise Cancellation"}', ARRAY['QuietMode','Immersive Audio','24-hour battery','USB-C charging'], 'Bose QuietComfort Ultra headphones with QuietMode and Immersive Audio.', true, false, 'tamrakar'),
  ('Apple AirPods Max', 'apple-airpods-max', 'Apple', 'NPR 54,999', 54999, '/images/products/iphone-15.png', 'Headphones', '{"type":"Over-ear","connectivity":"Bluetooth 5.0","battery":"Up to 20 hours","charging":"Lightning","noise_cancellation":"Active Noise Cancellation"}', ARRAY['Apple H1 chip','Active Noise Cancellation','Transparency mode','Spatial Audio'], 'Apple AirPods Max with computational audio, Active Noise Cancellation, and Spatial Audio.', true, false, 'tamrakar'),

  -- ── SMARTWATCHES ──
  ('Apple Watch Series 10 GPS 42mm', 'apple-watch-series-10-42mm', 'Apple', 'NPR 42,999', 42999, '/images/products/iphone-15.png', 'Smartwatches', '{"display":"1.93-inch OLED","connectivity":"GPS","battery":"Up to 18 hours","water_resistance":"50m","case":"Aluminum"}', ARRAY['Retina display','Blood oxygen sensor','ECG app','Fast charging'], 'Apple Watch Series 10 with larger Retina display, GPS, and comprehensive health tracking.', true, true, 'tamrakar'),
  ('Samsung Galaxy Watch7 44mm', 'samsung-galaxy-watch7-44mm', 'Samsung', 'NPR 31,999', 31999, '/images/products/iphone-15.png', 'Smartwatches', '{"display":"1.47-inch AMOLED","connectivity":"Bluetooth 5.3","battery":"Up to 40 hours","water_resistance":"50m","case":"Aluminum"}', ARRAY['BioActive sensor','Sleep tracking','40-hour battery','Wear OS'], 'Samsung Galaxy Watch7 with BioActive sensor, advanced sleep tracking, and Wear OS.', true, false, 'tamrakar'),
  ('Garmin Venu 3', 'garmin-venu-3', 'Garmin', 'NPR 38,999', 38999, '/images/products/iphone-15.png', 'Smartwatches', '{"display":"1.4-inch AMOLED","connectivity":"Bluetooth","battery":"Up to 14 days","water_resistance":"50m","case":"Stainless steel"}', ARRAY['14-day battery','GPS','Heart rate monitoring','Garmin Pay'], 'Garmin Venu 3 with 14-day battery life, GPS, and advanced health monitoring.', true, false, 'tamrakar'),

  -- ── MONITORS ──
  ('Dell UltraSharp U2723QE 27-inch 4K', 'dell-ultrasharp-u2723qe-27-4k', 'Dell', 'NPR 58,999', 58999, '/images/products/dell-laptop.jpg', 'Monitors', '{"display":"27-inch 4K UHD","panel":"IPS Black","refresh_rate":"60Hz","ports":"USB-C, HDMI, DisplayPort","hdr":"VESA DisplayHDR 400"}', ARRAY['4K UHD resolution','IPS Black panel','USB-C with 90W power','VESA DisplayHDR 400'], 'Dell UltraSharp U2723QE 27-inch 4K monitor with IPS Black panel and USB-C connectivity.', true, false, 'tamrakar'),
  ('LG UltraGear 27GR83Q-B 27-inch QHD', 'lg-ultragear-27gr83q-b-27-qhd', 'LG', 'NPR 45,999', 45999, '/images/products/iphone-15.png', 'Monitors', '{"display":"27-inch QHD","panel":"Nano IPS","refresh_rate":"240Hz","ports":"HDMI, DisplayPort, USB-C","hdr":"VESA DisplayHDR 400"}', ARRAY['QHD resolution','240Hz refresh rate','1ms response time','Nano IPS panel'], 'LG UltraGear 27GR83Q-B 27-inch QHD gaming monitor with 240Hz refresh rate.', true, false, 'tamrakar'),
  ('Samsung Odyssey G5 32-inch QHD', 'samsung-odyssey-g5-32-qhd', 'Samsung', 'NPR 42,999', 42999, '/images/products/iphone-15.png', 'Monitors', '{"display":"32-inch QHD","panel":"VA","refresh_rate":"165Hz","ports":"HDMI, DisplayPort","hdr":"HDR10"}', ARRAY['QHD resolution','165Hz refresh rate','1ms response time','1000R curved'], 'Samsung Odyssey G5 32-inch curved QHD monitor with 165Hz refresh rate.', true, false, 'tamrakar'),

  -- ── SPEAKERS ──
  ('JBL Charge 5 Portable Speaker', 'jbl-charge-5', 'JBL', 'NPR 14,999', 14999, '/images/products/iphone-15.png', 'Speakers', '{"type":"Portable","connectivity":"Bluetooth 5.1","battery":"Up to 20 hours","power":"40W","waterproof":"IP67"}', ARRAY['20-hour battery','IP67 waterproof','Power bank','PartyBoost'], 'JBL Charge 5 portable Bluetooth speaker with 20-hour battery and IP67 waterproof rating.', true, false, 'tamrakar'),
  ('Sony SRS-XB43 Extra Bass', 'sony-srs-xb43', 'Sony', 'NPR 17,999', 17999, '/images/products/iphone-15.png', 'Speakers', '{"type":"Portable","connectivity":"Bluetooth 5.2","battery":"Up to 24 hours","power":"40W","waterproof":"IP67"}', ARRAY['Extra Bass','24-hour battery','IP67 waterproof','Party Connect'], 'Sony SRS-XB43 Extra Bass portable speaker with powerful sound and 24-hour battery.', true, false, 'tamrakar'),
  ('Marshall Emberton II', 'marshall-emberton-ii', 'Marshall', 'NPR 15,999', 15999, '/images/products/iphone-15.png', 'Speakers', '{"type":"Portable","connectivity":"Bluetooth 5.1","battery":"Up to 30 hours","power":"30W","waterproof":"IP67"}', ARRAY['30-hour battery','IP67 waterproof','Marshall sound','USB-C charging'], 'Marshall Emberton II with iconic Marshall sound and 30-hour portable battery life.', true, false, 'tamrakar'),

  -- ── PC BUILDS ──
  ('Gaming PC Ryzen 5 5600 + RTX 3060', 'gaming-pc-ryzen-5-5600-rtx-3060', 'Custom', 'NPR 1,15,000', 115000, '/images/products/laptop-windows.jpg', 'PC Builds', '{"processor":"Ryzen 5 5600","graphics":"RTX 3060 12GB","ram":"16GB DDR4","storage":"1TB NVMe SSD","psu":"650W"}', ARRAY['Ryzen 5 5600','RTX 3060 12GB','16GB RAM','1TB SSD'], 'Gaming PC with Ryzen 5 5600 processor and RTX 3060 graphics card. Perfect for 1080p gaming.', true, false, 'tamrakar'),
  ('Office PC Intel Core i5 12400', 'office-pc-intel-core-i5-12400', 'Custom', 'NPR 65,000', 65000, '/images/products/laptop-windows.jpg', 'PC Builds', '{"processor":"Intel Core i5-12400","graphics":"Intel UHD 730","ram":"16GB DDR4","storage":"512GB NVMe SSD","psu":"450W"}', ARRAY['Core i5-12400','16GB RAM','512GB SSD','Windows 11'], 'Office PC with Intel Core i5-12400, 16GB RAM, and 512GB SSD. Ideal for home and office use.', true, false, 'tamrakar'),
  ('Workstation PC Ryzen 7 5700X + RTX 4060 Ti', 'workstation-pc-ryzen-7-5700x-rtx-4060ti', 'Custom', 'NPR 1,45,000', 145000, '/images/products/laptop-windows.jpg', 'PC Builds', '{"processor":"Ryzen 7 5700X","graphics":"RTX 4060 Ti 8GB","ram":"32GB DDR4","storage":"2TB NVMe SSD","psu":"750W"}', ARRAY['Ryzen 7 5700X','RTX 4060 Ti','32GB RAM','2TB SSD'], 'Workstation PC with Ryzen 7 5700X and RTX 4060 Ti for content creation and productivity.', true, false, 'tamrakar'),

  -- ── GAMING ──
  ('Sony PlayStation 5 Slim 1TB', 'sony-playstation-5-slim-1tb', 'Sony', 'NPR 58,999', 58999, '/images/products/iphone-15.png', 'Gaming', '{"storage":"1TB","drive":"Ultra HD Blu-ray","controller":"DualSense","resolution":"4K 120Hz"}', ARRAY['1TB storage','4K 120Hz','DualSense controller','Ray tracing'], 'Sony PlayStation 5 Slim with 1TB storage, Ultra HD Blu-ray drive, and DualSense controller.', true, false, 'tamrakar'),
  ('Microsoft Xbox Series X 1TB', 'microsoft-xbox-series-x-1tb', 'Microsoft', 'NPR 52,999', 52999, '/images/products/iphone-15.png', 'Gaming', '{"storage":"1TB","drive":"Ultra HD Blu-ray","controller":"Xbox Wireless","resolution":"4K 120Hz"}', ARRAY['1TB storage','4K 120Hz','Xbox Game Pass','Backward compatible'], 'Microsoft Xbox Series X with 1TB storage, 4K gaming, and Xbox Game Pass.', true, false, 'tamrakar'),
  ('Nintendo Switch OLED 64GB', 'nintendo-switch-oled-64gb', 'Nintendo', 'NPR 34,999', 34999, '/images/products/iphone-15.png', 'Gaming', '{"storage":"64GB","display":"7-inch OLED","controller":"Joy-Con","battery":"Up to 9 hours"}', ARRAY['7-inch OLED display','64GB storage','Joy-Con controllers','Handheld mode'], 'Nintendo Switch OLED with 7-inch vibrant display and 64GB storage.', true, false, 'tamrakar'),

  -- ── DRONES ──
  ('DJI Mini 4K Drone', 'dji-mini-4k-drone', 'DJI', 'NPR 48,999', 48999, '/images/products/iphone-15.png', 'Drones', '{"camera":"4K video","flight_time":"Up to 31 minutes","range":"10 km","weight":"<249g","gps":"GPS + GLONASS"}', ARRAY['4K video camera','31-minute flight time','10 km range','GPS + GLONASS'], 'DJI Mini 4K drone with 4K camera, 31-minute flight time, and GPS positioning.', true, false, 'tamrakar'),
  ('DJI Air 3 Drone', 'dji-air-3-drone', 'DJI', 'NPR 1,15,000', 115000, '/images/products/iphone-15.png', 'Drones', '{"camera":"4K/60fps dual camera","flight_time":"Up to 46 minutes","range":"20 km","weight":"720g","gps":"GPS + GLONASS + Galileo"}', ARRAY['Dual 4K cameras','46-minute flight time','20 km range','Omnidirectional obstacle sensing'], 'DJI Air 3 with dual 4K cameras, 46-minute flight time, and omnidirectional obstacle sensing.', true, false, 'tamrakar')

) AS v(name, slug, brand, price, price_value, image, category, specs, highlights, description, in_stock, featured, source_site)
ON CONFLICT (slug) DO NOTHING;
