package com.aiwardrobe.app;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Stages a complete export in app-private storage before a document is created. */
final class BackupTransfer implements AutoCloseable {
    private static final long MAX_BYTES = 1024L * 1024 * 1024;
    private static final int MAX_CHUNK_CHARS = 32_768;

    private final File file;
    private OutputStream output;
    private long size;
    private boolean complete;

    BackupTransfer(File directory) throws IOException {
        file = File.createTempFile("wardrobe-export-", ".tmp", directory);
        try {
            output = new BufferedOutputStream(new FileOutputStream(file));
        } catch (IOException error) {
            file.delete();
            throw error;
        }
    }

    synchronized void append(String chunk) throws IOException {
        if (complete || output == null || chunk == null || chunk.length() > MAX_CHUNK_CHARS) {
            throw new IOException("Backup transfer is not ready.");
        }
        byte[] bytes = chunk.getBytes(StandardCharsets.UTF_8);
        if (size + bytes.length > MAX_BYTES) throw new IOException("Backup exceeds the device export limit.");
        output.write(bytes);
        size += bytes.length;
    }

    synchronized void finish() throws IOException {
        if (complete || output == null || size == 0) throw new IOException("Backup transfer is incomplete.");
        try {
            output.flush();
            output.close();
            output = null;
            if (file.length() != size) throw new IOException("Backup staging was incomplete.");
            complete = true;
        } catch (IOException error) {
            close();
            throw error;
        }
    }

    synchronized long copyTo(OutputStream destination) throws IOException {
        if (!complete || destination == null || file.length() != size) {
            throw new IOException("Backup staging was incomplete.");
        }
        long copied = 0;
        try (BufferedInputStream input = new BufferedInputStream(new FileInputStream(file))) {
            byte[] buffer = new byte[64 * 1024];
            for (int count; (count = input.read(buffer)) != -1;) {
                destination.write(buffer, 0, count);
                copied += count;
            }
        }
        if (copied != size) throw new IOException("Backup copy was incomplete.");
        return copied;
    }

    @Override public synchronized void close() {
        if (output != null) {
            try { output.close(); } catch (IOException ignored) { }
            output = null;
        }
        file.delete();
    }
}
