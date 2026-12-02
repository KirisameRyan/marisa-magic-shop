package cloud.azureflame.magicshop;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Log;
import android.view.Window;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

import org.json.JSONException;

/** Android WebView for the bundled site and completed website updates. */
public class MainActivity extends Activity {
    private static final String TAG = "MmsMain";
    private static final String SITE_HOST = "appassets.androidapp.net";
    private static final String HOME_URL = "https://" + SITE_HOST + "/www/index.html";
    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_CAMERA = 1002;

    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private SiteContent siteContent;
    private volatile File siteDirectory;
    private ValueCallback<Uri[]> filePathCallback; // 文件选择回调
    private WebChromeClient.FileChooserParams pendingParams; // 待授权的文件选择参数
    private Uri cameraUri;                        // 拍照输出
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(Color.BLACK);
        window.setNavigationBarColor(Color.BLACK);

        siteContent = new SiteContent(this);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        setContentView(webView);

        // debug 包开启 WebView 远程调试(Chrome inspect 可查页面状态)
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);
        settings.setUserAgentString(settings.getUserAgentString() + " mmsapp/" + BuildConfig.VERSION_NAME);

        // Keep the existing origin so accounts and local saves survive an upgrade.
        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(SITE_HOST)
                .addPathHandler("/www/", new SiteHandler())
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("https".equalsIgnoreCase(url.getScheme()) && SITE_HOST.equals(url.getHost())) {
                    WebResourceResponse local = assetLoader.shouldInterceptRequest(url);
                    return local != null ? local : missingAsset();
                }
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if ("http".equals(scheme) || "https".equals(scheme)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                Log.i(TAG, "页面加载完成: " + url);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                Log.e(TAG, "页面加载错误: " + request.getUrl() + " -> " + error.getErrorCode() + " " + error.getDescription());
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                filePathCallback = callback;
                pendingParams = params;
                if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                } else {
                    launchChooser(params, true);
                }
                return true;
            }
        });

        showSplash("正在准备离线包…", true);
        new Thread(() -> {
            try {
                siteDirectory = siteContent.open();
                mainHandler.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
                        webView.loadUrl(HOME_URL);
                    }
                    mainHandler.postDelayed(this::checkForUpdate, 2500);
                });
            } catch (IOException | JSONException e) {
                Log.e(TAG, "Cannot open offline site", e);
                mainHandler.post(() -> {
                    if (!isFinishing() && !isDestroyed()) {
                        showSplash("离线包加载失败，请重新打开 App", false);
                    }
                });
            }
        }, "site-open").start();
    }

    private class SiteHandler implements WebViewAssetLoader.PathHandler {
        @Override
        public WebResourceResponse handle(String path) {
            File directory = siteDirectory;
            if (directory != null && SiteContent.isServedPath(path)) {
                File file = new File(directory, path);
                if (file.isFile()) {
                    try {
                        return responseFor(path, new FileInputStream(file));
                    } catch (IOException e) {
                        Log.w(TAG, "Cannot open site asset", e);
                    }
                }
            }
            return missingAsset();
        }
    }

    private static WebResourceResponse missingAsset() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.singletonMap("Cache-Control", "no-store"), null);
    }

    // 启动闪屏 / 错误提示(内联 HTML, 不依赖离线包)
    private void showSplash(String msg, boolean ring) {
        String html = "<!DOCTYPE html><html><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>"
                + "body{margin:0;background:#1a1520;color:#e0d8ec;font-family:sans-serif;"
                + "display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;text-align:center;}"
                + ".logo{font-size:42px;margin-bottom:14px;}"
                + ".title{font-size:20px;font-weight:700;letter-spacing:3px;color:#f0c060;margin-bottom:16px;}"
                + ".msg{font-size:13px;color:#8a7e9a;padding:0 32px;line-height:1.8;}"
                + "@keyframes spin{to{transform:rotate(360deg)}}"
                + ".ring{width:36px;height:36px;border:3px solid #3a3045;border-top-color:#f0c060;"
                + "border-radius:50%;animation:spin 1s linear infinite;margin-bottom:18px;}"
                + "</style></head><body>"
                + "<div class='logo'>✦</div>"
                + "<div class='title'>霧雨魔法店</div>"
                + (ring ? "<div class='ring'></div>" : "")
                + "<div class='msg'>" + msg + "</div>"
                + "</body></html>";
        webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    private WebResourceResponse responseFor(String path, InputStream is) {
        String mime = mimeFor(path);
        String enc = (mime.startsWith("text/")
                || "application/javascript".equals(mime)
                || "application/json".equals(mime)) ? "UTF-8" : null;
        return new WebResourceResponse(mime, enc, 200, "OK",
                Collections.singletonMap("Cache-Control", "no-store"), is);
    }

    private String mimeFor(String path) {
        String ext = path.contains(".") ? path.substring(path.lastIndexOf('.') + 1).toLowerCase() : "";
        if ("js".equals(ext)) return "application/javascript";
        if ("json".equals(ext)) return "application/json";
        if ("html".equals(ext)) return "text/html";
        if ("css".equals(ext)) return "text/css";
        if ("svg".equals(ext)) return "image/svg+xml";
        if ("woff2".equals(ext)) return "font/woff2";
        if ("woff".equals(ext)) return "font/woff";
        if ("ttf".equals(ext)) return "font/ttf";
        if ("wasm".equals(ext)) return "application/wasm";
        String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return m != null ? m : "application/octet-stream";
    }

    private boolean hasInternet() {
        ConnectivityManager manager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (manager == null) return false;
        Network network = manager.getActiveNetwork();
        NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);
        return capabilities != null && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private void checkForUpdate() {
        if (siteDirectory == null || !hasInternet()) return;
        new Thread(() -> {
            if (siteContent.checkForUpdate()) {
                mainHandler.post(() -> {
                    if (!isFinishing() && !isDestroyed()) {
                        Toast.makeText(this, "内容已更新，退出并重新打开 App 后生效", Toast.LENGTH_LONG).show();
                    }
                });
            }
        }, "site-update").start();
    }

    /* ═══════════ 文件选择(相册 + 拍照) ═══════════ */

    private void launchChooser(WebChromeClient.FileChooserParams params, boolean withCamera) {
        Intent base = params.createIntent();
        Intent chooser = Intent.createChooser(base, "选择图片");
        if (withCamera) {
            try {
                File dir = new File(getCacheDir(), "camera");
                if (!dir.isDirectory()) dir.mkdirs();
                File shot = new File(dir, "shot_" + System.currentTimeMillis() + ".jpg");
                cameraUri = FileProvider.getUriForFile(this, "cloud.azureflame.magicshop.fileprovider", shot);
                Intent take = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                take.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                take.setFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{take});
            } catch (Exception ignored) {
            }
        }
        startActivityForResult(chooser, REQ_FILE_CHOOSER);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_CAMERA && filePathCallback != null && pendingParams != null) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            launchChooser(pendingParams, granted);
            pendingParams = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            Uri[] result = null;
            if (resultCode == RESULT_OK) {
                if (data != null && data.getData() != null) {
                    result = new Uri[]{data.getData()};
                } else if (cameraUri != null) {
                    result = new Uri[]{cameraUri};
                }
            }
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(result);
                filePathCallback = null;
            }
            cameraUri = null;
        }
    }

    /* ═══════════ 生命周期 ═══════════ */

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
