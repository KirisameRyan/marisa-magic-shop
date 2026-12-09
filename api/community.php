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

if ($action === 'draw-rank') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') community_reply(['ok' => false], 405);
    $player = $_POST['player'] ?? '';
    $cards = $_POST['cards'] ?? [];
    if (!is_string($player) || !preg_match('/^[0-9a-f]{32}$/D', $player) ||
        !is_array($cards) || !$cards || count($cards) > 200) community_reply(['ok' => false], 400);
    foreach ($cards as $card) {
        if (!is_string($card) || !preg_match('/^(SSR|UR|LR):[1-9][0-9]{0,11}$/D', $card)) {
            community_reply(['ok' => false], 400);
        }
    }
    $db->exec('CREATE TABLE IF NOT EXISTS acg_draw_rank (
        card TEXT NOT NULL, player TEXT NOT NULL, rank INTEGER NOT NULL,
        PRIMARY KEY(card, player), UNIQUE(card, rank)
    )');
    $player = hash('sha256', $player);
    $db->exec('BEGIN IMMEDIATE');
    try {
        $lookup = $db->prepare('SELECT rank FROM acg_draw_rank WHERE card = ? AND player = ?');
        $insert = $db->prepare('INSERT INTO acg_draw_rank (card, player, rank)
            SELECT ?, ?, COALESCE(MAX(rank), 0) + 1 FROM acg_draw_rank WHERE card = ?');
        $ranks = [];
        foreach (array_unique($cards) as $card) {
            $lookup->execute([$card, $player]);
            $rank = $lookup->fetchColumn();
            $lookup->closeCursor();
            if ($rank === false) {
                $insert->execute([$card, $player, $card]);
                $lookup->execute([$card, $player]);
                $rank = $lookup->fetchColumn();
                $lookup->closeCursor();
            }
            $ranks[$card] = (int)$rank;
        }
        $db->exec('COMMIT');
    } catch (Throwable $error) {
        $db->exec('ROLLBACK');
        community_reply(['ok' => false, 'error' => '暂时无法登记全服名次'], 503);
    }
    community_reply(['ok' => true, 'ranks' => $ranks]);
}

$db->exec('CREATE TABLE IF NOT EXISTS community_wall_messages (
    post_id INTEGER PRIMARY KEY, message TEXT NOT NULL
)');

if ($action === 'list') {
    $filter = strtolower(trim((string)($_GET['filter'] ?? 'all')));
    if (!in_array($filter, ['all', 'ur', 'lr', 'foil', 'misprint'], true)) $filter = 'all';
    $limit = (int)($_GET['limit'] ?? 24);
    $offset = (int)($_GET['offset'] ?? 0);
    $limit = max(1, min(50, $limit));
    $offset = max(0, min(10000, $offset));
    $where = 'hidden = 0';
    $params = [];
    if ($filter === 'foil' || $filter === 'misprint') {
        $where .= " AND (kind = ? OR (kind = 'lr' AND code LIKE ?))";
        $params[] = $filter;
        $params[] = $filter === 'foil' ? 'ACG1-%-LF-%' : 'ACG1-%-LM-%';
    } elseif ($filter !== 'all') {
        $where .= ' AND kind = ?';
        $params[] = $filter;
    }
    $st = $db->prepare("SELECT id, code, kind, created_at, COALESCE(message, '') AS message
        FROM community_wall LEFT JOIN community_wall_messages ON post_id = id
        WHERE $where ORDER BY id DESC LIMIT ? OFFSET ?");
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
$message = $_POST['message'] ?? '';
if (!is_string($message) || strlen($message) > 80 || !preg_match('/^[^\r\n]{0,20}$/uD', trim($message))) {
    community_reply(['ok' => false, 'error' => '留言须在 20 字以内'], 400);
}
$message = trim($message);
if (strlen($code) > 80 || !preg_match('/^ACG1-[0-9A-Z]{1,10}-(L?[NFM])-([0-9A-F]{1,12})-[0-9A-Z]{4}$/', $code, $parts)) {
    community_reply(['ok' => false, 'error' => '展示码格式不正确'], 400);
}
$marker = $parts[1];
$expected = ['N' => 'ur', 'F' => 'foil', 'M' => 'misprint', 'LN' => 'lr', 'LF' => 'lr', 'LM' => 'lr'][$marker] ?? '';
if (substr($marker, -1) === 'M' ? strlen($parts[2]) !== 12 : $parts[2] !== '0') {
    community_reply(['ok' => false, 'error' => '印刷编号格式不正确'], 400);
}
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

$db->beginTransaction();
try {
    $st = $db->prepare('INSERT INTO community_wall (code, kind, created_at, ip_hash, hidden) VALUES (?, ?, ?, ?, 0)');
    $st->execute([$code, $kind, $now, $ipHash]);
    $id = (int)$db->lastInsertId();
    if ($message !== '') {
        $db->prepare('INSERT INTO community_wall_messages (post_id, message) VALUES (?, ?)')->execute([$id, $message]);
    }
    $db->commit();
} catch (PDOException $error) {
    $db->rollBack();
    if ($error->getCode() === '23000') community_reply(['ok' => false, 'error' => '这张卡已经在展示墙上了'], 409);
    community_reply(['ok' => false, 'error' => '展示墙服务暂时不可用'], 503);
}
community_reply(['ok' => true, 'id' => $id, 'created_at' => $now]);
