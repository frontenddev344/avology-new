<?php
// Settings for the AI chat assistant. Never put the API key in a .js or .html file.
return [
    // Create a key in the Claude Console and paste it between the quotes,
    // or set an ANTHROPIC_API_KEY environment variable on your server.
    'api_key' => getenv('ANTHROPIC_API_KEY') ?: '',

    'model'      => 'claude-haiku-5-5',
    'max_tokens' => 400,

    // Each visitor may send this many messages every 10 minutes.
    'limit' => 20,
];
