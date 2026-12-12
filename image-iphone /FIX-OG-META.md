# Fix Today Nepal OG/Twitter Meta Issues

## Step 1: Security First (CRITICAL)
You exposed your private SSH key! Immediately:
1. Generate a new SSH key pair on your server
2. Revoke access for the old key
3. Never share private keys again

## Step 2: Fix WordPress Settings

### 2.1 Update Tagline
1. Go to **WordPress Dashboard → Settings → General**
2. Find "Tagline"
3. Change from "Welcome To TodayNepal" to:
   ```
   Latest News and Stories from Nepal
   ```
4. Save changes

### 2.2 Check Homepage Settings
1. Go to **Settings → Reading**
2. Note which page is set as "Homepage" (under "Your homepage displays")
3. Go to **Pages → All Pages**
4. Edit that homepage with Elementor (or whatever page builder you use)
5. Find and remove/change "Actualités récentes" to:
   - English: "Latest News"
   - Nepali: "पछिल्ला समाचार"
6. Also check **Ruby Templates** (Foxiz theme feature) for this text

## Step 3: Replace header.php

### 3.1 Backup First!
Always backup your original header.php before modifying

### 3.2 Upload the Fixed Header
1. Use cPanel File Manager or FTP/SFTP to connect to your server
2. Navigate to: `wp-content/themes/foxiz/`
3. Rename original `header.php` to `header.php.backup`
4. Upload `todaynepal-fixed-header.php` and rename it to `header.php`
5. **Important**: Edit `header.php` and replace `YOUR_REAL_FACEBOOK_APP_ID` with your actual Facebook App ID

## Step 4: Disable Foxiz Built-in OG (Optional but Recommended)
Check Foxiz theme settings for social meta/OG options and disable them to avoid conflicts

## Step 5: Verify the Fix
1. Clear all caches (WordPress cache, CDN, browser)
2. Test with:
   - Facebook Sharing Debugger: https://developers.facebook.com/tools/debug/
   - Twitter Card Validator: https://cards-dev.twitter.com/validator
3. Check page source to ensure only one set of OG meta tags exists

## Step 6: Find and Remove Bad Data (If Issues Persist)
SSH into your server and run these searches in your WordPress root directory:

```bash
# Search for bad text in files
grep -Rni "Welcome To TodayNepal" wp-content/
grep -Rni "Actualités récentes" wp-content/

# Search database
wp db search "Actualités récentes" --all-tables
wp db search "Welcome To TodayNepal" --all-tables
```

## Key Fixes Made in header.php
- ✅ Removed backticks around URLs
- ✅ Fixed description handling for posts without excerpts
- ✅ Added better null checks to prevent errors
- ✅ Cleaned up meta tag output
- ✅ Maintained full Foxiz theme compatibility