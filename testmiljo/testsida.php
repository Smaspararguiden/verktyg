<?php
// Run by testmiljo/blueprint.json when the test site starts: creates a
// "Börja här" page from the plugin's own patterns, so there is something to
// look at and edit straight away. Never loaded by the plugin.

if (!defined('ABSPATH')) {
    exit;
}

// The saved test site already has the page, perhaps edited or thrown away by
// the one testing. It is only created on a site that has never had it.
if (get_option('sgv_testsida_skapad')) {
    return;
}
update_option('sgv_testsida_skapad', 1, false);

$monster = WP_Block_Patterns_Registry::get_instance();
$hamta = function (string $namn) use ($monster): string {
    $m = $monster->get_registered("smaspararguiden/$namn");
    if (!$m) {
        throw new RuntimeException("Mönstret smaspararguiden/$namn finns inte. Är pluginen aktiverad?");
    }
    return $m['content'];
};

$delar = [
    "<!-- wp:paragraph -->\n<p>En testsida som byggs av pluginens mönster varje gång testmiljön startar. Ändra den som du vill: den försvinner när testmiljön stängs.</p>\n<!-- /wp:paragraph -->",
    $hamta('borja-har-flikar'),
];
foreach (['Bolån', 'Köpa och äga bostad', 'Bostadsrätt', 'Läs också'] as $rubrik) {
    $delar[] = str_replace('Avsnittets rubrik', $rubrik, $hamta('borja-har-avsnitt'));
}

wp_insert_post([
    'post_type' => 'page',
    'post_status' => 'publish',
    'post_title' => 'Börja här (test)',
    'post_name' => 'borja-har-test',
    'post_content' => implode("\n\n", $delar),
], true);
