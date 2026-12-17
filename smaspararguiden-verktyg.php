<?php
/**
 * Plugin Name: Småspararguidens verktyg
 * Description: Räknesnurror från Småspararguiden, med kortkoderna [itp_raknesnurra] (ITP1), [fond_etf_raknesnurra] (fond eller ETF) och [isk_depa_raknesnurra] (ISK eller depå), och flikraden på Börja här-sidorna, [borja_har_flikar].
 * Version: 0.1.16
 * Author: Småspararguiden
 * Requires PHP: 7.4
 */

// Only the plugin's header and a guard live here; the code is in pluginkod.php.
//
// If a zip is uploaded with the wrong folder name, WordPress installs it as a
// second plugin beside the first, and both are loaded. Two copies of the same
// functions crash PHP on every page (DECISIONS.md 50). PHP declares a file's
// functions before it runs the file, so a return at the top of the file with
// the functions would come too late. The guard therefore sits here, and the
// copy that comes second loads no code at all and only warns in the admin.

if (!defined('ABSPATH')) {
    exit;
}

// sgv_version() also catches a copy from before this guard (0.1.16 and
// earlier), which defines no constant. Such a copy loaded after this one still
// crashes, since its functions are declared before anything can check.
if (defined('SGV_PLUGINFIL') || function_exists('sgv_version')) {
    $sgv_forsta_kopian = defined('SGV_PLUGINFIL') ? SGV_PLUGINFIL : 'en äldre version utan det här skyddet';
    $sgv_andra_kopian = __FILE__;
    add_action('admin_notices', function () use ($sgv_forsta_kopian, $sgv_andra_kopian): void {
        echo '<div class="notice notice-error"><p><strong>Småspararguidens verktyg finns installerat två gånger.</strong> '
            . 'Den kopia som används: ' . esc_html($sgv_forsta_kopian) . '. Den här kopian, '
            . esc_html($sgv_andra_kopian) . ', gör ingenting och kan avaktiveras och tas bort.</p></div>';
    });
    return;
}

define('SGV_PLUGINFIL', __FILE__);
require __DIR__ . '/pluginkod.php';
