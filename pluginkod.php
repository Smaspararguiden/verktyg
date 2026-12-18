<?php
// The plugin's code. smaspararguiden-verktyg.php loads it, unless another copy
// of the plugin already has (DECISIONS.md 50).
//
// The tools run entirely in the visitor's browser. The plugin serves their
// files from this site, puts a tool where its shortcode is placed and passes the
// calculator's statistics on to Google from the server.

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Version string for a tool's files: a hash of the newest modification time
 * among its scripts and styles. Overwriting a file gives every file new URLs,
 * so no browser mixes a new upload with cached old files, and the raw
 * timestamp is not exposed in the URLs.
 */
function sgv_version(string $mapp): string
{
    $filer = array_merge(
        glob(__DIR__ . "/$mapp/*.js") ?: [],
        glob(__DIR__ . "/$mapp/*.css") ?: []
    );
    return substr(hash('sha256', (string) max(array_map('filemtime', $filer) ?: [0])), 0, 16);
}

/**
 * [itp_raknesnurra]: an empty element that visning.js fills with the form,
 * the result and "Så har vi räknat".
 */
function sgv_itp_raknesnurra(): string
{
    $ver = sgv_version('itp');
    $bas = plugins_url('itp/', __FILE__);
    // Enqueued from the shortcode, so WordPress prints it in the footer and
    // only on pages that use the tool.
    wp_enqueue_style('sgv-itp', $bas . 'stil.css', [], $ver);
    // The address the page reports to; the preview page has none and sends nothing.
    $insamling = rest_url('sgv/v1/itp-resultat');
    return '<div class="sg-itp" data-insamling="' . esc_url($insamling) . '">'
        . '<noscript>Räknesnurran behöver JavaScript.</noscript></div>'
        . '<script type="module" src="' . esc_url($bas . 'visning.js?ver=' . $ver) . '"></script>';
}
add_shortcode('itp_raknesnurra', 'sgv_itp_raknesnurra');

/**
 * [itp_mejl_till_facket]: an empty box that visning.js, loaded by
 * [itp_raknesnurra] on the same page, fills with a mail to the union holding
 * the visitor's figures. The site places it among its own blocks. On a page
 * without the calculator it stays empty.
 *
 * The site can write the mail itself:
 * [itp_mejl_till_facket amne="..."]text with {kostnad} and {per_manad}[/itp_mejl_till_facket].
 * The text goes to the page as it is, in a <template> that the browser does
 * not show, and visning.js turns WordPress's paragraphs back into plain text.
 * Without a subject or text, the calculator's own is used.
 *
 * Two more attributes hold the help texts in the box: hjalp, under the
 * buttons once the mail is shown, and rakna_forst, shown instead of the mail
 * before the visitor has calculated. Without hjalp there is no text there;
 * without rakna_forst the calculator's own is used.
 *
 * @param array|string $atts    Shortcode attributes; '' when there are none.
 * @param string|null  $content The text between the tags, if any.
 */
function sgv_itp_mejl_till_facket($atts = [], ?string $content = null): string
{
    $atts = shortcode_atts(
        ['amne' => '', 'hjalp' => '', 'rakna_forst' => ''],
        $atts,
        'itp_mejl_till_facket'
    );
    // The content goes out raw inside the <template>: it is post content, so
    // WordPress has already filtered it for everyone without unfiltered_html,
    // and those who have it can write HTML anywhere on the site anyway.
    $mall = trim((string) $content) === ''
        ? ''
        : '<template class="mall">' . $content . '</template>';
    return '<div class="sg-itp-facket" data-amne="' . esc_attr($atts['amne'])
        . '" data-hjalp="' . esc_attr($atts['hjalp'])
        . '" data-rakna-forst="' . esc_attr($atts['rakna_forst']) . '">'
        . $mall . '</div>';
}
add_shortcode('itp_mejl_till_facket', 'sgv_itp_mejl_till_facket');

/**
 * [itp_text namn="..."]text[/itp_text]: a text the site writes itself for a
 * place in the calculator, such as osaker_itp1, kapital or hitta_kapital. The text goes to
 * the page in a <template> the browser does not show; visning.js puts it in
 * the calculator in place of its own. It can stand anywhere on the page.
 *
 * @param array|string $atts    Shortcode attributes; '' when there are none.
 * @param string|null  $content The text between the tags, if any.
 */
function sgv_itp_text($atts = [], ?string $content = null): string
{
    $atts = shortcode_atts(['namn' => ''], $atts, 'itp_text');
    $namn = sanitize_key($atts['namn']);
    if ($namn === '' || trim((string) $content) === '') {
        return '';
    }
    // The content goes out raw inside the <template>, as post content that
    // WordPress has already filtered for everyone without unfiltered_html.
    return '<template class="sgv-text" data-namn="' . esc_attr($namn) . '">'
        . $content . '</template>';
}
add_shortcode('itp_text', 'sgv_itp_text');

/**
 * An empty element with the class `$klass` that the tool's visning.js, in the
 * folder `$mapp`, fills with the form, the result and "Så har vi räknat". For
 * the tools that send nothing anywhere: everything stays in the browser.
 */
function sgv_raknesnurra(string $mapp, string $klass): string
{
    $ver = sgv_version($mapp);
    $bas = plugins_url("$mapp/", __FILE__);
    wp_enqueue_style("sgv-$mapp", $bas . 'stil.css', [], $ver);
    return '<div class="' . esc_attr($klass) . '">'
        . '<noscript>Räknesnurran behöver JavaScript.</noscript></div>'
        . '<script type="module" src="' . esc_url($bas . 'visning.js?ver=' . $ver) . '"></script>';
}

/** [fond_etf_raknesnurra]: what a fund and an ETF cost over the years. */
function sgv_fond_etf_raknesnurra(): string
{
    return sgv_raknesnurra('fond-etf', 'sg-fondetf');
}
add_shortcode('fond_etf_raknesnurra', 'sgv_fond_etf_raknesnurra');

/** [isk_depa_raknesnurra]: what is left after tax on an ISK and a depå. */
function sgv_isk_depa_raknesnurra(): string
{
    return sgv_raknesnurra('isk-depa', 'sg-iskdepa');
}
add_shortcode('isk_depa_raknesnurra', 'sgv_isk_depa_raknesnurra');

/**
 * [borja_har_flikar]: the tab row on a "Börja här" page (DECISIONS.md 55). The
 * page's text and pictures are ordinary WordPress content. visning.js fills
 * the row with one tab per h2 after it, and the stylesheet also styles the
 * cards, blocks with the classes sg-kortrad and sg-kort.
 *
 * [borja_har_flikar flikar="Bolån|Köpa bostad"] gives the tabs shorter texts
 * than their headings, one per heading in order.
 *
 * The row is as wide as the theme's wide blocks, like the cards from the
 * patterns below (DECISIONS.md 56). [borja_har_flikar bredd="smal"] keeps it
 * in the text column, for a page whose cards are there.
 *
 * The stylesheet is linked here and not enqueued: an enqueued one is printed
 * in the footer, and the cards would be drawn without it first.
 *
 * @param array|string $atts Shortcode attributes; '' when there are none.
 */
function sgv_borja_har_flikar($atts = []): string
{
    $atts = shortcode_atts(['flikar' => '', 'bredd' => 'bred'], $atts, 'borja_har_flikar');
    // alignwide is WordPress's own class for a wide block: the theme decides
    // how wide that is.
    $klass = $atts['bredd'] === 'smal' ? 'sg-borjahar' : 'sg-borjahar alignwide';
    $ver = sgv_version('borja-har');
    $bas = plugins_url('borja-har/', __FILE__);
    return '<link rel="stylesheet" href="' . esc_url($bas . 'stil.css?ver=' . $ver) . '">'
        . '<nav class="' . $klass . '" aria-label="Avsnitt på sidan" data-flikar="'
        . esc_attr($atts['flikar']) . '"></nav>'
        . '<script type="module" src="' . esc_url($bas . 'visning.js?ver=' . $ver) . '"></script>';
}
add_shortcode('borja_har_flikar', 'sgv_borja_har_flikar');

/**
 * A card for a "Börja här" page as block markup: a group with the class
 * sg-kort holding a picture, a heading and a text. Ordinary blocks, so the
 * content stays readable and editable without this plugin.
 */
function sgv_borja_har_kort(): string
{
    return '<!-- wp:group {"className":"sg-kort","layout":{"type":"default"}} -->' . "\n"
        . '<div class="wp-block-group sg-kort"><!-- wp:image -->' . "\n"
        . '<figure class="wp-block-image"><img alt=""/></figure>' . "\n"
        . '<!-- /wp:image -->' . "\n\n"
        . '<!-- wp:heading {"level":3} -->' . "\n"
        . '<h3 class="wp-block-heading">Kortets rubrik</h3>' . "\n"
        . '<!-- /wp:heading -->' . "\n\n"
        . '<!-- wp:paragraph -->' . "\n"
        . '<p>En kort text som räcker för den som inte läser vidare.</p>' . "\n"
        . '<!-- /wp:paragraph --></div>' . "\n"
        . '<!-- /wp:group -->';
}

// The patterns the site builds a "Börja här" page from, under Mönster ->
// Småspararguiden in the editor: the tab row, a section with two cards and a
// single card.
add_action('init', function (): void {
    if (!function_exists('register_block_pattern')) {
        return;
    }
    register_block_pattern_category('smaspararguiden', ['label' => 'Småspararguiden']);
    register_block_pattern('smaspararguiden/borja-har-flikar', [
        'title' => 'Börja här: flikrad',
        'description' => 'Flikar till sidans avsnitt. Läggs efter inledningen, före första avsnittet.',
        'categories' => ['smaspararguiden'],
        'content' => '<!-- wp:shortcode -->' . "\n" . '[borja_har_flikar]' . "\n" . '<!-- /wp:shortcode -->',
    ]);
    register_block_pattern('smaspararguiden/borja-har-avsnitt', [
        'title' => 'Börja här: avsnitt med två kort',
        'description' => 'En avsnittsrubrik, som blir en flik, och två kort under den.',
        'categories' => ['smaspararguiden'],
        // Heading and cards are wide blocks, so they line up with each other
        // and with the tab row.
        'content' => '<!-- wp:heading {"align":"wide"} -->' . "\n"
            . '<h2 class="wp-block-heading alignwide">Avsnittets rubrik</h2>' . "\n"
            . '<!-- /wp:heading -->' . "\n\n"
            . '<!-- wp:group {"align":"wide","className":"sg-kortrad","layout":{"type":"default"}} -->' . "\n"
            . '<div class="wp-block-group alignwide sg-kortrad">' . sgv_borja_har_kort() . "\n\n"
            . sgv_borja_har_kort() . '</div>' . "\n"
            . '<!-- /wp:group -->',
    ]);
    register_block_pattern('smaspararguiden/borja-har-kort', [
        'title' => 'Börja här: kort',
        'description' => 'Ett kort med bild, rubrik och text. Läggs i en rad med kort.',
        'categories' => ['smaspararguiden'],
        'content' => sgv_borja_har_kort(),
    ]);
});

// The cards look the same in the editor as on the page.
add_action('enqueue_block_assets', function (): void {
    if (is_admin()) {
        wp_enqueue_style('sgv-borja-har', plugins_url('borja-har/stil.css', __FILE__), [], sgv_version('borja-har'));
    }
});

// The Apps Script that keeps the calculator's statistics in a Google sheet, see
// apps-script/itp-resultat.gs. Not a secret.
const SGV_ITP_INSAMLING = 'https://script.google.com/macros/s/AKfycbwTc68eThpPp1CJRe8imSGomzMnPSdIPq428ZxiTSBLidKz_il-deyUxKOVVKgTvbaz/exec';

/**
 * The address reports are forwarded to. When the site has a key in the
 * sgv_itp_nyckel option, it is added as a query parameter; the script checks
 * it against its SGV_NYCKEL property when one is set there. Apps Script only
 * exposes query parameters to the script, so the key has to travel in the URL
 * and can end up in URL logs between this server and Google.
 */
function sgv_insamlings_url(): string
{
    $nyckel = (string) get_option('sgv_itp_nyckel', '');
    return $nyckel === ''
        ? SGV_ITP_INSAMLING
        : SGV_ITP_INSAMLING . '?nyckel=' . rawurlencode($nyckel);
}

/**
 * The visitor's address as the proxy in front reports it, without depending on
 * where the proxy runs. The proxy header is only read when the direct peer is
 * one of our own proxies, that is a private or reserved address; a public peer
 * is the client itself, and its header is client-controlled. Our proxies
 * append the address they saw, so walking the list from the right past private
 * addresses gives the first public one: the client's. Without a proxy header
 * this is the peer's own address, and the per-address limit below becomes a
 * global one.
 */
function sgv_klient_ip(): string
{
    $peer = $_SERVER['REMOTE_ADDR'] ?? '';
    $flaggor = FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE;
    if (!filter_var($peer, FILTER_VALIDATE_IP, $flaggor)) {
        $delar = array_map('trim', explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''));
        for ($i = count($delar) - 1; $i >= 0; $i--) {
            if (filter_var($delar[$i], FILTER_VALIDATE_IP, $flaggor)) {
                return $delar[$i];
            }
        }
    }
    return $peer;
}

// Reports per minute: per address, and in total as a backstop.
const SGV_MATNING_GRANS = 10;
const SGV_MATNING_TOTALT = 120;

/**
 * The current count for this key: from the external object cache when there is
 * one, otherwise from a transient.
 */
function sgv_antal(string $nyckel): int
{
    if (wp_using_ext_object_cache()) {
        $varde = wp_cache_get($nyckel, 'sgv_matning');
        return $varde === false ? 0 : (int) $varde;
    }
    return (int) get_transient($nyckel);
}

/**
 * Counts one more request for this key. With an external object cache the
 * increment is atomic; without one the read-then-write can let a few
 * concurrent requests past the limit.
 */
function sgv_oka(string $nyckel): void
{
    if (wp_using_ext_object_cache()) {
        if (!wp_cache_add($nyckel, 1, 'sgv_matning', 2 * MINUTE_IN_SECONDS)) {
            wp_cache_incr($nyckel, 1, 'sgv_matning');
        }
        return;
    }
    set_transient($nyckel, sgv_antal($nyckel) + 1, 2 * MINUTE_IN_SECONDS);
}

/**
 * Whether this request is over the limit, counted in fixed minute windows: the
 * minute is part of the key, so every minute starts at zero no matter how
 * steady the traffic is, and a key expires after two minutes. Counted before
 * anything is forwarded, so a flood cannot hold PHP workers with the upstream
 * call. Once a limit is reached nothing is saved, so a flood of rejections
 * writes nothing to the database.
 */
function sgv_for_manga(): bool
{
    $fonster = '_' . intdiv(time(), 60);
    $granser = [SGV_MATNING_GRANS, SGV_MATNING_TOTALT];
    $nycklar = [
        'sgv_matning_' . md5(sgv_klient_ip()) . $fonster,
        'sgv_matning_allt' . $fonster,
    ];
    foreach ($nycklar as $i => $nyckel) {
        if (sgv_antal($nyckel) >= $granser[$i]) {
            return true;
        }
    }
    foreach ($nycklar as $nyckel) {
        sgv_oka($nyckel);
    }
    return false;
}

// The fields the receiver accepts, mirrored from apps-script/itp-resultat.gs;
// a new field goes last in both places. An unknown field or an invalid
// required value rejects the whole report; an invalid optional value is
// dropped, exactly as the receiver leaves its cell empty.
const SGV_RAPPORT_FALT = [
    'kalla' => ['val' => ['sajt', 'test'], 'krav' => true],
    'version' => ['monster' => '/^[0-9A-Za-z.-]{1,20}$/D'],
    'fodelsear' => ['min' => 1900, 'max' => 2100],
    'alder' => ['min' => 0, 'max' => 120],
    'itp1_nu' => ['val' => ['ja', 'nej']],
    'itp1_tidigare' => ['val' => ['ja', 'nej']],
    'manadslon' => ['min' => 0, 'max' => 10000000],
    'andel_fond' => ['min' => 0, 'max' => 100],
    'lage' => ['val' => ['trad', 'delar', 'ingen'], 'krav' => true],
    'kapital_trad' => ['min' => 0, 'max' => 100000000000],
    'kapital_fond' => ['min' => 0, 'max' => 100000000000],
    'forsakringar' => ['monster' => '/^\d{1,12}:(trad|fond)(\|\d{1,12}:(trad|fond)){0,49}$/D'],
    'vinst' => ['min' => -100000000000, 'max' => 100000000000],
    'kostnad_regeln' => ['min' => -100000000000, 'max' => 100000000000],
    'kvar_att_hamta' => ['min' => -100000000000, 'max' => 100000000000],
    'trafikljus' => ['val' => ['rod', 'gul', 'gron', 'inget']],
    'andel_uppnadd' => ['min' => 0, 'max' => 100],
    'spara_flytt' => ['min' => -100000000000, 'max' => 100000000000],
    'spara_utan_regeln' => ['min' => -100000000000, 'max' => 100000000000],
    'aldersvarning' => ['val' => ['ja', 'nej']],
    'slut_allt_trad' => ['min' => -100000000000, 'max' => 100000000000],
    'slut_nuvarande' => ['min' => -100000000000, 'max' => 100000000000],
    'slut_allt_som_gar' => ['min' => -100000000000, 'max' => 100000000000],
    'slut_utan_regeln' => ['min' => -100000000000, 'max' => 100000000000],
    'resultat' => ['val' => ['ja', 'nej']],
    'kod' => ['monster' => '/^[0-9a-f]{32}$/D'],
];

function sgv_giltigt_falt(array $falt, $varde): bool
{
    if (isset($falt['val'])) {
        return in_array($varde, $falt['val'], true);
    }
    if (isset($falt['monster'])) {
        return is_string($varde) && preg_match($falt['monster'], $varde) === 1;
    }
    return (is_int($varde) || is_float($varde))
        && $varde >= $falt['min'] && $varde <= $falt['max'];
}

/**
 * Checks a report against the receiver's field list and returns it cleaned,
 * or null when it must be rejected.
 */
function sgv_rensa_rapport(array $data): ?array
{
    $rensa = [];
    foreach ($data as $nyckel => $varde) {
        if (!is_string($nyckel) || !array_key_exists($nyckel, SGV_RAPPORT_FALT)) {
            return null;
        }
        $falt = SGV_RAPPORT_FALT[$nyckel];
        if (sgv_giltigt_falt($falt, $varde)) {
            $rensa[$nyckel] = $varde;
        } elseif (!empty($falt['krav'])) {
            return null;
        }
    }
    // A required field that is missing altogether rejects the report too,
    // as in the receiver.
    foreach (SGV_RAPPORT_FALT as $namn => $falt) {
        if (!empty($falt['krav']) && !array_key_exists($namn, $rensa)) {
            return null;
        }
    }
    return $rensa;
}

const SGV_STAT_NOLL = ['skickade' => 0, 'misslyckade' => 0, 'begransade' => 0];

/**
 * Saves the endpoint's counters. The option is created non-autoloaded, so the
 * counters are not read on every page view.
 */
function sgv_spara_stat(array $stat): void
{
    if (get_option('sgv_matning_stat', false) === false) {
        add_option('sgv_matning_stat', $stat, '', 'no');
    } else {
        update_option('sgv_matning_stat', $stat);
    }
}

/**
 * Passes one report from the calculator on to the Apps Script, so that Google
 * sees this server instead of the visitor. Nothing is stored here, and the
 * visitor's address is not passed on. Open to anyone, like the page itself, so
 * it is rate limited and only small JSON reports that pass the receiver's
 * field list go through; the script checks every value again. Only counts of
 * requests are kept, in the sgv_matning_stat option, and a rejected request
 * does not write to the database every time.
 */
function sgv_itp_resultat(WP_REST_Request $anrop): WP_REST_Response
{
    $stat = get_option('sgv_matning_stat', SGV_STAT_NOLL);
    if (!is_array($stat)) {
        $stat = SGV_STAT_NOLL;
    }
    if (sgv_for_manga()) {
        // Counted only every tenth rejection: a flood of 429s must not turn
        // into a flood of database writes from an open endpoint.
        if (random_int(1, 10) === 1) {
            $stat['begransade']++;
            sgv_spara_stat($stat);
        }
        return new WP_REST_Response(null, 429);
    }
    $text = $anrop->get_body();
    $tolkad = json_decode($text, true);
    if (strlen($text) > 3000 || !is_array($tolkad) || count($tolkad) > 30) {
        return new WP_REST_Response(null, 400);
    }
    // Only a report the receiver would save is forwarded, so the open
    // endpoint cannot relay anything else to the sheet.
    $rapport = sgv_rensa_rapport($tolkad);
    if ($rapport === null) {
        return new WP_REST_Response(null, 400);
    }
    // The script saves the row before it answers with a redirect, which is
    // not followed. A failure is not reported: the visitor never waits for it.
    $svar = wp_remote_post(sgv_insamlings_url(), [
        'body' => (string) json_encode($rapport),
        'headers' => ['Content-Type' => 'text/plain'],
        'timeout' => 3,
        'redirection' => 0,
    ]);
    if (is_wp_error($svar) || wp_remote_retrieve_response_code($svar) >= 400) {
        $stat['misslyckade']++;
    } else {
        $stat['skickade']++;
    }
    sgv_spara_stat($stat);
    return new WP_REST_Response(null, 204);
}
add_action('rest_api_init', function (): void {
    register_rest_route('sgv/v1', '/itp-resultat', [
        'methods' => 'POST',
        'callback' => 'sgv_itp_resultat',
        'permission_callback' => '__return_true',
    ]);
});

// Settings -> Småspararguiden: the key for the statistics receiver, a link to
// the sheet, counters for the reports passing through and a test button.
// Built only with WordPress' own admin controls. Only configuration and
// counts are stored in the database, never report contents.
add_action('admin_init', function (): void {
    if (get_option('sgv_itp_nyckel') === false) {
        add_option('sgv_itp_nyckel', wp_generate_password(32, false));
    }
    if (get_option('sgv_matning_stat', false) === false) {
        add_option('sgv_matning_stat', SGV_STAT_NOLL, '', 'no');
    }
    // På sajter där optionen skapades innan den blev icke-autoload ligger den
    // kvar som autoload; slå av det här en gång. wp_set_option_autoload finns
    // från WP 6.6.
    if (function_exists('wp_set_option_autoload')) {
        wp_set_option_autoload('sgv_matning_stat', false);
    }
    register_setting('sgv_verktyg', 'sgv_itp_ark', [
        'type' => 'string',
        'sanitize_callback' => 'esc_url_raw',
        'default' => '',
    ]);
    if (!current_user_can('manage_options')) {
        return;
    }
    if (isset($_POST['sgv_ny_nyckel']) && check_admin_referer('sgv_ny_nyckel')) {
        update_option('sgv_itp_nyckel', wp_generate_password(32, false));
        wp_safe_redirect(add_query_arg(['nyckel' => 'ny'], admin_url('options-general.php?page=sgv-verktyg')));
        exit;
    }
    if (isset($_POST['sgv_provrapport']) && check_admin_referer('sgv_provrapport')) {
        // A row marked test, sent through the same endpoint the page uses.
        wp_remote_post(rest_url('sgv/v1/itp-resultat'), [
            'body' => (string) json_encode([
                'kalla' => 'test',
                'lage' => 'ingen',
                'resultat' => 'nej',
                'kod' => bin2hex(random_bytes(16)),
            ]),
            'headers' => ['Content-Type' => 'application/json'],
            'timeout' => 5,
            'redirection' => 0,
        ]);
        wp_safe_redirect(add_query_arg(['prov' => 'skickad'], admin_url('options-general.php?page=sgv-verktyg')));
        exit;
    }
});

add_action('admin_menu', function (): void {
    add_options_page('Småspararguidens verktyg', 'Småspararguiden', 'manage_options', 'sgv-verktyg', 'sgv_admin_sida');
});

function sgv_admin_sida(): void
{
    if (!current_user_can('manage_options')) {
        return;
    }
    $nyckel = (string) get_option('sgv_itp_nyckel', '');
    $ark = (string) get_option('sgv_itp_ark', '');
    $stat = get_option('sgv_matning_stat', []);
    echo '<div class="wrap">';
    echo '<h1>Småspararguidens verktyg</h1>';
    if (isset($_GET['nyckel'])) {
        echo '<div class="notice notice-success"><p>Ny nyckel skapad. Sätt samma värde i egenskapen <code>SGV_NYCKEL</code> i Apps Script.</p></div>';
    }
    if (isset($_GET['prov'])) {
        echo '<div class="notice notice-info"><p>Provrad skickad genom endpointen, märkt <code>test</code> i arket.</p></div>';
    }
    echo '<h2>Statistik från ITP-räknesnurran</h2>';
    echo '<p>Rapporter skickas vidare till Apps Script och sparas i dess Google-ark. I WordPress sparas bara räknare, aldrig rapporterna.</p>';
    echo '<table class="widefat striped"><thead><tr><th>Anrop till statistik-endpointen</th><th>Antal</th></tr></thead><tbody>';
    echo '<tr><td>Skickade vidare</td><td>' . (int) ($stat['skickade'] ?? 0) . '</td></tr>';
    echo '<tr><td>Misslyckade vidarebefordringar</td><td>' . (int) ($stat['misslyckade'] ?? 0) . '</td></tr>';
    // Räknaren är ett stickprov: var tionde 429 räknas, så det uppskattade
    // antalet är stickprovet gånger tio.
    $begransade = (int) ($stat['begransade'] ?? 0);
    echo '<tr><td>Begränsade (429, stickprov var tionde)</td><td>'
        . number_format($begransade, 0, ',', ' ') . ' (ca '
        . number_format($begransade * 10, 0, ',', ' ') . ')</td></tr>';
    echo '</tbody></table>';
    echo '<h2>Kalkylark</h2>';
    echo '<form method="post" action="options.php">';
    settings_fields('sgv_verktyg');
    echo '<table class="form-table" role="presentation"><tr>';
    echo '<th scope="row"><label for="sgv_itp_ark">Länk till Google-arket</label></th>';
    echo '<td><input type="url" name="sgv_itp_ark" id="sgv_itp_ark" class="regular-text" value="' . esc_attr($ark) . '"></td>';
    echo '</tr></table>';
    submit_button();
    echo '</form>';
    if ($ark !== '') {
        echo '<p><a class="button" href="' . esc_url($ark) . '" target="_blank" rel="noopener">Öppna kalkylarket</a></p>';
    }
    echo '<h2>Nyckel till statistikmottagaren</h2>';
    echo '<p>Skickas med varje rapport som <code>?nyckel=</code>. Sätt samma värde i egenskapen <code>SGV_NYCKEL</code> i Apps Script; tills dess accepteras alla anrop där.</p>';
    echo '<form method="post" action="">';
    wp_nonce_field('sgv_ny_nyckel');
    echo '<input type="text" class="regular-text" readonly value="' . esc_attr($nyckel) . '" onclick="this.select()"> ';
    submit_button('Skapa ny nyckel', 'secondary', 'sgv_ny_nyckel');
    echo '</form>';
    echo '<h2>Prova kedjan</h2>';
    echo '<p>Skickar en rad märkt <code>test</code> från sajten genom endpointen till arket.</p>';
    echo '<form method="post" action="">';
    wp_nonce_field('sgv_provrapport');
    submit_button('Skicka provrad', 'secondary', 'sgv_provrapport');
    echo '</form>';
    echo '</div>';
}
