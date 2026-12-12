# Today Nepal - Final OG/Twitter Fix Setup Guide

## 🚨 CRITICAL: SECURITY FIRST! 🚨
You exposed your private SSH key and cPanel credentials in your message. **IMMEDIATELY**:
1. Generate a new SSH key pair on your server (remove the old one)
2. Change your cPanel password
3. Never share private keys or passwords again

---

## Step 1: Fix WordPress Settings

### 1.1 Update Site Tagline
1. Go to **WordPress Dashboard → Settings → General**
2. Find "Tagline"
3. Change it to:
   ```
   Latest News and Stories from Nepal
   ```
4. Save changes

### 1.2 Remove "Actualités récentes" from Homepage
1. Go to **WordPress Dashboard → Settings → Reading**
2. Note which page is set as your "Homepage" (under "Your homepage displays")
3. Go to **Pages → All Pages**
4. Edit that homepage using Elementor (or your page builder)
5. Find "Actualités récentes" (use Navigator for easy search)
6. Delete it OR change it to:
   - English: "Latest News"
   - Nepali: "पछिल्ला समाचार"
7. Also check **Ruby Templates** (Foxiz theme feature) if the text is there

---

## Step 2: Install Custom OG Plugin (Recommended Method)
This is better than modifying theme files!

### 2.1 Install Plugin
1. In your WordPress Dashboard, go to **Plugins → Add New**
2. Click "Upload Plugin"
3. Select `today-nepal-custom-og.php` (or zip if you created it)
4. Click "Install Now" and then "Activate"

### 2.2 (Optional) Configure Facebook App ID
1. Open `today-nepal-custom-og.php` (via Plugin Editor or FTP)
2. Find this line:
   ```php
   $tn_fb_app_id = '';
   ```
3. Replace the empty string with your actual Facebook App ID
4. Save changes

---

## Step 3: Alternative Method - Use Fixed Header.php
If you prefer modifying the theme file instead of using a plugin:

### 3.1 Backup Original File
1. Connect to your server via cPanel File Manager or FTP/SFTP
2. Navigate to: `wp-content/themes/foxiz/`
3. Rename `header.php` → `header.php.backup` (IMPORTANT!)

### 3.2 Replace with Fixed File
1. Upload `todaynepal-fixed-header.php` to the same directory
2. Rename it to `header.php`
3. (Optional) Open it and replace `YOUR_REAL_FACEBOOK_APP_ID` with your actual App ID

---

## Step 4: Verify and Test
1. Clear all caches:
   - WordPress cache (if using a cache plugin)
   - CDN cache (if using one)
   - Browser cache
2. Test with these tools:
   - Facebook Sharing Debugger: https://developers.facebook.com/tools/debug/
   - Twitter Card Validator: https://cards-dev.twitter.com/validator
3. Check your page source to ensure only one set of OG/Twitter tags is present

---

## Step 5: Disable Foxiz Built-in OG Tags (Optional but Recommended)
1. Check Foxiz theme settings (Theme Options)
2. Look for "Social Meta", "Open Graph", or "Twitter Cards"
3. Disable those options to avoid conflicts with our custom tags

---

## If Issues Persist: Search for Bad Data
If you still see the old text, SSH into your server and run:

```bash
# Search files for bad text
cd /path/to/your/wordpress/root
grep -Rni "Welcome To TodayNepal" wp-content/
grep -Rni "Actualités récentes" wp-content/

# Search database (if you have WP-CLI)
wp db search "Actualités récentes" --all-tables
wp db search "Welcome To TodayNepal" --all-tables
```

---

## File List
- `today-nepal-custom-og.php` - Custom OG plugin (RECOMMENDED)
- `todaynepal-fixed-header.php` - Fixed header.php (alternative method)
- `FIX-OG-META.md` - Original notes
