# Today Nepal cPanel Quick Edit Guide

## ⚠️ FIRST: SECURITY WARNING ⚠️
You exposed your SSH private key and password hint!
- After fixing this, GENERATE A NEW SSH KEY PAIR immediately
- Never share sensitive information publicly

---

## Step 1: Log into cPanel
1. Go to: https://todaynepal.com:2083/
2. Log in with your cPanel username and password

---

## Step 2: Fix WordPress Settings (via WP Admin)
1. In cPanel, find **WordPress Manager** or **Softaculous**
2. Find your Today Nepal site and click **Admin** to log into WordPress
3. Go to **Settings → General**:
   - Change **Tagline** from "Welcome To TodayNepal" to:
     ```
     Latest News and Stories from Nepal
     ```
   - Save changes
4. Go to **Settings → Reading**:
   - Note which page is set as **Homepage**
5. Go to **Pages → All Pages**:
   - Edit that homepage (with Elementor/Ruby Builder)
   - Find and delete/change "Actualités récentes" to "Latest News" or "पछिल्ला समाचार"
   - Save

---

## Step 3: Replace header.php in cPanel File Manager
1. In cPanel, click **File Manager** (Files section)
2. Navigate to: `public_html/wp-content/themes/foxiz/`
3. **BACKUP FIRST**: Right-click `header.php` → **Rename** → `header.php.backup`
4. On your local computer, open: `/Users/sc/Downloads/image iphone/todaynepal-fixed-header.php`
5. Copy ALL content from this file
6. Back in cPanel File Manager:
   - Click **+ File** (top left)
   - Name: `header.php`
   - Click **Create New File**
   - Right-click new `header.php` → **Edit**
   - Paste ALL content
   - **IMPORTANT**: Find line 28:
     ```php
     $tn_fb_app_id = 'YOUR_REAL_FACEBOOK_APP_ID';
     ```
     - Replace `YOUR_REAL_FACEBOOK_APP_ID` with your actual Facebook App ID (numbers only)
   - Click **Save Changes** (top right)

---

## Step 4: Clear Cache and Test
1. Clear all caches (WordPress cache, CDN, browser)
2. Test with:
   - Facebook Debugger: https://developers.facebook.com/tools/debug/
   - Twitter Card Validator: https://cards-dev.twitter.com/validator

---

## If You Need SSH Instead
1. Open Terminal on your Mac
2. Run:
   ```bash
   eval "$(ssh-agent -s)"
   ssh-add ~/.ssh/todaynepal_id_rsa
   # Enter passphrase when prompted
   ssh todaynepal@todaynepal.com
   ```
3. Navigate to WordPress directory:
   ```bash
   cd public_html
   ```
4. Then edit files with `nano` or `vim`