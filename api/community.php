<?php
// Anonymous rare-card display wall. Codes are display-only and are not verified against a save.
require __DIR__ . '/auth-lib.php';

header('Content-Type: application/json; charset=utf-8');
mms_cors();
header('Access-Control-Allow-Headers: Authorization, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function community_reply(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

$db = mms_db();
$db->exec(
    'CREATE TABLE IF NOT EXISTS community_wall (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL,
        kind TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        ip_hash TEXT NOT NULL,
        hidden INTEGER NOT NULL DEFAULT 0
    )'
);
$db->exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_community_wall_code ON community_wall(code)');
$db->exec('CREATE INDEX IF NOT EXISTS idx_community_wall_created ON community_wall(created_at)');
$db->exec('CREATE INDEX IF NOT EXISTS idx_community_wall_ip ON community_wall(ip_hash, created_at)');

$action = strtolower(trim((string)($_GET['action'] ?? $_POST['action'] ?? 'list')));

if ($action === 'list') {
    $filter = strtolower(trim((string)($_GET['filter'] ?? 'all')));
    if (!in_array($filter, ['all', 'ur', 'foil', 'misprint'], true)) $filter = 'all';
    $limit = (int)($_GET['limit'] ?? 24);
    $offset = (int)($_GET['offset'] ?? 0);
    $limit = max(1, min(50, $limit));
    $offset = max(0, min(10000, $offset));
    $where = 'hidden = 0';
    $params = [];
    if ($filter !== 'all') {
        $where .= ' AND kind = ?';
        $params[] = $filter;
    }
    $st = $db->prepare("SELECT id, code, kind, created_at FROM community_wall WHERE $where ORDER BY id DESC LIMIT ? OFFSET ?");
    $index = 1;
    foreach ($params as $value) $st->bindValue($index++, $value, PDO::PARAM_STR);
    $st->bindValue($index++, $limit, PDO::PARAM_INT);
    $st->bindValue($index, $offset, PDO::PARAM_INT);
    $st->execute();
    $posts = $st->fetchAll(PDO::FETCH_ASSOC);
    community_reply(['ok' => true, 'posts' => $posts]);
}

if ($action !== 'create') community_reply(['ok' => false, 'error' => '未知操作'], 400);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') community_reply(['ok' => false, 'error' => '仅支持 POST 发布'], 405);

$code = strtoupper(trim((string)($_POST['code'] ?? '')));
$kind = strtolower(trim((string)($_POST['kind'] ?? '')));
if (strlen($code) > 80 || !preg_match('/^ACG1-[0-9A-Z]{1,10}-([NFM])-([0-9A-F]{1,12})-[0-9A-Z]{4}$/', $code, $parts)) {
    community_reply(['ok' => false, 'error' => '展示码格式不正确'], 400);
}
$expected = ['N' => 'ur', 'F' => 'foil', 'M' => 'misprint'][$parts[1]] ?? '';
if (!$expected || $kind !== $expected) {
    community_reply(['ok' => false, 'error' => '展示码类型不匹配'], 400);
}
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$ipHash = hash('sha256', $ip . '|' . mms_env('MMS_COMMUNITY_SALT', 'one-in-acg'));
$now = time();

$st = $db->prepare('SELECT COUNT(*) FROM community_wall WHERE ip_hash = ? AND created_at > ?');
$st->execute([$ipHash, $now - 60]);
if ((int)$st->fetchColumn() >= 1) community_reply(['ok' => false, 'error' => '发布太快了，请一分钟后再试'], 429);
$st = $db->prepare('SELECT COUNT(*) FROM community_wall WHERE ip_hash = ? AND created_at > ?');
$st->execute([$ipHash, $now - 86400]);
if ((int)$st->fetchColumn() >= 20) community_reply(['ok' => false, 'error' => '今天发布得够多了，明天再来吧'], 429);
$st = $db->prepare('SELECT id FROM community_wall WHERE code = ?');
$st->execute([$code]);
if ($st->fetchColumn()) community_reply(['ok' => false, 'error' => '这张卡已经在展示墙上了'], 409);

$st = $db->prepare('INSERT INTO community_wall (code, kind, created_at, ip_hash, hidden) VALUES (?, ?, ?, ?, 0)');
$st->execute([$code, $kind, $now, $ipHash]);
community_reply(['ok' => true, 'id' => (int)$db->lastInsertId(), 'created_at' => $now]);
