<?php

// Behaves like a Shibboleth identity provider with its default settings, which the universities use:
// the response is signed, the assertion in it is encrypted, the user ID is persistent and opaque.
$metadata[getenv('IDP_ENTITY_ID')] = [
    'host' => '__DEFAULT__',
    'privatekey' => 'idp.key',
    'certificate' => 'idp.crt',
    'auth' => 'example-userpass',
    'saml20.sign.response' => true,
    'saml20.sign.assertion' => false,
    'assertion.encryption' => true,
    'NameIDFormat' => ['urn:oasis:names:tc:SAML:2.0:nameid-format:persistent'],
    'authproc' => [
        10 => ['class' => 'saml:PersistentNameID', 'identifyingAttribute' => 'uid'],
    ],
];
