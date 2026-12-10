package com.aiwardrobe.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

/** One anonymous Gradio job at the approved Space. The WebView never receives server paths. */
final class TryOn {
    private static final String HOST = "fashn-ai-fashn-vton-1-5.hf.space";
    private static final String API = "https://" + HOST + "/gradio_api";
    private static final String CACHE_PREFIX = "/tmp/gradio/";
    private static final String FILE_ROUTE = "/gradio_api/file=";
    private static final String JPEG = "data:image/jpeg;base64,";
    private static final int MAX_INPUT = 2 * 1024 * 1024;
    private static final int MAX_OUTPUT = 8 * 1024 * 1024;
    private static final int MAX_META = 192 * 1024;
    private static final int MAX_SSE = 512 * 1024;
    private static final long DEADLINE = TimeUnit.MINUTES.toNanos(4);
    private static final Pattern IDENTIFIER = Pattern.compile("[A-Za-z0-9_-]{1,80}");
    private static final Pattern CACHE_PATH = Pattern.compile("/tmp/gradio/[A-Za-z0-9_-]{16,128}/[A-Za-z0-9._-]{1,128}");
    private static final String[] PARAMETERS = {"person_image", "garment_image", "category", "garment_photo_type",
            "num_timesteps", "guidance_scale", "seed", "segmentation_free"};

    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService cleanup = Executors.newSingleThreadExecutor();
    private Job current;

    private static final class Job {
        final String id;
        final long started = System.nanoTime();
        volatile boolean canceled;
        volatile String event;
        volatile int function = -1;
        volatile HttpURLConnection connection;
        String phase = "preparing";
        String message = "";
        String result;

        Job(String id) { this.id = id; }
    }

    synchronized void start(String id, String person, String garment, String category, String photoType) throws IOException {
        if (id == null || !IDENTIFIER.matcher(id).matches() || !boundedJpeg(person) || !boundedJpeg(garment)
                || !("tops".equals(category) || "bottoms".equals(category))
                || !("flat-lay".equals(photoType) || "model".equals(photoType))) {
            throw new IOException("Choose two supported photos and a garment type.");
        }
        if (current != null) throw new IOException("Finish or close the current try-on first.");
        Job job = new Job(id);
        current = job;
        worker.execute(() -> generate(job, person, garment, category, photoType));
    }

    synchronized String poll(String id) throws IOException, JSONException {
        Job job = requireJob(id);
        return new JSONObject().put("phase", job.phase).put("message", job.message).toString();
    }

    synchronized String take(String id) throws IOException {
        Job job = requireJob(id);
        if (!"ready".equals(job.phase) || job.result == null) throw new IOException("The preview is not ready.");
        String result = job.result;
        job.result = null;
        current = null;
        return result;
    }

    synchronized void cancel(String id) {
        Job job = current;
        if (job == null || !job.id.equals(id)) return;
        job.canceled = true;
        job.result = null;
        current = null;
        HttpURLConnection active = job.connection;
        cleanup.execute(() -> {
            if (active != null) active.disconnect();
            cancelRemote(job);
        });
    }

    synchronized void close() {
        if (current != null) cancel(current.id);
        worker.shutdownNow();
        cleanup.shutdown();
    }

    private Job requireJob(String id) throws IOException {
        if (current == null || !current.id.equals(id)) throw new IOException("Try-on was interrupted. Start again when ready.");
        return current;
    }

    private synchronized void update(Job job, String phase, String message, String result) {
        if (current != job || job.canceled) return;
        job.phase = phase;
        job.message = message;
        job.result = result;
    }

    private void generate(Job job, String person, String garment, String category, String photoType) {
        try {
            byte[] personBytes = jpegBytes(person);
            byte[] garmentBytes = jpegBytes(garment);
            checkContract(job);
            update(job, "uploading", "", null);
            String boundary = "Wardrobe" + UUID.randomUUID().toString().replace("-", "");
            ByteArrayOutputStream form = new ByteArrayOutputStream();
            appendPhoto(form, boundary, "person.jpg", personBytes);
            appendPhoto(form, boundary, "garment.jpg", garmentBytes);
            writeText(form, "--" + boundary + "--\r\n");
            JSONArray paths = new JSONArray(new String(request(job, API + "/upload", form.toByteArray(),
                    "multipart/form-data; boundary=" + boundary, MAX_META), StandardCharsets.UTF_8));
            if (paths.length() != 2) throw new IOException("The provider returned an invalid upload receipt.");
            JSONArray inputs = new JSONArray().put(uploaded(paths.getString(0))).put(uploaded(paths.getString(1)))
                    .put(category).put(photoType).put(20).put(1.5).put(42).put(true);
            JSONObject reply = json(job, API + "/call/try_on", new JSONObject().put("data", inputs));
            String event = reply.getString("event_id");
            if (!IDENTIFIER.matcher(event).matches()) throw new IOException("The provider returned an invalid job receipt.");
            job.event = event;
            if (job.canceled) { cancelRemote(job); return; }
            update(job, "waiting", "", null);
            JSONObject file = awaitResult(job);
            update(job, "downloading", "", null);
            URI resultUrl = checkedResultUrl(file.optString("path"), file.optString("url"));
            byte[] bytes = request(job, resultUrl.toASCIIString(), null, null, MAX_OUTPUT);
            update(job, "ready", "", validatedImage(bytes));
        } catch (IOException error) {
            update(job, "failed", error.getMessage(), null);
        } catch (Exception error) {
            update(job, "failed", "The provider returned an unusable try-on response. Your selections are still available.", null);
        }
    }

    private void checkContract(Job job) throws IOException, JSONException {
        JSONObject config = json(job, "https://" + HOST + "/config", null);
        if (!"/gradio_api".equals(config.optString("api_prefix")) || !config.optBoolean("enable_queue"))
            throw new IOException("The free try-on service changed its API. Try again after an app update.");
        JSONArray dependencies = config.getJSONArray("dependencies");
        for (int i = 0; i < dependencies.length(); i++) {
            JSONObject dependency = dependencies.getJSONObject(i);
            if ("try_on".equals(dependency.optString("api_name"))) job.function = dependency.optInt("id", -1);
        }
        JSONObject endpoint = json(job, API + "/info", null).getJSONObject("named_endpoints").getJSONObject("/try_on");
        JSONArray parameters = endpoint.getJSONArray("parameters");
        if (job.function < 0 || parameters.length() != PARAMETERS.length || endpoint.getJSONArray("returns").length() != 1)
            throw new IOException("The free try-on service changed its API. Try again after an app update.");
        for (int i = 0; i < PARAMETERS.length; i++) {
            if (!PARAMETERS[i].equals(parameters.getJSONObject(i).optString("parameter_name")))
                throw new IOException("The try-on input format changed. No photos were sent.");
        }
    }

    private static boolean boundedJpeg(String data) {
        return data != null && data.startsWith(JPEG) && data.length() <= JPEG.length() + 4 * ((MAX_INPUT + 2) / 3);
    }

    private static byte[] jpegBytes(String data) throws IOException {
        byte[] bytes;
        try { bytes = Base64.decode(data.substring(JPEG.length()), Base64.NO_WRAP); }
        catch (IllegalArgumentException error) { throw new IOException("Could not read the selected photo."); }
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);
        if (bytes.length > MAX_INPUT || !"image/jpeg".equals(bounds.outMimeType)
                || bounds.outWidth < 1 || bounds.outHeight < 1 || Math.max(bounds.outWidth, bounds.outHeight) > 1200)
            throw new IOException("Choose a smaller JPEG photo for try-on.");
        return bytes;
    }

    private static void writeText(OutputStream out, String text) throws IOException {
        out.write(text.getBytes(StandardCharsets.UTF_8));
    }

    private static void appendPhoto(OutputStream out, String boundary, String name, byte[] bytes) throws IOException {
        writeText(out, "--" + boundary + "\r\nContent-Disposition: form-data; name=\"files\"; filename=\"" + name
                + "\"\r\nContent-Type: image/jpeg\r\n\r\n");
        out.write(bytes);
        writeText(out, "\r\n");
    }

    private static JSONObject uploaded(String path) throws IOException, JSONException {
        if (!validCachePath(path)) throw new IOException("The provider returned an invalid upload path.");
        return new JSONObject().put("path", path).put("meta", new JSONObject().put("_type", "gradio.FileData"));
    }

    private static boolean validCachePath(String path) {
        return path.startsWith(CACHE_PREFIX) && CACHE_PATH.matcher(path).matches() && !path.contains("..");
    }

    static URI checkedResultUrl(String path, String address) throws IOException {
        try {
            URI url = URI.create(address);
            if (validCachePath(path) && "https".equals(url.getScheme()) && HOST.equals(url.getHost())
                    && (url.getPort() == -1 || url.getPort() == 443) && url.getRawUserInfo() == null
                    && url.getRawFragment() == null && url.getRawQuery() == null
                    && (FILE_ROUTE + path).equals(url.getRawPath())) return url;
        } catch (IllegalArgumentException ignored) { /* Report the same sanitized failure. */ }
        throw new IOException("The try-on result used an unexpected image address.");
    }

    private static String validatedImage(byte[] bytes) throws IOException {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);
        if (bounds.outWidth < 1 || bounds.outHeight < 1 || (long) bounds.outWidth * bounds.outHeight > 4000000
                || !("image/png".equals(bounds.outMimeType) || "image/webp".equals(bounds.outMimeType) || "image/jpeg".equals(bounds.outMimeType)))
            throw new IOException("The provider did not return a supported preview image.");
        Bitmap photo = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        if (photo == null) throw new IOException("Could not decode the try-on preview.");
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (!photo.compress(Bitmap.CompressFormat.JPEG, 86, out) || out.size() > MAX_INPUT)
                throw new IOException("The resulting preview was too large.");
            return JPEG + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } finally { photo.recycle(); }
    }

    private JSONObject awaitResult(Job job) throws IOException, JSONException {
        HttpURLConnection connection = connect(job, API + "/call/try_on/" + job.event, null, null, "text/event-stream");
        try (InputStream input = new BufferedInputStream(connection.getInputStream())) {
            String event = "";
            StringBuilder data = new StringBuilder();
            ByteArrayOutputStream line = new ByteArrayOutputStream();
            for (int count = 0; count < MAX_SSE; count++) {
                checkActive(job);
                int next = input.read();
                if (next < 0) break;
                if (next != '\n') {
                    if (line.size() >= MAX_META) break;
                    if (next != '\r') line.write(next);
                    continue;
                }
                String row = line.toString("UTF-8");
                line.reset();
                if (row.startsWith("event:")) event = row.substring(6).trim();
                else if (row.startsWith("data:")) data.append(row.substring(5).trim());
                else if (row.isEmpty()) {
                    if ("complete".equals(event)) return new JSONArray(data.toString()).getJSONObject(0);
                    if ("error".equals(event)) throw providerFailure(data.toString());
                    event = "";
                    data.setLength(0);
                }
            }
        } finally { connection.disconnect(); job.connection = null; }
        throw new IOException("The free service ended the request before returning an image. Try again later.");
    }

    private static IOException providerFailure(String message) {
        String lower = message.toLowerCase(java.util.Locale.ROOT);
        if (lower.contains("quota") || lower.contains("queue is full") || lower.contains("capacity"))
            return new IOException("Free try-on capacity is full. Try again later. Your selected photos are still here.");
        return new IOException("The free service could not complete this preview. Try another photo or try again later.");
    }

    private JSONObject json(Job job, String url, JSONObject body) throws IOException, JSONException {
        byte[] payload = body == null ? null : body.toString().getBytes(StandardCharsets.UTF_8);
        return new JSONObject(new String(request(job, url, payload, "application/json", MAX_META), StandardCharsets.UTF_8));
    }

    private byte[] request(Job job, String url, byte[] payload, String type, int limit) throws IOException {
        HttpURLConnection connection = connect(job, url, payload, type, "*/*");
        try (InputStream in = connection.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            for (int n; (n = in.read(buffer)) != -1;) {
                checkActive(job);
                if (out.size() + n > limit) throw new IOException("Try-on response was too large.");
                out.write(buffer, 0, n);
            }
            return out.toByteArray();
        } finally { connection.disconnect(); job.connection = null; }
    }

    private HttpURLConnection connect(Job job, String url, byte[] payload, String type, String accept) throws IOException {
        checkActive(job);
        HttpURLConnection connection = (HttpURLConnection) URI.create(url).toURL().openConnection();
        job.connection = connection;
        try {
            checkActive(job);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(35000);
            connection.setRequestProperty("Accept", accept);
            connection.setRequestProperty("Cache-Control", "no-store");
            if (payload != null) {
                connection.setRequestMethod("POST");
                connection.setRequestProperty("Content-Type", type);
                connection.setFixedLengthStreamingMode(payload.length);
                connection.setDoOutput(true);
                try (OutputStream out = connection.getOutputStream()) { out.write(payload); }
            }
            int status = connection.getResponseCode();
            if (status == 429 || status == 503) throw providerFailure("capacity");
            if (status == 401 || status == 403) throw new IOException("Free anonymous try-on is unavailable from this connection.");
            if (status != 200) throw new IOException("The free try-on service is unavailable (HTTP " + status + ").");
            return connection;
        } catch (IOException error) {
            connection.disconnect();
            job.connection = null;
            if (error instanceof java.net.SocketTimeoutException || error instanceof java.net.UnknownHostException)
                throw new IOException("Free try-on could not reach the service. Check your connection and try again.");
            throw error;
        }
    }

    private static void checkActive(Job job) throws IOException {
        if (job.canceled || Thread.currentThread().isInterrupted()) throw new IOException("Preview canceled.");
        if (System.nanoTime() - job.started > DEADLINE) throw new IOException("The free try-on request timed out. Try again later.");
    }

    private void cancelRemote(Job job) {
        if (job.event == null || job.function < 0) return;
        try {
            Job cleanupJob = new Job("cleanup");
            json(cleanupJob, API + "/cancel", new JSONObject().put("session_hash", job.event)
                    .put("fn_index", job.function).put("event_id", job.event));
        } catch (Exception ignored) { /* Upstream cancellation is best effort. */ }
    }
}
