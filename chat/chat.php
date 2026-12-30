<?php
// Receives chat messages from the website and returns an AI reply as JSON.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(int $code, array $data): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['error' => 'method']);

// Accept requests from this website only.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $o = parse_url($origin);
    $from = ($o['host'] ?? '') . (isset($o['port']) ? ':' . $o['port'] : '');
    if ($from !== ($_SERVER['HTTP_HOST'] ?? '')) out(403, ['error' => 'origin']);
}

$config = require __DIR__ . '/config.php';
if (!$config['api_key']) out(503, ['error' => 'not_configured']);

// Limit messages per visitor.
$file = sys_get_temp_dir() . '/avochat_' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '') . '.json';
$h = fopen($file, 'c+');
if ($h && flock($h, LOCK_EX)) {
    $times = json_decode((string) stream_get_contents($h), true) ?: [];
    $times = array_values(array_filter($times, fn($t) => $t > time() - 600));
    $blocked = count($times) >= $config['limit'];
    if (!$blocked) $times[] = time();
    ftruncate($h, 0); rewind($h); fwrite($h, json_encode($times));
    flock($h, LOCK_UN); fclose($h);
    if ($blocked) out(429, ['error' => 'limit']);
}

// Read and clean the conversation.
$body = json_decode((string) file_get_contents('php://input', false, null, 0, 40000), true);
$messages = [];
foreach (array_slice(is_array($body['messages'] ?? null) ? $body['messages'] : [], -12) as $m) {
    $role = $m['role'] ?? '';
    $text = is_string($m['content'] ?? null) ? trim(mb_substr($m['content'], 0, 1000)) : '';
    if (!in_array($role, ['user', 'assistant'], true) || $text === '') continue;
    if (!$messages && $role !== 'user') continue;
    $messages[] = ['role' => $role, 'content' => $text];
}
if (!$messages || end($messages)['role'] !== 'user') out(400, ['error' => 'message']);

$system = "You are the website assistant of Avology Technologies, a software company. "
    . "You are an AI assistant; say so if someone asks. Answer questions about Avology's services, prices, process and contact details using only the facts below. "
    . "Keep answers under 80 words, in plain text without Markdown, in the visitor's language. "
    . "If the facts do not cover the question, say so and suggest a free call or contact@avologypro.com. "
    . "Never invent prices, dates, clients or promises. Politely decline unrelated requests. Do not ask for passwords or payment details.\n\nFacts:\n"
    . file_get_contents(__DIR__ . '/knowledge.txt');

$ch = curl_init($config['url'] ?? 'https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_HTTPHEADER => [
        'content-type: application/json',
        'anthropic-version: 2023-06-01',
        'x-api-key: ' . $config['api_key'],
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'model' => $config['model'],
        'max_tokens' => $config['max_tokens'],
        'system' => $system,
        'messages' => $messages,
    ]),
]);
$raw = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
if ($raw === false || $status !== 200) {
    error_log('Avology chat: API status ' . $status);
    out(502, ['error' => 'upstream']);
}
$reply = '';
foreach (json_decode($raw, true)['content'] ?? [] as $part) {
    if (($part['type'] ?? '') === 'text') $reply .= $part['text'];
}
$reply === '' ? out(502, ['error' => 'empty']) : out(200, ['reply' => trim($reply)]);
