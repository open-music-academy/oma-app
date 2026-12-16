<?php

// Test users student1 to student40 with the password "<user name>-password". Every test needs its own user:
// the app remembers which OMA account a user of the identity provider is connected to.
$users = [];
for ($i = 1; $i <= 40; $i++) {
    $users["student$i:student$i-password"] = ['uid' => ["student$i"]];
}

$config = [
    'example-userpass' => ['exampleauth:UserPass', 'users' => $users],
];
