package cz.mnamplan.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewAssetLoader;

import java.io.InputStream;

public class MainActivity extends Activity {

    private static final int FILE_CHOOSER_REQ = 4201;
    private static final String UI_PREFS = "mnamplan_ui";
    private static final String KEY_DARK_MODE = "dark_mode";
    private FrameLayout container;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SharedPreferences uiPrefs = getSharedPreferences(UI_PREFS, MODE_PRIVATE);
        boolean startDark = uiPrefs.getBoolean(KEY_DARK_MODE, false);

        container = new FrameLayout(this);

        // Apply system bar insets cleanly on Android 15+ edge-to-edge
        container.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                );
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                v.setPadding(
                        insets.getSystemWindowInsetLeft(),
                        insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(),
                        insets.getSystemWindowInsetBottom()
                );
            }
            return insets;
        });

        webView = new WebView(this);
        webView.setVerticalScrollBarEnabled(true);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setScrollbarFadingEnabled(true);
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);

        applySystemTheme(startDark);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url != null && "appassets.androidplatform.net".equals(url.getHost())) {
                    String path = url.getPath();
                    if (path != null && path.startsWith("/assets/www/")) {
                        String relPath = path.substring("/assets/www/".length());
                        if (relPath.isEmpty()) {
                            relPath = "index.html";
                        }
                        InputStream otaStream = OtaUpdater.openOtaFile(MainActivity.this, relPath);
                        if (otaStream != null) {
                            String mime = guessMimeType(relPath);
                            return new WebResourceResponse(mime, "UTF-8", otaStream);
                        }
                    }
                }

                WebResourceResponse resp = assetLoader.shouldInterceptRequest(url);
                if (resp != null && url != null) {
                    String path = url.getPath();
                    if (path != null) {
                        resp.setMimeType(guessMimeType(path));
                    }
                }
                return resp;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && "appassets.androidplatform.net".equals(uri.getHost())) {
                    return false;
                }
                if (uri != null) {
                    Intent browserIntent = new Intent(Intent.ACTION_VIEW, uri);
                    startActivity(browserIntent);
                    return true;
                }
                return false;
            }
        });

        // Enable native Android picker for both dish photos (image/*) and backup files (.json)
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    boolean wantsJsonOrAny = false;
                    if (fileChooserParams != null && fileChooserParams.getAcceptTypes() != null) {
                        for (String t : fileChooserParams.getAcceptTypes()) {
                            if (t != null && (t.contains("json") || t.contains("*/*") || t.contains("text/"))) {
                                wantsJsonOrAny = true;
                                break;
                            }
                        }
                    }
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    if (wantsJsonOrAny) {
                        intent.setType("*/*");
                        startActivityForResult(Intent.createChooser(intent, "Vybrat soubor zálohy (.json)"), FILE_CHOOSER_REQ);
                    } else {
                        intent.setType("image/*");
                        startActivityForResult(Intent.createChooser(intent, "Vybrat fotku jídla"), FILE_CHOOSER_REQ);
                    }
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        container.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        setContentView(container);

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");

        // Silent background check for GitHub Pages OTA updates
        new Thread(() -> {
            try {
                Thread.sleep(2500);
            } catch (InterruptedException ignored) {
                return;
            }
            OtaUpdater.checkAndDownload(getApplicationContext(), false, this::postOtaStatus);
        }).start();
    }

    private static String guessMimeType(String path) {
        if (path.endsWith(".js") || path.endsWith(".mjs")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".woff")) return "font/woff";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".html")) return "text/html";
        return "application/octet-stream";
    }

    private void applySystemTheme(boolean isDark) {
        int bgColor = Color.parseColor(isDark ? "#181310" : "#FFF8EE");
        getWindow().setStatusBarColor(bgColor);
        getWindow().setNavigationBarColor(bgColor);
        if (container != null) container.setBackgroundColor(bgColor);
        if (webView != null) webView.setBackgroundColor(bgColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(isDark ? 0 : mask, mask);
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            int flags = isDark
                    ? 0
                    : (View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            getWindow().getDecorView().setSystemUiVisibility(flags);
        }
    }

    private void postOtaStatus(final String statusJson) {
        final String safeJson = org.json.JSONObject.quote(statusJson);
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__mnamOnOtaStatus && window.__mnamOnOtaStatus(" + safeJson + ");",
                        null
                );
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQ && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{ data.getData() };
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){ return window.__mnamHandleBack ? window.__mnamHandleBack() : false; })()",
                    value -> {
                        if (!"true".equals(value)) {
                            MainActivity.super.onBackPressed();
                        }
                    }
            );
        } else {
            super.onBackPressed();
        }
    }

    private class AndroidBridge {
        @JavascriptInterface
        public void shareText(final String title, final String text) {
            runOnUiThread(() -> {
                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                sendIntent.setType("text/plain");
                sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                sendIntent.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(sendIntent, title));
            });
        }

        @JavascriptInterface
        public void haptic() {
            runOnUiThread(() -> {
                if (webView != null) {
                    webView.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                }
            });
        }

        @JavascriptInterface
        public void setTheme(final boolean isDark) {
            getSharedPreferences(UI_PREFS, MODE_PRIVATE)
                    .edit()
                    .putBoolean(KEY_DARK_MODE, isDark)
                    .apply();
            runOnUiThread(() -> applySystemTheme(isDark));
        }

        @JavascriptInterface
        public void checkOtaUpdate() {
            new Thread(() -> OtaUpdater.checkAndDownload(getApplicationContext(), true, MainActivity.this::postOtaStatus)).start();
        }

        @JavascriptInterface
        public void reloadApp() {
            runOnUiThread(() -> {
                if (webView != null) {
                    webView.clearCache(true);
                    webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
                }
            });
        }

        @JavascriptInterface
        public String getOtaInfo() {
            return OtaUpdater.getInfoJson(getApplicationContext());
        }

        @JavascriptInterface
        public void fetchLiveDeals(final String storeSlug, final String callbackId) {
            new Thread(() -> {
                final String json = DealsFetcher.fetchLiveDealsJson(storeSlug);
                final String safeJson = org.json.JSONObject.quote(json);
                final String safeId = org.json.JSONObject.quote(callbackId);
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__mnamOnDeals && window.__mnamOnDeals(" + safeId + ", " + safeJson + ");",
                                null
                        );
                    }
                });
            }).start();
        }

        @JavascriptInterface
        public void callGemini(final String apiKey, final String prompt, final String callbackId) {
            new Thread(() -> {
                final String json = DealsFetcher.callGeminiFree(apiKey, prompt);
                final String safeJson = org.json.JSONObject.quote(json);
                final String safeId = org.json.JSONObject.quote(callbackId);
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__mnamOnAi && window.__mnamOnAi(" + safeId + ", " + safeJson + ");",
                                null
                        );
                    }
                });
            }).start();
        }

        @JavascriptInterface
        public void searchFoodPhotos(final String query, final String callbackId) {
            new Thread(() -> {
                final String json = DealsFetcher.searchFoodPhotos(query);
                final String safeJson = org.json.JSONObject.quote(json);
                final String safeId = org.json.JSONObject.quote(callbackId);
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__mnamOnPhotos && window.__mnamOnPhotos(" + safeId + ", " + safeJson + ");",
                                null
                        );
                    }
                });
            }).start();
        }
    }
}
