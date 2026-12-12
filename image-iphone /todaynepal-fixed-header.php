<?php
/** Don't load directly */
defined( 'ABSPATH' ) || exit;

?><!DOCTYPE html>
<?php // phpcs:ignore ?>
<html <?php language_attributes(); if ( foxiz_is_amp() ) { echo ' [class]="collapse ? \'collapse-activated\' : \'collapse-deactivated\'"'; } ?>>

<head>

	<meta charset="<?php bloginfo( 'charset' ); ?>" />
	<meta http-equiv="X-UA-Compatible" content="IE=edge" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<link rel="profile" href="https://gmpg.org/xfn/11" />

	<?php
	/**
	 * Today Nepal Unique Open Graph
	 */

	$tn_site_name     = 'Today Nepal';
	$tn_default_image = 'https://todaynepal.com/wp-content/uploads/2021/09/today-nepal.png';

	/*
	 * ADD REAL META APP ID
	 * Replace with your actual Facebook App ID
	 */
	$tn_fb_app_id = 'YOUR_REAL_FACEBOOK_APP_ID';

	/*
	 * Default Homepage Meta
	 */
	$tn_title = 'Today Nepal - Latest News from Nepal';

	$tn_description = 'Today Nepal brings the latest news, national affairs, diplomacy, economy, technology, culture and stories from Nepal.';

	$tn_url       = home_url( '/' );
	$tn_image     = $tn_default_image;
	$tn_image_alt = 'Today Nepal';
	$tn_type      = 'website';


	/*
	|--------------------------------------------------------------------------
	| SINGLE POST / PAGE
	|--------------------------------------------------------------------------
	*/

	if ( is_singular() ) {

		$tn_post_id = get_queried_object_id();

		$tn_title = get_the_title( $tn_post_id );


		/*
		 * Description
		 */

		$tn_excerpt = get_post_field(
			'post_excerpt',
			$tn_post_id
		);

		if ( ! empty( $tn_excerpt ) ) {

			$tn_description = $tn_excerpt;

		} else {

			$tn_content = get_post_field(
				'post_content',
				$tn_post_id
			);
			$tn_description = wp_trim_words( $tn_content, 30, '…' );
		}


		/*
		 * URL
		 */

		$tn_url = get_permalink(
			$tn_post_id
		);


		/*
		 * Featured Image
		 */

		if ( has_post_thumbnail( $tn_post_id ) ) {

			$tn_featured_image = get_the_post_thumbnail_url(
				$tn_post_id,
				'full'
			);

			if ( $tn_featured_image ) {
				$tn_image = $tn_featured_image;
			}


			$tn_thumbnail_id = get_post_thumbnail_id(
				$tn_post_id
			);

			$tn_thumbnail_alt = get_post_meta(
				$tn_thumbnail_id,
				'_wp_attachment_image_alt',
				true
			);

			if ( ! empty( $tn_thumbnail_alt ) ) {

				$tn_image_alt = $tn_thumbnail_alt;

			} else {

				$tn_image_alt = $tn_title;
			}

		} else {

			/*
			 * Find first image in post
			 */

			$tn_content = get_post_field(
				'post_content',
				$tn_post_id
			);

			if (
				preg_match(
					'/<img[^>]+src=["\']([^"\']+)["\']/i',
					$tn_content,
					$tn_match
				)
			) {

				$tn_image = $tn_match[1];
			}

			$tn_image_alt = $tn_title;
		}


		if ( is_single() ) {

			$tn_type = 'article';
		}
	}


	/*
	|--------------------------------------------------------------------------
	| CATEGORY
	|--------------------------------------------------------------------------
	*/

	elseif ( is_category() ) {

		$tn_category_name = single_cat_title(
			'',
			false
		);

		$tn_title = $tn_category_name
			. ' News - Today Nepal';

		$tn_description = category_description();

		if ( empty( $tn_description ) ) {

			$tn_description = 'Latest '
				. $tn_category_name
				. ' news, updates and stories from Today Nepal.';
		}


		$tn_category = get_queried_object();

		$tn_category_url = get_term_link(
			$tn_category
		);

		if ( ! is_wp_error( $tn_category_url ) ) {

			$tn_url = $tn_category_url;
		}
	}


	/*
	|--------------------------------------------------------------------------
	| TAG
	|--------------------------------------------------------------------------
	*/

	elseif ( is_tag() || is_tax() ) {

		$tn_term_name = single_term_title(
			'',
			false
		);

		$tn_title = $tn_term_name
			. ' - Today Nepal';

		$tn_description = term_description();

		if ( empty( $tn_description ) ) {

			$tn_description = 'Latest news and stories about '
				. $tn_term_name
				. ' from Today Nepal.';
		}


		$tn_term = get_queried_object();

		$tn_term_url = get_term_link(
			$tn_term
		);

		if ( ! is_wp_error( $tn_term_url ) ) {

			$tn_url = $tn_term_url;
		}
	}


	/*
	|--------------------------------------------------------------------------
	| AUTHOR
	|--------------------------------------------------------------------------
	*/

	elseif ( is_author() ) {

		$tn_author = get_queried_object();

		$tn_author_name = ! empty( $tn_author->display_name )
			? $tn_author->display_name
			: 'Today Nepal';

		$tn_title = $tn_author_name
			. ' - Today Nepal';

		$tn_description = 'Latest news, articles and stories by '
			. $tn_author_name
			. ' on Today Nepal.';

		if ( ! empty( $tn_author->ID ) ) {

			$tn_url = get_author_posts_url(
				$tn_author->ID
			);
		}
	}


	/*
	|--------------------------------------------------------------------------
	| SEARCH
	|--------------------------------------------------------------------------
	*/

	elseif ( is_search() ) {

		$tn_search = get_search_query();

		$tn_title = 'Search Results for '
			. $tn_search
			. ' - Today Nepal';

		$tn_description = 'Search Today Nepal for news and stories about '
			. $tn_search
			. '.';

		$tn_url = get_search_link(
			$tn_search
		);
	}


	/*
	|--------------------------------------------------------------------------
	| ARCHIVE
	|--------------------------------------------------------------------------
	*/

	elseif ( is_archive() ) {

		$tn_archive_title = get_the_archive_title();

		$tn_title = $tn_archive_title
			. ' - Today Nepal';

		$tn_description = get_the_archive_description();

		if ( empty( $tn_description ) ) {

			$tn_description = 'Latest news, updates and stories from Today Nepal.';
		}

		$tn_url = get_pagenum_link(
			max(
				1,
				get_query_var( 'paged' )
			)
		);
	}


	/*
	|--------------------------------------------------------------------------
	| CLEAN DATA
	|--------------------------------------------------------------------------
	*/

	$tn_title = wp_strip_all_tags(
		strip_shortcodes( $tn_title )
	);

	$tn_title = preg_replace(
		'/\s+/u',
		' ',
		trim( $tn_title )
	);


	$tn_description = wp_strip_all_tags(
		strip_shortcodes( $tn_description )
	);

	$tn_description = preg_replace(
		'/\s+/u',
		' ',
		trim( $tn_description )
	);

	$tn_description = wp_html_excerpt(
		$tn_description,
		200,
		'…'
	);


	$tn_image_alt = wp_strip_all_tags(
		$tn_image_alt
	);
	?>


	<!-- TODAY NEPAL UNIQUE OPEN GRAPH START -->

	<meta property="og:site_name" content="<?php echo esc_attr( $tn_site_name ); ?>" />

	<meta property="og:title" content="<?php echo esc_attr( $tn_title ); ?>" />

	<meta property="og:description" content="<?php echo esc_attr( $tn_description ); ?>" />

	<meta property="og:url" content="<?php echo esc_url( $tn_url ); ?>" />

	<meta property="og:type" content="<?php echo esc_attr( $tn_type ); ?>" />

	<meta property="og:image" content="<?php echo esc_url( $tn_image ); ?>" />

	<meta property="og:image:secure_url" content="<?php echo esc_url( $tn_image ); ?>" />

	<meta property="og:image:alt" content="<?php echo esc_attr( $tn_image_alt ); ?>" />

	<meta property="og:locale" content="en_US" />


	<?php if ( ! empty( $tn_fb_app_id ) && ctype_digit( $tn_fb_app_id ) ) : ?>

		<meta property="fb:app_id" content="<?php echo esc_attr( $tn_fb_app_id ); ?>" />

	<?php endif; ?>


	<?php if ( is_single() && isset( $tn_post_id ) ) : ?>

		<meta property="article:published_time" content="<?php echo esc_attr( get_the_date( DATE_W3C, $tn_post_id ) ); ?>" />

		<meta property="article:modified_time" content="<?php echo esc_attr( get_the_modified_date( DATE_W3C, $tn_post_id ) ); ?>" />

	<?php endif; ?>


	<!-- TWITTER / X -->

	<meta name="twitter:card" content="summary_large_image" />

	<meta name="twitter:title" content="<?php echo esc_attr( $tn_title ); ?>" />

	<meta name="twitter:description" content="<?php echo esc_attr( $tn_description ); ?>" />

	<meta name="twitter:image" content="<?php echo esc_url( $tn_image ); ?>" />

	<meta name="twitter:image:alt" content="<?php echo esc_attr( $tn_image_alt ); ?>" />

	<!-- TODAY NEPAL UNIQUE OPEN GRAPH END -->


	<?php wp_head(); ?>

</head>

<body <?php body_class(); ?> data-theme="<?php echo foxiz_get_theme_mode(); ?>">

<?php
wp_body_open();
foxiz_top_ad();
?>

<div class="site-outer">

	<?php foxiz_render_header(); ?>

	<main class="site-wrap">