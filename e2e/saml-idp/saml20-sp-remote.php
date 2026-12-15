<?php

// The app under test as service provider
$metadata[getenv('SP_ENTITY_ID')] = [
    'AssertionConsumerService' => [
        [
            'index' => 0,
            'isDefault' => true,
            'Binding' => 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
            'Location' => getenv('SP_ACS_URL'),
        ],
    ],
    // The certificate that the assertion is encrypted for
    'certificate' => 'sp.crt',
];
