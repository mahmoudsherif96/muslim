package com.mahmoudsherif.muslim;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.HashMap;
import java.util.Map;

/** Minimal static file server on 127.0.0.1 so the WebView can use normal http semantics
 *  (XHR, ranged audio streaming) while every byte still comes from inside the APK. */
public class LocalServer implements Runnable {

    private static final Map<String, String> MIME = new HashMap<String, String>();

    static {
        MIME.put("html", "text/html; charset=utf-8");
        MIME.put("js", "application/javascript; charset=utf-8");
        MIME.put("css", "text/css; charset=utf-8");
        MIME.put("json", "application/json; charset=utf-8");
        MIME.put("txt", "text/plain; charset=utf-8");
        MIME.put("svg", "image/svg+xml");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("webp", "image/webp");
        MIME.put("woff2", "font/woff2");
        MIME.put("ttf", "font/ttf");
        MIME.put("opus", "audio/ogg");
        MIME.put("ogg", "audio/ogg");
        MIME.put("mp3", "audio/mpeg");
    }

    private final AssetManager am;
    private final File mediaDir;
    private ServerSocket serverSocket;
    private int port = -1;
    private volatile boolean running = true;

    public LocalServer(AssetManager am, File mediaDir) {
        this.am = am;
        this.mediaDir = mediaDir;
        if (!mediaDir.exists()) mediaDir.mkdirs();
    }

    public int start() {
        try {
            serverSocket = new ServerSocket(0, 64, InetAddress.getByName("127.0.0.1"));
            port = serverSocket.getLocalPort();
            Thread t = new Thread(this, "local-http");
            t.setDaemon(true);
            t.start();
        } catch (IOException e) {
            port = -1;
        }
        return port;
    }

    public void stop() {
        running = false;
        try {
            if (serverSocket != null) serverSocket.close();
        } catch (IOException ignored) {
        }
    }

    @Override
    public void run() {
        while (running) {
            try {
                final Socket s = serverSocket.accept();
                Thread t = new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            handle(s);
                        } catch (Exception ignored) {
                        } finally {
                            try {
                                s.close();
                            } catch (IOException ignored) {
                            }
                        }
                    }
                });
                t.setDaemon(true);
                t.start();
            } catch (IOException e) {
                if (running) continue;
            }
        }
    }

    private static String mimeOf(String path) {
        int dot = path.lastIndexOf('.');
        if (dot < 0) return "application/octet-stream";
        String ext = path.substring(dot + 1).toLowerCase();
        String m = MIME.get(ext);
        return m == null ? "application/octet-stream" : m;
    }

    private void handle(Socket socket) throws IOException {
        socket.setSoTimeout(15000);
        InputStream in = socket.getInputStream();
        StringBuilder head = new StringBuilder();
        int c;
        while ((c = in.read()) != -1) {
            head.append((char) c);
            if (head.length() > 8192) break;
            int n = head.length();
            if (n >= 4 && head.charAt(n - 1) == '\n' && head.charAt(n - 2) == '\r'
                    && head.charAt(n - 3) == '\n' && head.charAt(n - 4) == '\r') break;
        }
        if (head.length() == 0) return;
        String[] lines = head.toString().split("\r\n");
        String[] req = lines[0].split(" ");
        if (req.length < 2) return;
        String method = req[0];
        String target = req[1];
        int q = target.indexOf('?');
        if (q >= 0) target = target.substring(0, q);
        String path = decode(target);

        long rangeStart = -1, rangeEnd = -1;
        for (int i = 1; i < lines.length; i++) {
            String l = lines[i];
            if (l.regionMatches(true, 0, "Range:", 0, 6)) {
                String v = l.substring(6).trim();
                if (v.startsWith("bytes=")) {
                    v = v.substring(6);
                    int dash = v.indexOf('-');
                    if (dash >= 0) {
                        try {
                            String a = v.substring(0, dash).trim();
                            String b = v.substring(dash + 1).trim();
                            rangeStart = a.length() == 0 ? -2 : Long.parseLong(a);
                            rangeEnd = b.length() == 0 ? -1 : Long.parseLong(b);
                        } catch (NumberFormatException ignored) {
                        }
                    }
                }
                break;
            }
        }

        OutputStream out = socket.getOutputStream();
        if (!"GET".equals(method) && !"HEAD".equals(method)) {
            writeSimple(out, 405, "text/plain", "Method Not Allowed");
            return;
        }

        if (path.startsWith("/media/")) {
            String name = path.substring(7);
            if (name.indexOf("..") >= 0 || name.indexOf('/') >= 0) {
                writeSimple(out, 403, "text/plain", "Forbidden");
                return;
            }
            File f = new File(mediaDir, name);
            if (!f.isFile()) {
                writeSimple(out, 404, "text/plain", "Not Found");
                return;
            }
            serveStream(out, new FileInputStream(f), f.length(), mimeOf(name), rangeStart, rangeEnd,
                    "HEAD".equals(method));
            return;
        }

        String assetPath = path.startsWith("/") ? path.substring(1) : path;
        if (assetPath.length() == 0) assetPath = "index.html";
        if (assetPath.indexOf("..") >= 0) {
            writeSimple(out, 403, "text/plain", "Forbidden");
            return;
        }

        // Uncompressed assets can be served through a real file descriptor, which gives
        // fast, accurate ranged reads for the audio files.
        try {
            AssetFileDescriptor afd = am.openFd(assetPath);
            long len = afd.getLength();
            FileInputStream fis = new FileInputStream(afd.getFileDescriptor());
            try {
                fis.getChannel().position(afd.getStartOffset());
            } catch (IOException ignored) {
            }
            serveStream(out, new RangedFileInput(fis, afd.getStartOffset()), len, mimeOf(assetPath),
                    rangeStart, rangeEnd, "HEAD".equals(method));
            return;
        } catch (IOException notUncompressed) {
            // fall through
        }

        InputStream ais;
        try {
            ais = am.open(assetPath, AssetManager.ACCESS_STREAMING);
        } catch (IOException e) {
            writeSimple(out, 404, "text/plain", "Not Found");
            return;
        }
        serveStream(out, ais, -1, mimeOf(assetPath), rangeStart, rangeEnd, "HEAD".equals(method));
    }

    /** Wrapper that keeps the offset of an uncompressed asset so ranged reads stay cheap. */
    private static class RangedFileInput extends InputStream {
        private final FileInputStream fis;

        RangedFileInput(FileInputStream fis, long start) {
            this.fis = fis;
        }

        @Override
        public int read() throws IOException {
            return fis.read();
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            return fis.read(b, off, len);
        }

        @Override
        public long skip(long n) throws IOException {
            long pos = fis.getChannel().position();
            long target = pos + n;
            if (target > fis.getChannel().size()) target = fis.getChannel().size();
            fis.getChannel().position(target);
            return target - pos;
        }

        @Override
        public void close() throws IOException {
            fis.close();
        }
    }

    private void serveStream(OutputStream out, InputStream is, long totalLen, String mime,
                             long rangeStart, long rangeEnd, boolean headOnly) throws IOException {
        try {
            long start = 0;
            long end = totalLen >= 0 ? totalLen - 1 : -1;
            boolean partial = false;
            if (totalLen >= 0 && rangeStart != -1) {
                if (rangeStart == -2) { // suffix range: bytes=-N
                    start = Math.max(0, totalLen - (rangeEnd < 0 ? 0 : rangeEnd));
                    end = totalLen - 1;
                } else {
                    start = rangeStart;
                    end = rangeEnd < 0 ? totalLen - 1 : Math.min(rangeEnd, totalLen - 1);
                }
                if (start > end || start >= totalLen) {
                    out.write(("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + totalLen
                            + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
                    return;
                }
                partial = true;
                if (start > 0) is.skip(start);
            }

            StringBuilder h = new StringBuilder();
            h.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            h.append("Content-Type: ").append(mime).append("\r\n");
            h.append("Accept-Ranges: bytes\r\n");
            h.append("Cache-Control: max-age=86400\r\n");
            if (totalLen >= 0) {
                h.append("Content-Length: ").append(partial ? (end - start + 1) : totalLen).append("\r\n");
                if (partial) h.append("Content-Range: bytes ").append(start).append("-").append(end)
                        .append("/").append(totalLen).append("\r\n");
            }
            h.append("Connection: close\r\n\r\n");
            out.write(h.toString().getBytes("UTF-8"));
            if (headOnly) return;

            byte[] buf = new byte[16384];
            long remaining = totalLen >= 0 ? (partial ? (end - start + 1) : totalLen) : Long.MAX_VALUE;
            int n;
            while (remaining > 0 && (n = is.read(buf, 0, (int) Math.min(buf.length, remaining))) > 0) {
                out.write(buf, 0, n);
                remaining -= n;
            }
            out.flush();
        } finally {
            try {
                is.close();
            } catch (IOException ignored) {
            }
        }
    }

    private void writeSimple(OutputStream out, int code, String mime, String body) throws IOException {
        byte[] b = body.getBytes("UTF-8");
        String h = "HTTP/1.1 " + code + " X\r\nContent-Type: " + mime + "\r\nContent-Length: "
                + b.length + "\r\nConnection: close\r\n\r\n";
        out.write(h.getBytes("UTF-8"));
        out.write(b);
        out.flush();
    }

    private static String decode(String s) {
        try {
            return java.net.URLDecoder.decode(s, "UTF-8");
        } catch (Exception e) {
            return s;
        }
    }
}
