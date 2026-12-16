package cz.mnamplan.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class DealsFetcher {

    private static final String USER_AGENT =
            "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";

    private static final Pattern SHOP_PAT = Pattern.compile(
            "grid_discounts_shop_name[^>]*>.*?<a[^>]*>([^<]+)<", Pattern.DOTALL);
    private static final Pattern NAME_PAT = Pattern.compile(
            "grid_discounts_product_name[^>]*>(.*?)</div>", Pattern.DOTALL);
    private static final Pattern PRICE_PAT = Pattern.compile(
            "grid_discounts_price\"[^>]*>(.*?)</div>", Pattern.DOTALL);
    private static final Pattern PCT_PAT = Pattern.compile(
            "grid_discounts_percentage_in[^>]*>(.*?)</span>", Pattern.DOTALL);
    private static final Pattern VAL_PAT = Pattern.compile(
            "grid_discounts_validity[^>]*>(.*?)</span>", Pattern.DOTALL);
    private static final Pattern LETAK_PAT = Pattern.compile(
            "<a[^>]+href=\"(/letak/[^\"]+)\"[^>]*>(.*?)</a>", Pattern.DOTALL);

    public static String fetchLiveDealsJson(String storeSlugsCsv) {
        ExecutorService pool = Executors.newFixedThreadPool(5);
        try {
            String raw = (storeSlugsCsv == null || storeSlugsCsv.trim().isEmpty()) ? "lidl" : storeSlugsCsv;
            String[] requestedIds = raw.split(",");
            List<String> kupiShops = new ArrayList<>();
            Set<String> allowedShopSubstrings = new HashSet<>();

            for (String sid : requestedIds) {
                String cleanSid = sid.trim().toLowerCase();
                String kupi = mapStoreToKupiSlug(cleanSid);
                if (kupi != null && !kupiShops.contains(kupi)) {
                    kupiShops.add(kupi);
                    allowedShopSubstrings.add(cleanSid);
                    if ("penny".equals(cleanSid)) allowedShopSubstrings.add("penny");
                }
            }
            if (kupiShops.isEmpty()) {
                // e.g. rohlik has no Kupi flyers; return empty deals gracefully
                JSONObject empty = new JSONObject();
                empty.put("ok", true);
                empty.put("fetchedAt", System.currentTimeMillis());
                empty.put("store", raw);
                empty.put("deals", new JSONArray());
                empty.put("flyers", new JSONArray());
                return empty.toString();
            }

            // Fetch 5 pages per selected store (up to ~130 real deals per store!)
            int pagesPerStore = kupiShops.size() == 1 ? 5 : 3;
            List<Future<String>> dealFutures = new ArrayList<>();
            List<Future<String>> flyerFutures = new ArrayList<>();
            List<String> flyerShopNames = new ArrayList<>();

            for (final String shop : kupiShops) {
                for (int p = 1; p <= pagesPerStore; p++) {
                    final String u = p == 1
                            ? "https://www.kupi.cz/slevy/" + shop
                            : "https://www.kupi.cz/slevy/" + shop + "?page=" + p;
                    dealFutures.add(pool.submit((Callable<String>) () -> httpGet(u)));
                }
                flyerShopNames.add(shop);
                flyerFutures.add(pool.submit(() -> httpGet("https://www.kupi.cz/letaky/" + shop)));
            }

            JSONArray dealsArr = new JSONArray();
            Set<String> seen = new HashSet<>();

            for (Future<String> f : dealFutures) {
                String html = "";
                try {
                    html = f.get();
                } catch (Exception ignored) {
                }
                if (html == null || html.isEmpty()) continue;
                parseDealBlocks(html, dealsArr, seen, allowedShopSubstrings);
            }

            JSONArray flyersArr = new JSONArray();
            Set<String> seenFlyers = new HashSet<>();
            for (int i = 0; i < flyerFutures.size(); i++) {
                try {
                    parseFlyers(flyerFutures.get(i).get(), flyerShopNames.get(i), flyersArr, seenFlyers);
                } catch (Exception ignored) {
                }
            }

            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("fetchedAt", System.currentTimeMillis());
            result.put("store", raw);
            result.put("deals", dealsArr);
            result.put("flyers", flyersArr);
            return result.toString();
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("ok", false);
                err.put("error", e.getMessage() != null ? e.getMessage() : "Chyba sítě");
                return err.toString();
            } catch (Exception ignored) {
                return "{\"ok\":false}";
            }
        } finally {
            pool.shutdownNow();
        }
    }

    private static String mapStoreToKupiSlug(String storeId) {
        if (storeId == null) return "lidl";
        switch (storeId) {
            case "lidl": return "lidl";
            case "kaufland": return "kaufland";
            case "albert": return "albert";
            case "billa": return "billa";
            case "tesco": return "tesco";
            case "penny": return "penny-market";
            default: return null; // e.g. rohlik -> general Czech supermarket deals
        }
    }

    private static void parseDealBlocks(String html, JSONArray out, Set<String> seen, Set<String> allowedShopSubstrings) {
        String[] blocks = html.split("class=\"log_discount grid_discounts\"");
        for (int i = 1; i < blocks.length; i++) {
            String b = blocks[i];
            if (b.length() > 3500) b = b.substring(0, 3500);
            String shop = extract(SHOP_PAT, b);
            String name = extract(NAME_PAT, b);
            String priceRaw = extract(PRICE_PAT, b);
            String discountPct = extract(PCT_PAT, b);
            String validity = extract(VAL_PAT, b);

            if (name.isEmpty() || priceRaw.isEmpty()) continue;

            // Strictly allow only deals from the requested store(s)
            String shopLow = shop.toLowerCase();
            boolean shopAllowed = false;
            for (String allowed : allowedShopSubstrings) {
                if (shopLow.contains(allowed)) {
                    shopAllowed = true;
                    break;
                }
            }
            if (!shopAllowed) continue;

            String dedupKey = (shop + "|" + name + "|" + priceRaw).toLowerCase();
            if (!seen.add(dedupKey)) continue;

            try {
                JSONObject obj = new JSONObject();
                obj.put("shop", shop);
                obj.put("name", name);
                obj.put("priceRaw", priceRaw);
                obj.put("discountPct", discountPct);
                obj.put("validity", validity);
                out.put(obj);
            } catch (Exception ignored) {
            }
        }
    }

    private static void parseFlyers(String html, String shopSlug, JSONArray out, Set<String> seen) {
        if (html == null || html.isEmpty()) return;
        Matcher m = LETAK_PAT.matcher(html);
        while (m.find()) {
            String title = cleanHtml(m.group(2));
            if (title.length() < 4) continue;
            String key = (shopSlug + "|" + title).toLowerCase();
            if (!seen.add(key)) continue;
            try {
                JSONObject obj = new JSONObject();
                obj.put("shop", shopSlug);
                obj.put("title", title);
                obj.put("url", "https://www.kupi.cz" + m.group(1));
                out.put(obj);
            } catch (Exception ignored) {
            }
        }
    }

    private static String extract(Pattern p, String input) {
        Matcher m = p.matcher(input);
        if (!m.find()) return "";
        return cleanHtml(m.group(1));
    }

    private static String cleanHtml(String raw) {
        if (raw == null) return "";
        String noTags = raw.replaceAll("<[^>]+>", " ");
        String decoded = noTags
                .replace("&nbsp;", " ")
                .replace("&ndash;", "–")
                .replace("&mdash;", "—")
                .replace("&amp;", "&")
                .replace("&#039;", "'")
                .replace("&quot;", "\"");
        return decoded.replaceAll("\\s+", " ").trim();
    }

    private static String httpGet(String urlStr) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(10000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", USER_AGENT);
            conn.setRequestProperty("Accept-Language", "cs-CZ,cs;q=0.9");
            if (conn.getResponseCode() != 200) return "";
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line).append('\n');
                }
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    public static String callGeminiFree(String apiKey, String prompt) {
        HttpURLConnection conn = null;
        try {
            String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="
                    + java.net.URLEncoder.encode(apiKey, "UTF-8");
            URL url = new URL(endpoint);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(22000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");

            JSONObject part = new JSONObject();
            part.put("text", prompt);
            JSONArray parts = new JSONArray();
            parts.put(part);
            JSONObject content = new JSONObject();
            content.put("parts", parts);
            JSONArray contents = new JSONArray();
            contents.put(content);
            JSONObject genCfg = new JSONObject();
            genCfg.put("responseMimeType", "application/json");
            JSONObject body = new JSONObject();
            body.put("contents", contents);
            body.put("generationConfig", genCfg);

            byte[] outBytes = body.toString().getBytes(StandardCharsets.UTF_8);
            try (java.io.OutputStream os = conn.getOutputStream()) {
                os.write(outBytes);
            }

            int code = conn.getResponseCode();
            java.io.InputStream is = code >= 200 && code < 300 ? conn.getInputStream() : conn.getErrorStream();
            StringBuilder sb = new StringBuilder();
            if (is != null) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line);
                }
            }

            JSONObject res = new JSONObject();
            if (code >= 200 && code < 300) {
                JSONObject parsed = new JSONObject(sb.toString());
                String text = parsed
                        .getJSONArray("candidates")
                        .getJSONObject(0)
                        .getJSONObject("content")
                        .getJSONArray("parts")
                        .getJSONObject(0)
                        .getString("text");
                res.put("ok", true);
                res.put("text", text);
            } else {
                res.put("ok", false);
                res.put("error", "HTTP " + code + ": " + sb.toString());
            }
            return res.toString();
        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("ok", false);
                err.put("error", e.getMessage() != null ? e.getMessage() : "Chyba AI požadavku");
                return err.toString();
            } catch (Exception ignored) {
                return "{\"ok\":false}";
            }
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    public static String searchFoodPhotos(String query) {
        try {
            String encoded = java.net.URLEncoder.encode(query == null ? "" : query.trim(), "UTF-8");
            String body = httpGet("https://www.themealdb.com/api/json/v1/1/search.php?s=" + encoded);
            return (body == null || body.isEmpty()) ? "{\"meals\":[]}" : body;
        } catch (Exception e) {
            return "{\"meals\":[]}";
        }
    }
}
