<?php

// Overrides of SimpleSAMLphp's default configuration for the e2e tests; included by the image's config.php.

// The tests use plain HTTP
$config['session.cookie.secure'] = false;
$config['session.cookie.samesite'] = null;
$config['admin.checkforupdates'] = false;

// The login page uses inline styles that the default policy blocks; the tests fail on console errors
$config['headers.security']['Content-Security-Policy'] = "default-src 'self' 'unsafe-inline' data:";
