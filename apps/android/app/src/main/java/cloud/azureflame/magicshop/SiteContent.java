package cloud.azureflame.magicshop;

import android.content.Context;
import android.net.Uri;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.DataInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** Complete, immutable site snapshots. A WebView keeps the snapshot it opened with. */
final class SiteContent {
    private static final String TAG = "MmsContent";
    private static final String MANIFEST = "version.json";
    private static final String SITE_BASE = "https://www.azureflame.cloud/";
    private static final String REMOTE_PREFIX = "remote-";
    private static final long MAX_FILE_BYTES = 128L * 1024 * 1024;
    private static final long MAX_MANIFEST_BYTES = 2L * 1024 * 1024;
    private static final Pattern GENERATED = Pattern.compile(
            "([0-9]{4}-[0-9]{2}-[0-9]{2})[T ]([0-9]{2}:[0-9]{2}:[0-9]{2})(?:\\.([0-9]{1,9}))?(?:Z|\\+00:00)?");
    private static final Pattern SHA256 = Pattern.compile("[0-9a-fA-F]{64}");
    private static final Pattern EXTENSION = Pattern.compile(
            "html|css|js|mjs|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|otf|mp3|ogg|wav|mp4|webm|wasm|data|unityweb|br|gz|json");
    private static final Object LOCK = new Object();
    private static final AtomicBoolean UPDATING = new AtomicBoolean();
    private static boolean cleaned;

    private final Context context;
    private final File root;
    private final File bundledDir;

    SiteContent(Context context) {
        this.context = context.getApplicationContext();
        root = new File(context.getFilesDir(), "site-" + BuildConfig.VERSION_CODE);
        bundledDir = new File(root, "bundled");
    }

    File open() throws IOException, JSONException {
        synchronized (LOCK) {
            Snapshot bundled = readSnapshot(bundledDir);
            if (bundled == null) bundled = unpackBundle();
            Snapshot latest = latestSnapshot(bundled);
            if (!cleaned) {
                File[] directories = root.listFiles();
                if (directories != null) {
                    for (File dir : directories) {
                        if (!dir.equals(bundledDir) && !dir.equals(latest.dir)) removeTree(dir);
                    }
                }
                // The 1.1 directory held web assets only. WebView storage has its own origin directory.
                removeTree(new File(context.getFilesDir(), "www"));
                cleaned = true;
            }
            return latest.dir;
        }
    }

    boolean checkForUpdate() {
        if (!UPDATING.compareAndSet(false, true)) return false;
        File staging = null;
        try {
            Snapshot source;
            synchronized (LOCK) {
                Snapshot bundled = readSnapshot(bundledDir);
                if (bundled == null) return false;
                source = latestSnapshot(bundled);
            }
            staging = makeStagingDir();
            File manifestFile = new File(staging, MANIFEST);
            download(MANIFEST, manifestFile, MAX_MANIFEST_BYTES);
            Snapshot remote = readManifest(staging);
            if (remote.generated.compareTo(source.generated) <= 0
                    || remote.version.equals(source.version)) return false;
            Iterator<String> paths = remote.files.keys();
            while (paths.hasNext()) {
                String path = paths.next();
                String expected = remote.files.getString(path);
                File target = makeOutputFile(staging, path);
                File existing = new File(source.dir, path);
                if (existing.isFile() && expected.equalsIgnoreCase(source.files.optString(path))) {
                    try (InputStream input = new FileInputStream(existing)) {
                        if (expected.equalsIgnoreCase(writeFile(input, target, MAX_FILE_BYTES))) continue;
                    }
                }
                if (!expected.equalsIgnoreCase(download(path, target, MAX_FILE_BYTES))) {
                    throw new IOException("Asset checksum mismatch: " + path);
                }
            }
            synchronized (LOCK) {
                File completed = new File(root, REMOTE_PREFIX + UUID.randomUUID());
                if (!staging.renameTo(completed)) throw new IOException("Cannot publish site snapshot");
            }
            return true;
        } catch (IOException | JSONException e) {
            Log.w(TAG, "Keeping the current site snapshot", e);
            return false;
        } finally {
            removeTree(staging);
            UPDATING.set(false);
        }
    }

    private Snapshot unpackBundle() throws IOException, JSONException {
        File staging = makeStagingDir();
        try {
            Map<String, String> extracted = new HashMap<>();
            try (ZipInputStream zip = new ZipInputStream(context.getAssets().open("www.zip"))) {
                ZipEntry entry;
                while ((entry = zip.getNextEntry()) != null) {
                    if (entry.isDirectory()) continue;
                    String path = entry.getName();
                    if ((!MANIFEST.equals(path) && !isAssetPath(path)) || extracted.containsKey(path)) {
                        throw new IOException("Invalid bundled asset: " + path);
                    }
                    extracted.put(path, writeFile(zip, makeOutputFile(staging, path),
                            MANIFEST.equals(path) ? MAX_MANIFEST_BYTES : MAX_FILE_BYTES));
                }
            }
            Snapshot snapshot = readManifest(staging);
            if (extracted.size() != snapshot.files.length() + 1 || !extracted.containsKey(MANIFEST)) {
                throw new IOException("Bundled asset count does not match manifest");
            }
            Iterator<String> paths = snapshot.files.keys();
            while (paths.hasNext()) {
                String path = paths.next();
                if (!snapshot.files.getString(path).equalsIgnoreCase(extracted.get(path))) {
                    throw new IOException("Bundled asset checksum mismatch: " + path);
                }
            }
            removeTree(bundledDir);
            if (!staging.renameTo(bundledDir)) throw new IOException("Cannot install bundled site");
            return new Snapshot(bundledDir, snapshot.version, snapshot.generated, snapshot.files);
        } finally {
            removeTree(staging);
        }
    }

    private Snapshot latestSnapshot(Snapshot bundled) {
        Snapshot latest = bundled;
        File[] candidates = root.listFiles((dir, name) -> name.startsWith(REMOTE_PREFIX));
        if (candidates != null) {
            for (File candidate : candidates) {
                Snapshot remote = readSnapshot(candidate);
                if (remote != null && remote.generated.compareTo(latest.generated) > 0) latest = remote;
            }
        }
        return latest;
    }

    private static Snapshot readSnapshot(File directory) {
        if (!new File(directory, "index.html").isFile()) return null;
        try {
            return readManifest(directory);
        } catch (IOException | JSONException e) {
            Log.w(TAG, "Ignoring incomplete site snapshot", e);
            return null;
        }
    }

    private static Snapshot readManifest(File directory) throws IOException, JSONException {
        File file = new File(directory, MANIFEST);
        long size = file.length();
        if (size <= 0 || size > MAX_MANIFEST_BYTES) throw new IOException("Invalid manifest size");
        byte[] bytes = new byte[(int) size];
        try (java.io.DataInputStream input = new DataInputStream(new FileInputStream(file))) {
            input.readFully(bytes);
        }
        JSONObject manifest = new JSONObject(new String(bytes, StandardCharsets.UTF_8));
        String version = manifest.getString("version");
        Matcher time = GENERATED.matcher(manifest.getString("generated"));
        JSONObject files = manifest.getJSONObject("files");
        if (version.isEmpty() || !time.matches() || !files.has("index.html")) {
            throw new IOException("Incomplete site manifest");
        }
        String fraction = time.group(3);
        String generated = time.group(1) + time.group(2)
                + ((fraction == null ? "" : fraction) + "000000000").substring(0, 9);
        Iterator<String> paths = files.keys();
        while (paths.hasNext()) {
            String path = paths.next();
            if (!isAssetPath(path) || !SHA256.matcher(files.getString(path)).matches()) {
                throw new IOException("Invalid site manifest asset: " + path);
            }
        }
        return new Snapshot(directory, version, generated, files);
    }

    static boolean isServedPath(String path) {
        return MANIFEST.equals(path) || isAssetPath(path);
    }

    private static boolean isAssetPath(String path) {
        if (path == null || MANIFEST.equals(path) || path.indexOf('\\') >= 0
                || path.indexOf(':') >= 0 || path.indexOf('\0') >= 0) return false;
        for (String segment : path.split("/", -1)) {
            if (segment.isEmpty() || segment.startsWith(".")) return false;
        }
        if ("css/vendor/fontawesome/LICENSE.txt".equals(path)) return true;
        int dot = path.lastIndexOf('.');
        return dot >= 0 && EXTENSION.matcher(path.substring(dot + 1).toLowerCase(Locale.ROOT)).matches();
    }

    private static String download(String path, File file, long limit) throws IOException {
        URL url = new URL(SITE_BASE + Uri.encode(path, "/"));
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        try {
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(20000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("User-Agent", "mmsapp/1.2");
            if (MANIFEST.equals(path)) connection.setRequestProperty("Cache-Control", "no-cache");
            int status = connection.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) throw new IOException("HTTP " + status + ": " + path);
            try (InputStream input = connection.getInputStream()) {
                return writeFile(input, file, limit);
            }
        } finally {
            connection.disconnect();
        }
    }

    private static String writeFile(InputStream input, File file, long limit) throws IOException {
        MessageDigest digest;
        try {
            digest = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new AssertionError(e);
        }
        byte[] buffer = new byte[32768];
        long total = 0;
        try (FileOutputStream output = new FileOutputStream(file)) {
            int count;
            while ((count = input.read(buffer)) != -1) {
                total += count;
                if (total > limit) throw new IOException("Site asset exceeds size limit");
                output.write(buffer, 0, count);
                digest.update(buffer, 0, count);
            }
        }
        StringBuilder hash = new StringBuilder(64);
        for (byte value : digest.digest()) {
            hash.append(Character.forDigit((value & 0xff) >>> 4, 16));
            hash.append(Character.forDigit(value & 0xf, 16));
        }
        return hash.toString();
    }

    private File makeStagingDir() throws IOException {
        File dir = new File(root, "stage-" + UUID.randomUUID());
        if (!dir.mkdirs()) throw new IOException("Cannot prepare staging directory");
        return dir;
    }

    private static File makeOutputFile(File directory, String path) throws IOException {
        File out = new File(directory, path);
        File parent = out.getParentFile();
        if (!parent.isDirectory() && !parent.mkdirs()) throw new IOException("Cannot create asset directory");
        return out;
    }

    private static void removeTree(File file) {
        if (file == null) return;
        File[] children = file.listFiles();
        if (children != null) {
            for (File child : children) removeTree(child);
        }
        if (file.exists() && !file.delete()) Log.w(TAG, "Could not remove " + file.getName());
    }

    private static final class Snapshot {
        final File dir;
        final String version;
        final String generated;
        final JSONObject files;

        Snapshot(File dir, String version, String generated, JSONObject files) {
            this.dir = dir;
            this.version = version;
            this.generated = generated;
            this.files = files;
        }
    }
}
