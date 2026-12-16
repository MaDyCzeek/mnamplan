package cz.mnamplan.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class OtaUpdater {

    public static final int BUNDLED_BUILD = 11;
    public static final String BUNDLED_VERSION = "1.5.1";
    private static final String BASE_URL = "https://madyczeek.github.io/mnamplan/";
    private static final String MANIFEST_URL = BASE_URL + "ota-manifest.json";
    private static final String PREFS_NAME = "mnamplan_ota";
    private static final String KEY_BUILD = "ota_build";
    private static final String KEY_VERSION = "ota_version";

    public interface StatusCallback {
        void onStatus(String statusJson);
    }

    public static int getActiveBuild(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int otaBuild = prefs.getInt(KEY_BUILD, 0);
        return Math.max(BUNDLED_BUILD, otaBuild);
    }

    public static String getActiveVersion(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int otaBuild = prefs.getInt(KEY_BUILD, 0);
        if (otaBuild > BUNDLED_BUILD) {
            return prefs.getString(KEY_VERSION, BUNDLED_VERSION);
        }
        return BUNDLED_VERSION;
    }

    public static String getInfoJson(Context ctx) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("bundledBuild", BUNDLED_BUILD);
            obj.put("bundledVersion", BUNDLED_VERSION);
            obj.put("activeBuild", getActiveBuild(ctx));
            obj.put("activeVersion", getActiveVersion(ctx));
            return obj.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    public static InputStream openOtaFile(Context ctx, String relPath) {
        if (relPath == null || relPath.isEmpty() || relPath.contains("..") || relPath.startsWith("/")) {
            return null;
        }
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int otaBuild = prefs.getInt(KEY_BUILD, 0);
        if (otaBuild <= BUNDLED_BUILD) {
            return null;
        }
        File otaDir = new File(ctx.getFilesDir(), "ota_www");
        File target = new File(otaDir, relPath);
        try {
            String canonicalBase = otaDir.getCanonicalPath();
            String canonicalTarget = target.getCanonicalPath();
            if (!canonicalTarget.startsWith(canonicalBase + File.separator)) {
                return null;
            }
            if (target.isFile() && target.canRead()) {
                return new FileInputStream(target);
            }
        } catch (Exception ignored) {
            // fallback to bundled APK asset
        }
        return null;
    }

    public static void checkAndDownload(Context ctx, boolean userInitiated, StatusCallback cb) {
        try {
            if (userInitiated) {
                emit(cb, "checking", getActiveVersion(ctx), getActiveBuild(ctx), "Kontroluji novou verzi na GitHubu...");
            }

            String manifestUrl = MANIFEST_URL + "?t=" + System.currentTimeMillis();
            String manifestBody = fetchString(manifestUrl);
            if (manifestBody == null || manifestBody.isEmpty()) {
                if (userInitiated) {
                    emit(cb, "error", getActiveVersion(ctx), getActiveBuild(ctx), "Nepodařilo se spojit se serverem aktualizací.");
                }
                return;
            }

            JSONObject manifest = new JSONObject(manifestBody);
            int remoteBuild = manifest.optInt("build", 0);
            String remoteVersion = manifest.optString("version", "");
            JSONArray files = manifest.optJSONArray("files");

            int activeBuild = getActiveBuild(ctx);
            if (remoteBuild <= activeBuild || files == null || files.length() == 0) {
                if (userInitiated) {
                    emit(cb, "up-to-date", getActiveVersion(ctx), activeBuild,
                            "Máš nejnovější verzi (v" + getActiveVersion(ctx) + " · build " + activeBuild + ").");
                }
                return;
            }

            emit(cb, "downloading", remoteVersion, remoteBuild,
                    "Stahuji novou verzi v" + remoteVersion + "...");

            File filesDir = ctx.getFilesDir();
            File otaDir = new File(filesDir, "ota_www");
            File tmpDir = new File(filesDir, "ota_www_tmp");
            File oldDir = new File(filesDir, "ota_www_old");

            deleteRecursive(tmpDir);
            if (!tmpDir.mkdirs()) {
                if (userInitiated) {
                    emit(cb, "error", getActiveVersion(ctx), activeBuild, "Nepodařilo se připravit složku pro aktualizaci.");
                }
                return;
            }

            AssetManager assets = ctx.getAssets();
            for (int i = 0; i < files.length(); i++) {
                String rel = files.optString(i, "");
                if (rel.isEmpty() || rel.contains("..") || rel.startsWith("/")) {
                    continue;
                }
                boolean isHtml = "index.html".equals(rel) || rel.endsWith(".html");

                // Unchanged hashed assets already inside APK assets/www/ don't need to be redownloaded
                if (!isHtml && assetExists(assets, "www/" + rel)) {
                    continue;
                }

                File dest = new File(tmpDir, rel);
                File parent = dest.getParentFile();
                if (parent != null && !parent.exists()) {
                    parent.mkdirs();
                }

                // Reuse unchanged hashed asset already downloaded in previous OTA
                File existingOta = new File(otaDir, rel);
                if (!isHtml && existingOta.isFile() && existingOta.length() > 0) {
                    copyFile(existingOta, dest);
                    continue;
                }

                String fileUrl = BASE_URL + rel + (isHtml ? ("?b=" + remoteBuild) : "");
                if (!downloadFile(fileUrl, dest)) {
                    deleteRecursive(tmpDir);
                    if (userInitiated) {
                        emit(cb, "error", getActiveVersion(ctx), activeBuild, "Stahování aktualizace selhalo, zkus to později.");
                    }
                    return;
                }
            }

            File indexCheck = new File(tmpDir, "index.html");
            if (!indexCheck.isFile() || indexCheck.length() < 80) {
                deleteRecursive(tmpDir);
                if (userInitiated) {
                    emit(cb, "error", getActiveVersion(ctx), activeBuild, "Stažená aktualizace nebyla úplná.");
                }
                return;
            }

            // Atomic swap
            deleteRecursive(oldDir);
            if (otaDir.exists()) {
                otaDir.renameTo(oldDir);
            }
            if (!tmpDir.renameTo(otaDir)) {
                if (oldDir.exists()) {
                    oldDir.renameTo(otaDir);
                }
                deleteRecursive(tmpDir);
                if (userInitiated) {
                    emit(cb, "error", getActiveVersion(ctx), activeBuild, "Nepodařilo se aktivovat aktualizaci.");
                }
                return;
            }
            deleteRecursive(oldDir);

            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                    .putInt(KEY_BUILD, remoteBuild)
                    .putString(KEY_VERSION, remoteVersion)
                    .apply();

            emit(cb, "ready", remoteVersion, remoteBuild,
                    "Aktualizace v" + remoteVersion + " stažena! Klepni na restart pro aktivaci.");
        } catch (Exception e) {
            if (userInitiated) {
                emit(cb, "error", getActiveVersion(ctx), getActiveBuild(ctx), "Chyba při kontrole aktualizací.");
            }
        }
    }

    private static boolean assetExists(AssetManager assets, String path) {
        try (InputStream is = assets.open(path)) {
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private static String fetchString(String urlStr) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(10000);
            conn.setUseCaches(false);
            conn.setRequestProperty("Cache-Control", "no-cache");
            conn.setRequestProperty("User-Agent", "MnamPlan-Android/" + BUNDLED_VERSION);
            if (conn.getResponseCode() != 200) {
                return null;
            }
            try (InputStream in = new BufferedInputStream(conn.getInputStream());
                 ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                }
                return out.toString(StandardCharsets.UTF_8.name());
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static boolean downloadFile(String urlStr, File dest) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(15000);
            conn.setUseCaches(false);
            conn.setRequestProperty("User-Agent", "MnamPlan-Android/" + BUNDLED_VERSION);
            if (conn.getResponseCode() != 200) {
                return false;
            }
            try (InputStream in = new BufferedInputStream(conn.getInputStream());
                 FileOutputStream out = new FileOutputStream(dest)) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static void copyFile(File src, File dst) throws IOException {
        try (InputStream in = new FileInputStream(src);
             FileOutputStream out = new FileOutputStream(dst)) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
        }
    }

    private static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] children = f.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursive(child);
                }
            }
        }
        f.delete();
    }

    private static void emit(StatusCallback cb, String status, String version, int build, String message) {
        if (cb == null) return;
        try {
            JSONObject obj = new JSONObject();
            obj.put("status", status);
            obj.put("version", version);
            obj.put("build", build);
            obj.put("message", message);
            cb.onStatus(obj.toString());
        } catch (Exception ignored) {
            // ignore
        }
    }
}
